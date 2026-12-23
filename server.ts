import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { CollaborationHub } from './server/collab';
import { executeCode, getRuntimeVersions } from './server/executor';
import type { Language } from './src/shared/types';
import { sanitizeRoomId } from './src/utils/traceUtils';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Lightweight per-IP sliding window rate limiter for code execution
const executionBuckets = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 10_000;
const RATE_LIMIT_MAX_RUNS = 18;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const list = (executionBuckets.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (list.length >= RATE_LIMIT_MAX_RUNS) {
    executionBuckets.set(ip, list);
    return false;
  }
  list.push(now);
  executionBuckets.set(ip, list);
  return true;
}

function isValidLanguage(val: unknown): val is Language {
  return val === 'python' || val === 'javascript' || val === 'cpp';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '128kb' }));

  const httpServer = http.createServer(app);
  const hub = new CollaborationHub(httpServer);

  app.get('/api/health', async (_req, res) => {
    const versions = await getRuntimeVersions();
    res.json({ ok: true, runtimes: versions });
  });

  app.get('/api/rooms/:roomId', (req, res) => {
    const roomId = sanitizeRoomId(req.params.roomId || '');
    if (!roomId) {
      res.status(400).json({ error: 'Invalid room ID' });
      return;
    }
    res.json({ roomId, ...hub.getRoomSummary(roomId) });
  });

  app.post('/api/execute', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'local';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many runs in a short window. Please wait a moment and try again.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const language = body?.language;
    const code = body?.code;
    const stdin = body?.stdin ?? '';
    const trace = body?.trace !== false;

    if (!isValidLanguage(language)) {
      res.status(400).json({ error: 'Language must be python, javascript, or cpp.' });
      return;
    }
    if (typeof code !== 'string') {
      res.status(400).json({ error: 'Code must be a string.' });
      return;
    }
    if (typeof stdin !== 'string') {
      res.status(400).json({ error: 'Standard input must be a string.' });
      return;
    }

    try {
      const result = await executeCode({ language, code, stdin, trace });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Execution failed';
      res.status(400).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, '..', 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`TraceLab server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
