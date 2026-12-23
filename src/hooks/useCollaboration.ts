import { useCallback, useEffect, useRef, useState } from 'react';
import { getDefaultCodeByLang } from '../shared/examples';
import type {
  ClientWsMessage,
  Collaborator,
  ExecutionResult,
  Language,
  ServerWsMessage,
} from '../shared/types';
import { sanitizeRoomId } from '../utils/traceUtils';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'offline';

function generateRoomCode(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < bytes.length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function getInitialRoomId(): string {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = sanitizeRoomId(params.get('room') || '');
  if (fromUrl) return fromUrl;
  const fresh = generateRoomCode();
  const url = new URL(window.location.href);
  url.searchParams.set('room', fresh);
  window.history.replaceState({}, '', url.toString());
  return fresh;
}

function getInitialDisplayName(): string {
  try {
    const saved = window.localStorage.getItem('tracelab_display_name');
    if (saved && saved.trim()) return saved.trim().slice(0, 28);
  } catch {
    // Ignore storage errors
  }
  const suffix = Math.floor(10 + Math.random() * 89);
  return `Coder ${suffix}`;
}

export interface UseCollaborationOptions {
  onRemoteCode: (language: Language, code: string) => void;
  onRemoteLanguage: (language: Language) => void;
  onRemoteStdin: (stdin: string) => void;
  onRemoteExecution: (result: ExecutionResult, runBy: string) => void;
  onRoomHydrated: (data: {
    language: Language;
    codeByLang: Record<Language, string>;
    stdin: string;
    lastExecution: ExecutionResult | null;
    lastRunBy: string | null;
  }) => void;
}

export function useCollaboration(options: UseCollaborationOptions) {
  const [roomId, setRoomId] = useState<string>(() => getInitialRoomId());
  const [displayName, setDisplayNameState] = useState<string>(() => getInitialDisplayName());
  const [selfId, setSelfId] = useState<string | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);
  const isMountedRef = useRef(true);
  const roomIdRef = useRef(roomId);
  const nameRef = useRef(displayName);
  const optionsRef = useRef(options);
  const hasHydratedRoomRef = useRef<string | null>(null);

  optionsRef.current = options;
  roomIdRef.current = roomId;
  nameRef.current = displayName;

  const sendMessage = useCallback((msg: ClientWsMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const connect = useCallback(() => {
    if (!isMountedRef.current) return;
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    setStatus(retryCountRef.current > 0 ? 'reconnecting' : 'connecting');

    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      setStatus('offline');
      return;
    }
    wsRef.current = ws;

    ws.onopen = () => {
      if (!isMountedRef.current) {
        ws.close();
        return;
      }
      retryCountRef.current = 0;
      setStatus('connected');
      ws.send(
        JSON.stringify({
          type: 'room:join',
          roomId: roomIdRef.current,
          name: nameRef.current,
        } satisfies ClientWsMessage),
      );
    };

    ws.onmessage = (event) => {
      let msg: ServerWsMessage;
      try {
        msg = JSON.parse(String(event.data)) as ServerWsMessage;
      } catch {
        return;
      }

      if (msg.type === 'room:state') {
        setSelfId(msg.selfId);
        setCollaborators(msg.payload.collaborators);
        const isFreshRoom = hasHydratedRoomRef.current !== msg.payload.roomId;
        hasHydratedRoomRef.current = msg.payload.roomId;
        if (isFreshRoom || msg.payload.version >= 1) {
          optionsRef.current.onRoomHydrated({
            language: msg.payload.language,
            codeByLang: msg.payload.codeByLang || getDefaultCodeByLang(),
            stdin: msg.payload.stdin || '',
            lastExecution: msg.payload.lastExecution,
            lastRunBy: msg.payload.lastRunBy,
          });
        }
        return;
      }

      if (msg.type === 'code:updated') {
        optionsRef.current.onRemoteCode(msg.language, msg.code);
        return;
      }

      if (msg.type === 'language:changed') {
        optionsRef.current.onRemoteLanguage(msg.language);
        return;
      }

      if (msg.type === 'stdin:changed') {
        optionsRef.current.onRemoteStdin(msg.stdin);
        return;
      }

      if (msg.type === 'presence:updated') {
        setCollaborators(msg.collaborators);
        return;
      }

      if (msg.type === 'cursor:moved') {
        setCollaborators((prev) =>
          prev.map((c) =>
            c.clientId === msg.clientId
              ? { ...c, language: msg.language, cursorLine: msg.line, cursorCol: msg.col }
              : c,
          ),
        );
        return;
      }

      if (msg.type === 'execution:shared') {
        optionsRef.current.onRemoteExecution(msg.result, msg.runBy);
      }
    };

    ws.onclose = () => {
      wsRef.current = null;
      if (!isMountedRef.current) return;
      setStatus('reconnecting');
      const delay = Math.min(8000, 600 * Math.pow(1.6, retryCountRef.current));
      retryCountRef.current += 1;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = window.setTimeout(() => connect(), delay);
    };

    ws.onerror = () => {
      // Handled via onclose reconnect
    };
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    connect();
    return () => {
      isMountedRef.current = false;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  const joinRoom = useCallback(
    (rawRoom: string): boolean => {
      const cleaned = sanitizeRoomId(rawRoom);
      if (!cleaned) return false;
      setRoomId(cleaned);
      hasHydratedRoomRef.current = null;
      const url = new URL(window.location.href);
      url.searchParams.set('room', cleaned);
      window.history.replaceState({}, '', url.toString());
      sendMessage({ type: 'room:join', roomId: cleaned, name: nameRef.current });
      return true;
    },
    [sendMessage],
  );

  const createNewRoom = useCallback(() => {
    const code = generateRoomCode();
    joinRoom(code);
    return code;
  }, [joinRoom]);

  const setDisplayName = useCallback(
    (name: string) => {
      const trimmed = name.trim().slice(0, 28) || 'Guest';
      setDisplayNameState(trimmed);
      try {
        window.localStorage.setItem('tracelab_display_name', trimmed);
      } catch {
        // Ignore storage errors
      }
      sendMessage({ type: 'profile:update', name: trimmed });
    },
    [sendMessage],
  );

  const emitCode = useCallback(
    (language: Language, code: string) => {
      sendMessage({ type: 'code:update', language, code });
    },
    [sendMessage],
  );

  const emitLanguage = useCallback(
    (language: Language) => {
      sendMessage({ type: 'language:change', language });
    },
    [sendMessage],
  );

  const emitStdin = useCallback(
    (stdin: string) => {
      sendMessage({ type: 'stdin:change', stdin });
    },
    [sendMessage],
  );

  const emitCursor = useCallback(
    (language: Language, line: number, col: number) => {
      sendMessage({ type: 'cursor:move', language, line, col });
    },
    [sendMessage],
  );

  const emitExecution = useCallback(
    (result: ExecutionResult) => {
      sendMessage({ type: 'execution:share', result, runBy: nameRef.current });
    },
    [sendMessage],
  );

  return {
    roomId,
    selfId,
    displayName,
    status,
    collaborators,
    joinRoom,
    createNewRoom,
    setDisplayName,
    emitCode,
    emitLanguage,
    emitStdin,
    emitCursor,
    emitExecution,
  };
}
