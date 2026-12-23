import crypto from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { getDefaultCodeByLang } from '../src/shared/examples';
import type {
  ClientWsMessage,
  Collaborator,
  ExecutionResult,
  Language,
  RoomStatePayload,
  ServerWsMessage,
} from '../src/shared/types';
import { sanitizeRoomId } from '../src/utils/traceUtils';

const MAX_ROOMS = 200;
const MAX_CODE_CHARS = 50_000;
const MAX_STDIN_CHARS = 10_000;

const COLLAB_COLORS = [
  '#2563EB', // Cobalt
  '#059669', // Emerald
  '#D97706', // Amber
  '#DB2777', // Rose
  '#7C3AED', // Violet
  '#0891B2', // Cyan
  '#EA580C', // Orange
  '#4F46E5', // Indigo
];

interface ClientSession {
  ws: WebSocket;
  clientId: string;
  roomId: string | null;
  name: string;
  color: string;
  language: Language;
  cursorLine: number;
  cursorCol: number;
  active: boolean;
}

interface RoomRecord {
  roomId: string;
  language: Language;
  codeByLang: Record<Language, string>;
  stdin: string;
  version: number;
  lastExecution: ExecutionResult | null;
  lastRunBy: string | null;
  clients: Map<string, ClientSession>;
  updatedAt: number;
}

function isLanguage(value: unknown): value is Language {
  return value === 'python' || value === 'javascript' || value === 'cpp';
}

function sanitizeDisplayName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Guest';
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 28);
  return cleaned || 'Guest';
}

function sendJson(ws: WebSocket, msg: ServerWsMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export class CollaborationHub {
  private wss: WebSocketServer;
  private rooms = new Map<string, RoomRecord>();

  constructor(httpServer: HttpServer) {
    this.wss = new WebSocketServer({
      server: httpServer,
      path: '/ws',
      maxPayload: 2 * 1024 * 1024,
    });

    this.wss.on('connection', (ws) => {
      const session: ClientSession = {
        ws,
        clientId: crypto.randomUUID().slice(0, 8),
        roomId: null,
        name: 'Guest',
        color: COLLAB_COLORS[Math.floor(Math.random() * COLLAB_COLORS.length)],
        language: 'python',
        cursorLine: 1,
        cursorCol: 1,
        active: true,
      };

      ws.on('message', (data) => {
        try {
          const text = typeof data === 'string' ? data : data.toString('utf8');
          const msg = JSON.parse(text) as ClientWsMessage;
          this.handleMessage(session, msg);
        } catch {
          sendJson(ws, { type: 'error', message: 'Invalid message payload' });
        }
      });

      ws.on('close', () => {
        this.leaveRoom(session);
      });

      ws.on('error', () => {
        this.leaveRoom(session);
      });
    });

    // Periodically clean up empty stale rooms
    setInterval(() => this.pruneRooms(), 60_000).unref();
  }

  private getOrCreateRoom(roomId: string): RoomRecord {
    const existing = this.rooms.get(roomId);
    if (existing) {
      existing.updatedAt = Date.now();
      return existing;
    }

    if (this.rooms.size >= MAX_ROOMS) {
      this.evictOldestEmptyRoom();
    }

    const room: RoomRecord = {
      roomId,
      language: 'python',
      codeByLang: getDefaultCodeByLang(),
      stdin: '',
      version: 1,
      lastExecution: null,
      lastRunBy: null,
      clients: new Map(),
      updatedAt: Date.now(),
    };
    this.rooms.set(roomId, room);
    return room;
  }

  private evictOldestEmptyRoom(): void {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    for (const [id, room] of this.rooms.entries()) {
      if (room.clients.size === 0 && room.updatedAt < oldestTime) {
        oldestTime = room.updatedAt;
        oldestKey = id;
      }
    }
    if (oldestKey) {
      this.rooms.delete(oldestKey);
    }
  }

  private pruneRooms(): void {
    const cutoff = Date.now() - 30 * 60_000;
    for (const [id, room] of this.rooms.entries()) {
      if (room.clients.size === 0 && room.updatedAt < cutoff) {
        this.rooms.delete(id);
      }
    }
  }

  private getCollaborators(room: RoomRecord): Collaborator[] {
    return [...room.clients.values()].map((c) => ({
      clientId: c.clientId,
      name: c.name,
      color: c.color,
      language: c.language,
      cursorLine: c.cursorLine,
      cursorCol: c.cursorCol,
      active: c.active,
    }));
  }

  private broadcast(room: RoomRecord, msg: ServerWsMessage, excludeClientId?: string): void {
    const serialized = JSON.stringify(msg);
    for (const client of room.clients.values()) {
      if (excludeClientId && client.clientId === excludeClientId) continue;
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(serialized);
      }
    }
  }

  private leaveRoom(session: ClientSession): void {
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (room) {
      room.clients.delete(session.clientId);
      room.updatedAt = Date.now();
      this.broadcast(room, {
        type: 'presence:updated',
        collaborators: this.getCollaborators(room),
      });
    }
    session.roomId = null;
  }

  private handleMessage(session: ClientSession, msg: ClientWsMessage): void {
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'room:join') {
      const validRoomId = sanitizeRoomId(String(msg.roomId || ''));
      if (!validRoomId) {
        sendJson(session.ws, { type: 'error', message: 'Room ID must be 3-32 alphanumeric characters.' });
        return;
      }

      if (session.roomId && session.roomId !== validRoomId) {
        this.leaveRoom(session);
      }

      const room = this.getOrCreateRoom(validRoomId);
      session.roomId = validRoomId;
      session.name = sanitizeDisplayName(msg.name);
      if (typeof msg.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(msg.color)) {
        session.color = msg.color;
      } else {
        session.color = COLLAB_COLORS[room.clients.size % COLLAB_COLORS.length];
      }
      session.language = room.language;
      room.clients.set(session.clientId, session);
      room.updatedAt = Date.now();

      const payload: RoomStatePayload = {
        roomId: room.roomId,
        language: room.language,
        codeByLang: room.codeByLang,
        stdin: room.stdin,
        version: room.version,
        collaborators: this.getCollaborators(room),
        lastExecution: room.lastExecution,
        lastRunBy: room.lastRunBy,
      };
      sendJson(session.ws, { type: 'room:state', payload, selfId: session.clientId });

      this.broadcast(
        room,
        { type: 'presence:updated', collaborators: this.getCollaborators(room) },
        session.clientId,
      );
      return;
    }

    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (!room) return;

    if (msg.type === 'code:update') {
      if (!isLanguage(msg.language) || typeof msg.code !== 'string') return;
      if (msg.code.length > MAX_CODE_CHARS) return;
      room.codeByLang[msg.language] = msg.code;
      room.version += 1;
      room.updatedAt = Date.now();
      this.broadcast(
        room,
        {
          type: 'code:updated',
          language: msg.language,
          code: msg.code,
          version: room.version,
          clientId: session.clientId,
        },
        session.clientId,
      );
      return;
    }

    if (msg.type === 'language:change') {
      if (!isLanguage(msg.language)) return;
      room.language = msg.language;
      session.language = msg.language;
      room.version += 1;
      room.updatedAt = Date.now();
      this.broadcast(
        room,
        {
          type: 'language:changed',
          language: msg.language,
          version: room.version,
          clientId: session.clientId,
        },
        session.clientId,
      );
      this.broadcast(room, { type: 'presence:updated', collaborators: this.getCollaborators(room) });
      return;
    }

    if (msg.type === 'stdin:change') {
      if (typeof msg.stdin !== 'string' || msg.stdin.length > MAX_STDIN_CHARS) return;
      room.stdin = msg.stdin;
      room.version += 1;
      room.updatedAt = Date.now();
      this.broadcast(
        room,
        {
          type: 'stdin:changed',
          stdin: msg.stdin,
          version: room.version,
          clientId: session.clientId,
        },
        session.clientId,
      );
      return;
    }

    if (msg.type === 'cursor:move') {
      if (!isLanguage(msg.language)) return;
      const line = Math.max(1, Math.min(10_000, Math.floor(Number(msg.line) || 1)));
      const col = Math.max(1, Math.min(10_000, Math.floor(Number(msg.col) || 1)));
      session.language = msg.language;
      session.cursorLine = line;
      session.cursorCol = col;
      this.broadcast(
        room,
        {
          type: 'cursor:moved',
          clientId: session.clientId,
          language: msg.language,
          line,
          col,
        },
        session.clientId,
      );
      return;
    }

    if (msg.type === 'profile:update') {
      session.name = sanitizeDisplayName(msg.name);
      this.broadcast(room, { type: 'presence:updated', collaborators: this.getCollaborators(room) });
      return;
    }

    if (msg.type === 'execution:share') {
      if (!msg.result || typeof msg.result !== 'object') return;
      room.lastExecution = msg.result;
      room.lastRunBy = sanitizeDisplayName(msg.runBy || session.name);
      room.updatedAt = Date.now();
      this.broadcast(
        room,
        {
          type: 'execution:shared',
          result: msg.result,
          runBy: room.lastRunBy,
          clientId: session.clientId,
        },
        session.clientId,
      );
      return;
    }
  }

  public getRoomSummary(roomId: string): { exists: boolean; count: number; language?: Language } {
    const room = this.rooms.get(roomId);
    if (!room) return { exists: false, count: 0 };
    return { exists: true, count: room.clients.size, language: room.language };
  }
}
