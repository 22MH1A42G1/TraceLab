export type Language = 'python' | 'javascript' | 'cpp';

export type TraceEventType = 'line' | 'call' | 'return' | 'exception';

export type SerializedValueKind =
  | 'number'
  | 'string'
  | 'boolean'
  | 'null'
  | 'undefined'
  | 'array'
  | 'object'
  | 'set'
  | 'function'
  | 'other';

export interface SerializedValue {
  kind: SerializedValueKind;
  type: string;
  preview: string;
  value?: number | string | boolean | null;
  items?: SerializedValue[];
  entries?: Array<{ key: string; value: SerializedValue }>;
  length?: number;
  truncated?: boolean;
}

export interface StackFrame {
  name: string;
  line: number;
  locals: Record<string, SerializedValue>;
}

export interface TraceStep {
  index: number;
  line: number;
  event: TraceEventType;
  func: string;
  stdout: string;
  stack: StackFrame[];
  returnValue?: SerializedValue;
  exception?: string;
  note?: string;
}

export interface ExecutionResult {
  ok: boolean;
  language: Language;
  stdout: string;
  stderr: string;
  compileError?: string;
  exitCode: number | null;
  timedOut: boolean;
  durationMs: number;
  compileDurationMs?: number;
  runtimeVersion: string;
  steps: TraceStep[];
  traceTruncated: boolean;
  traceWarning?: string;
  errorLine?: number;
}

export interface AlgorithmExample {
  id: string;
  title: string;
  category: 'Sorting' | 'Searching' | 'Recursion' | 'Dynamic Programming';
  description: string;
  language: Language;
  code: string;
  stdin?: string;
}

export interface Collaborator {
  clientId: string;
  name: string;
  color: string;
  language: Language;
  cursorLine: number;
  cursorCol: number;
  active: boolean;
}

export interface RoomStatePayload {
  roomId: string;
  language: Language;
  codeByLang: Record<Language, string>;
  stdin: string;
  version: number;
  collaborators: Collaborator[];
  lastExecution: ExecutionResult | null;
  lastRunBy: string | null;
}

export type ClientWsMessage =
  | { type: 'room:join'; roomId: string; name: string; color?: string }
  | { type: 'code:update'; language: Language; code: string }
  | { type: 'language:change'; language: Language }
  | { type: 'stdin:change'; stdin: string }
  | { type: 'cursor:move'; language: Language; line: number; col: number }
  | { type: 'profile:update'; name: string }
  | { type: 'execution:share'; result: ExecutionResult; runBy: string };

export type ServerWsMessage =
  | { type: 'room:state'; payload: RoomStatePayload; selfId: string }
  | { type: 'code:updated'; language: Language; code: string; version: number; clientId: string }
  | { type: 'language:changed'; language: Language; version: number; clientId: string }
  | { type: 'stdin:changed'; stdin: string; version: number; clientId: string }
  | { type: 'cursor:moved'; clientId: string; language: Language; line: number; col: number }
  | { type: 'presence:updated'; collaborators: Collaborator[] }
  | { type: 'execution:shared'; result: ExecutionResult; runBy: string; clientId: string }
  | { type: 'error'; message: string };

export const LANGUAGE_META: Record<
  Language,
  { label: string; shortLabel: string; filename: string; runtimeLabel: string }
> = {
  python: {
    label: 'Python',
    shortLabel: 'PY',
    filename: 'main.py',
    runtimeLabel: 'Python 3',
  },
  javascript: {
    label: 'JavaScript',
    shortLabel: 'JS',
    filename: 'main.js',
    runtimeLabel: 'Node.js',
  },
  cpp: {
    label: 'C++',
    shortLabel: 'C++',
    filename: 'main.cpp',
    runtimeLabel: 'g++ (C++17)',
  },
};
