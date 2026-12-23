import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { ExecutionResult, Language, TraceStep } from '../src/shared/types';
import { parseErrorLine } from '../src/utils/traceUtils';
import { CPP_TRACE_HEADER, instrumentCpp } from './tracers/cppTracer';
import { buildJsRunnerFile, instrumentJavaScript } from './tracers/jsTracer';
import { PYTHON_RUNNER_SCRIPT } from './tracers/pythonTracer';

const execFileAsync = promisify(execFile);

const MAX_CODE_BYTES = 50_000;
const MAX_STDIN_BYTES = 10_000;
const MAX_OUTPUT_BYTES = 256_000;
const RUN_TIMEOUT_MS = 5_000;
const COMPILE_TIMEOUT_MS = 10_000;

let runtimeVersionsCache: Record<Language, string> | null = null;

function createSanitizedEnv(tmpDir: string, extra?: Record<string, string>): NodeJS.ProcessEnv {
  return {
    PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
    HOME: tmpDir,
    TMPDIR: tmpDir,
    LANG: 'C.UTF-8',
    LC_ALL: 'C.UTF-8',
    ...(extra || {}),
  };
}

function safeResolveInside(baseDir: string, filename: string): string {
  const resolved = path.resolve(baseDir, filename);
  const normalizedBase = path.resolve(baseDir);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error('Invalid file path resolution');
  }
  return resolved;
}

function runProcess(
  cmd: string,
  args: string[],
  options: { cwd: string; env: NodeJS.ProcessEnv; stdin?: string; timeoutMs: number },
): Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean; durationMs: number }> {
  return new Promise((resolve) => {
    const start = performance.now();
    const child = spawn(cmd, args, {
      cwd: options.cwd,
      env: options.env,
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, options.timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString('utf8').slice(0, MAX_OUTPUT_BYTES - stdout.length);
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString('utf8').slice(0, MAX_OUTPUT_BYTES - stderr.length);
      }
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: stderr + (err.message || 'Process launch failed'),
        exitCode: 1,
        timedOut: false,
        durationMs: Math.round(performance.now() - start),
      });
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        exitCode: code,
        timedOut,
        durationMs: Math.round(performance.now() - start),
      });
    });

    if (options.stdin && options.stdin.length > 0) {
      child.stdin.write(options.stdin);
    }
    child.stdin.end();
  });
}

async function readTraceJson(tracePath: string): Promise<{ steps: TraceStep[]; truncated: boolean }> {
  try {
    const raw = await fs.readFile(tracePath, 'utf8');
    const parsed = JSON.parse(raw) as { steps?: TraceStep[]; truncated?: boolean };
    if (Array.isArray(parsed.steps)) {
      return { steps: parsed.steps, truncated: Boolean(parsed.truncated) };
    }
  } catch {
    // Trace file may not exist on compile error or hard kill
  }
  return { steps: [], truncated: false };
}

export async function getRuntimeVersions(): Promise<Record<Language, string>> {
  if (runtimeVersionsCache) return runtimeVersionsCache;
  const safe = async (cmd: string, args: string[], fallback: string): Promise<string> => {
    try {
      const { stdout, stderr } = await execFileAsync(cmd, args, { timeout: 2000 });
      const firstLine = (stdout || stderr).split('\n')[0]?.trim();
      return firstLine || fallback;
    } catch {
      return fallback;
    }
  };
  const [py, js, cpp] = await Promise.all([
    safe('python3', ['--version'], 'Python 3'),
    safe('node', ['--version'], 'Node.js'),
    safe('g++', ['--version'], 'g++ (C++17)'),
  ]);
  runtimeVersionsCache = {
    python: py,
    javascript: `Node.js ${js}`,
    cpp: cpp.split('(')[0]?.trim() || 'g++',
  };
  return runtimeVersionsCache;
}

export async function executeCode(params: {
  language: Language;
  code: string;
  stdin?: string;
  trace?: boolean;
}): Promise<ExecutionResult> {
  const { language, code, stdin = '', trace = true } = params;
  if (typeof code !== 'string' || Buffer.byteLength(code, 'utf8') > MAX_CODE_BYTES) {
    throw new Error('Code exceeds maximum allowed size (50 KB).');
  }
  if (typeof stdin !== 'string' || Buffer.byteLength(stdin, 'utf8') > MAX_STDIN_BYTES) {
    throw new Error('Standard input exceeds maximum allowed size (10 KB).');
  }

  const versions = await getRuntimeVersions();
  const runId = crypto.randomUUID();
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `tracelab-${runId}-`));

  try {
    const env = createSanitizedEnv(tmpDir);
    const tracePath = safeResolveInside(tmpDir, 'trace.json');

    if (language === 'python') {
      const mainPath = safeResolveInside(tmpDir, 'main.py');
      const runnerPath = safeResolveInside(tmpDir, '_tracelab_runner.py');
      await fs.writeFile(mainPath, code, 'utf8');
      await fs.writeFile(runnerPath, PYTHON_RUNNER_SCRIPT, 'utf8');

      const args = trace ? ['-I', runnerPath, mainPath, tracePath] : ['-I', mainPath];
      const runRes = await runProcess('python3', args, {
        cwd: tmpDir,
        env,
        stdin,
        timeoutMs: RUN_TIMEOUT_MS,
      });

      const traceData = trace ? await readTraceJson(tracePath) : { steps: [], truncated: false };
      const cleanedStderr = runRes.stderr.replaceAll(mainPath, 'main.py').replaceAll(runnerPath, '<tracer>');

      return {
        ok: !runRes.timedOut && runRes.exitCode === 0,
        language,
        stdout: runRes.stdout,
        stderr: cleanedStderr,
        exitCode: runRes.exitCode,
        timedOut: runRes.timedOut,
        durationMs: runRes.durationMs,
        runtimeVersion: versions.python,
        steps: traceData.steps,
        traceTruncated: traceData.truncated,
        errorLine: runRes.exitCode !== 0 ? parseErrorLine(cleanedStderr, 'python') : undefined,
      };
    }

    if (language === 'javascript') {
      const mainPath = safeResolveInside(tmpDir, 'main.js');
      await fs.writeFile(mainPath, code, 'utf8');

      let useTrace = trace;
      let traceWarning: string | undefined;
      let runnerPath = mainPath;

      if (trace) {
        const inst = instrumentJavaScript(code);
        if (inst.instrumented) {
          runnerPath = safeResolveInside(tmpDir, '_tracelab_run.cjs');
          await fs.writeFile(runnerPath, buildJsRunnerFile(inst.code, tracePath), 'utf8');
        } else {
          useTrace = false;
          traceWarning = inst.warning;
        }
      }

      const runRes = await runProcess('node', ['--max-old-space-size=128', runnerPath], {
        cwd: tmpDir,
        env,
        stdin,
        timeoutMs: RUN_TIMEOUT_MS,
      });

      const traceData = useTrace ? await readTraceJson(tracePath) : { steps: [], truncated: false };
      const cleanedStderr = runRes.stderr.replaceAll(runnerPath, 'main.js').replaceAll(mainPath, 'main.js');

      return {
        ok: !runRes.timedOut && runRes.exitCode === 0,
        language,
        stdout: runRes.stdout,
        stderr: cleanedStderr,
        exitCode: runRes.exitCode,
        timedOut: runRes.timedOut,
        durationMs: runRes.durationMs,
        runtimeVersion: versions.javascript,
        steps: traceData.steps,
        traceTruncated: traceData.truncated,
        traceWarning,
        errorLine: runRes.exitCode !== 0 ? parseErrorLine(cleanedStderr, 'javascript') : undefined,
      };
    }

    if (language === 'cpp') {
      const mainPath = safeResolveInside(tmpDir, 'main.cpp');
      const binPath = safeResolveInside(tmpDir, 'program');
      await fs.writeFile(mainPath, code, 'utf8');

      let compileRes: Awaited<ReturnType<typeof runProcess>> | null = null;
      let useTrace = trace;
      let traceWarning: string | undefined;

      if (trace) {
        const headerPath = safeResolveInside(tmpDir, 'tracelab_trace.hpp');
        const tracedCppPath = safeResolveInside(tmpDir, '_tracelab_main.cpp');
        const inst = instrumentCpp(code);
        await fs.writeFile(headerPath, CPP_TRACE_HEADER, 'utf8');
        await fs.writeFile(tracedCppPath, inst.code, 'utf8');

        compileRes = await runProcess(
          'g++',
          ['-std=c++17', '-O0', '-I', tmpDir, tracedCppPath, '-o', binPath],
          { cwd: tmpDir, env, timeoutMs: COMPILE_TIMEOUT_MS },
        );

        if (compileRes.exitCode !== 0) {
          // Retry compiling unmodified source so real user compile errors keep exact line numbers
          useTrace = false;
          traceWarning = 'Ran without step tracing due to C++ syntax or template construct.';
          compileRes = await runProcess(
            'g++',
            ['-std=c++17', '-O0', mainPath, '-o', binPath],
            { cwd: tmpDir, env, timeoutMs: COMPILE_TIMEOUT_MS },
          );
        }
      } else {
        compileRes = await runProcess(
          'g++',
          ['-std=c++17', '-O0', mainPath, '-o', binPath],
          { cwd: tmpDir, env, timeoutMs: COMPILE_TIMEOUT_MS },
        );
      }

      if (compileRes.timedOut || compileRes.exitCode !== 0) {
        const cleanedErr = compileRes.stderr.replaceAll(mainPath, 'main.cpp');
        return {
          ok: false,
          language,
          stdout: '',
          stderr: cleanedErr,
          compileError: cleanedErr,
          exitCode: compileRes.exitCode,
          timedOut: compileRes.timedOut,
          durationMs: 0,
          compileDurationMs: compileRes.durationMs,
          runtimeVersion: versions.cpp,
          steps: [],
          traceTruncated: false,
          errorLine: parseErrorLine(cleanedErr, 'cpp'),
        };
      }

      const runEnv = createSanitizedEnv(tmpDir, { TRACELAB_TRACE_PATH: tracePath });
      const runRes = await runProcess(binPath, [], {
        cwd: tmpDir,
        env: runEnv,
        stdin,
        timeoutMs: RUN_TIMEOUT_MS,
      });

      const traceData = useTrace ? await readTraceJson(tracePath) : { steps: [], truncated: false };
      return {
        ok: !runRes.timedOut && runRes.exitCode === 0,
        language,
        stdout: runRes.stdout,
        stderr: runRes.stderr,
        exitCode: runRes.exitCode,
        timedOut: runRes.timedOut,
        durationMs: runRes.durationMs,
        compileDurationMs: compileRes.durationMs,
        runtimeVersion: versions.cpp,
        steps: traceData.steps,
        traceTruncated: traceData.truncated,
        traceWarning,
      };
    }

    throw new Error(`Unsupported language: ${String(language)}`);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
