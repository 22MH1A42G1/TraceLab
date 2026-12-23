import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Moon, Play, RotateCcw, Sun, Users } from 'lucide-react';
import { CodeEditor } from './components/CodeEditor';
import { CollabModal } from './components/CollabModal';
import { ExamplesDrawer } from './components/ExamplesDrawer';
import { ExecutionVisualizer } from './components/ExecutionVisualizer';
import { OutputPanel } from './components/OutputPanel';
import { useCollaboration } from './hooks/useCollaboration';
import { getDefaultCodeByLang } from './shared/examples';
import {
  LANGUAGE_META,
  type AlgorithmExample,
  type ExecutionResult,
  type Language,
} from './shared/types';

const LANGUAGES: Language[] = ['python', 'javascript', 'cpp'];

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('tracelab_theme');
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // Ignore storage errors
    }
    return true;
  });

  const [language, setLanguage] = useState<Language>('python');
  const [codeByLang, setCodeByLang] = useState<Record<Language, string>>(() => getDefaultCodeByLang());
  const [stdin, setStdin] = useState('');
  const [execution, setExecution] = useState<ExecutionResult | null>(null);
  const [lastRunBy, setLastRunBy] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(1);

  const [isCollabOpen, setIsCollabOpen] = useState(false);
  const [isExamplesOpen, setIsExamplesOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<'editor' | 'output' | 'visualizer'>('editor');
  const [jumpToLineRequest, setJumpToLineRequest] = useState<{ line: number; token: number } | null>(null);
  const [runtimeVersions, setRuntimeVersions] = useState<Record<Language, string>>({
    python: 'Python 3',
    javascript: 'Node.js',
    cpp: 'g++ C++17',
  });

  const codeBroadcastTimerRef = useRef<number | null>(null);
  const stdinBroadcastTimerRef = useRef<number | null>(null);
  const cursorBroadcastTimerRef = useRef<number | null>(null);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('tracelab_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  // Fetch live runtime versions for unboxed metadata text
  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.runtimes) {
          setRuntimeVersions(data.runtimes);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const collab = useCollaboration({
    onRoomHydrated: (data) => {
      setLanguage(data.language);
      setCodeByLang(data.codeByLang);
      setStdin(data.stdin);
      if (data.lastExecution) {
        setExecution(data.lastExecution);
        setLastRunBy(data.lastRunBy);
        setStepIndex(0);
      }
    },
    onRemoteCode: (lang, nextCode) => {
      setCodeByLang((prev) => ({ ...prev, [lang]: nextCode }));
    },
    onRemoteLanguage: (nextLang) => {
      setLanguage(nextLang);
    },
    onRemoteStdin: (nextStdin) => {
      setStdin(nextStdin);
    },
    onRemoteExecution: (result, runBy) => {
      setExecution(result);
      setLastRunBy(runBy);
      setStepIndex(0);
      setIsPlaying(false);
    },
  });

  // Playback timer for stepping through algorithm trace
  useEffect(() => {
    if (!isPlaying || !execution || execution.steps.length === 0) return;
    if (stepIndex >= execution.steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const intervalMs = Math.max(80, Math.round(550 / playSpeed));
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(execution.steps.length - 1, prev + 1));
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, execution, playSpeed]);

  const currentCode = codeByLang[language];

  const handleCodeChange = useCallback(
    (nextValue: string) => {
      setCodeByLang((prev) => ({ ...prev, [language]: nextValue }));
      if (codeBroadcastTimerRef.current) window.clearTimeout(codeBroadcastTimerRef.current);
      codeBroadcastTimerRef.current = window.setTimeout(() => {
        collab.emitCode(language, nextValue);
      }, 60);
    },
    [language, collab],
  );

  const handleLanguageChange = useCallback(
    (nextLang: Language) => {
      setLanguage(nextLang);
      setIsPlaying(false);
      collab.emitLanguage(nextLang);
    },
    [collab],
  );

  const handleStdinChange = useCallback(
    (nextStdin: string) => {
      setStdin(nextStdin);
      if (stdinBroadcastTimerRef.current) window.clearTimeout(stdinBroadcastTimerRef.current);
      stdinBroadcastTimerRef.current = window.setTimeout(() => {
        collab.emitStdin(nextStdin);
      }, 120);
    },
    [collab],
  );

  const handleCursorChange = useCallback(
    (line: number, col: number) => {
      if (cursorBroadcastTimerRef.current) window.clearTimeout(cursorBroadcastTimerRef.current);
      cursorBroadcastTimerRef.current = window.setTimeout(() => {
        collab.emitCursor(language, line, col);
      }, 80);
    },
    [language, collab],
  );

  const handleRun = useCallback(async () => {
    setIsRunning(true);
    setIsPlaying(false);
    try {
      const response = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          code: codeByLang[language],
          stdin,
          trace: true,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setExecution({
          ok: false,
          language,
          stdout: '',
          stderr: data?.error || 'Execution request failed.',
          exitCode: 1,
          timedOut: false,
          durationMs: 0,
          runtimeVersion: runtimeVersions[language],
          steps: [],
          traceTruncated: false,
        });
        setLastRunBy(collab.displayName);
      } else {
        const res = data as ExecutionResult;
        setExecution(res);
        setLastRunBy(collab.displayName);
        setStepIndex(0);
        collab.emitExecution(res);
        if (window.innerWidth < 1024 && res.steps.length > 0) {
          setMobilePane('visualizer');
        } else if (window.innerWidth < 1024) {
          setMobilePane('output');
        }
      }
    } catch {
      setExecution({
        ok: false,
        language,
        stdout: '',
        stderr: 'Could not reach the execution server. Check your connection and try again.',
        exitCode: 1,
        timedOut: false,
        durationMs: 0,
        runtimeVersion: runtimeVersions[language],
        steps: [],
        traceTruncated: false,
      });
      setLastRunBy(collab.displayName);
    } finally {
      setIsRunning(false);
    }
  }, [language, codeByLang, stdin, runtimeVersions, collab]);

  const handleSelectExample = useCallback(
    (example: AlgorithmExample) => {
      setLanguage(example.language);
      setCodeByLang((prev) => ({ ...prev, [example.language]: example.code }));
      if (example.stdin !== undefined) {
        setStdin(example.stdin);
        collab.emitStdin(example.stdin);
      }
      setExecution(null);
      setStepIndex(0);
      setIsPlaying(false);
      collab.emitLanguage(example.language);
      collab.emitCode(example.language, example.code);
      setMobilePane('editor');
    },
    [collab],
  );

  const handleResetTemplate = useCallback(() => {
    const defaults = getDefaultCodeByLang();
    const nextCode = defaults[language];
    setCodeByLang((prev) => ({ ...prev, [language]: nextCode }));
    setExecution(null);
    setStepIndex(0);
    setIsPlaying(false);
    collab.emitCode(language, nextCode);
  }, [language, collab]);

  const handleJumpToLine = useCallback((line: number) => {
    setJumpToLineRequest({ line, token: Date.now() });
    setMobilePane('editor');
  }, []);

  const remoteCursors = useMemo(
    () =>
      collab.collaborators.filter(
        (c) => c.clientId !== collab.selfId && c.language === language,
      ),
    [collab.collaborators, collab.selfId, language],
  );

  const activeTraceLine =
    execution && execution.language === language && execution.steps[stepIndex]
      ? execution.steps[stepIndex].line
      : null;

  const activeErrorLine =
    execution && execution.language === language && !execution.ok && execution.errorLine
      ? execution.errorLine
      : null;

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: strictly 1 row, 3 zones */}
      <header className="flex items-center justify-between gap-2 sm:gap-8 px-3 sm:px-6 h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shrink-0">
        {/* Zone 1: Single text element wordmark */}
        <a
          href={`?room=${encodeURIComponent(collab.roomId)}`}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          TraceLab
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="flex items-center gap-2 sm:gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setIsExamplesOpen(true)}
            aria-label="Examples"
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 p-1.5 sm:p-0 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 sm:hover:bg-transparent sm:dark:hover:bg-transparent"
          >
            <BookOpen className="w-4 h-4 sm:hidden" />
            <span className="hidden sm:inline">Examples</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCollabOpen(true)}
            aria-label={`Collaborate (${collab.collaborators.length})`}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 p-1.5 sm:p-0 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 sm:hover:bg-transparent sm:dark:hover:bg-transparent"
          >
            <Users className="w-4 h-4 sm:hidden" />
            <span className="hidden sm:inline">Collaborate</span>
            {collab.collaborators.length > 0 && (
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                ({collab.collaborators.length})
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleRun}
            disabled={isRunning}
            className="px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="sm:hidden">{isRunning ? 'Run...' : 'Run'}</span>
            <span className="hidden sm:inline">{isRunning ? 'Running...' : 'Run Code'}</span>
          </button>
        </div>
      </header>

      {/* Workspace Toolbar (Language Selector, File Metadata, Room Info) */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 h-11 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-4 shrink-0">
          <div
            className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800/80"
            role="group"
            aria-label="Select programming language"
          >
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => handleLanguageChange(lang)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === lang
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {LANGUAGE_META[lang].label}
              </button>
            ))}
          </div>

          <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
            {LANGUAGE_META[language].filename}
            <span aria-hidden="true" className="mx-2 font-sans">·</span>
            {runtimeVersions[language]}
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0 text-xs text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={handleResetTemplate}
            aria-label={`Reset ${LANGUAGE_META[language].label} code to default example`}
            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCollabOpen(true)}
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap font-mono"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Room {collab.roomId}</span>
          </button>
        </div>
      </div>

      {/* Mobile Pane Switcher (visible below lg) */}
      <div className="lg:hidden flex items-center border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shrink-0">
        {(['editor', 'output', 'visualizer'] as const).map((pane) => (
          <button
            key={pane}
            type="button"
            onClick={() => setMobilePane(pane)}
            className={`flex-1 py-2.5 text-xs font-medium capitalize border-b-2 transition-colors cursor-pointer ${
              mobilePane === pane
                ? 'border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300'
                : 'border-transparent text-slate-600 dark:text-slate-400'
            }`}
          >
            {pane === 'visualizer' && execution?.steps.length
              ? `Visualizer (${execution.steps.length})`
              : pane}
          </button>
        ))}
      </div>

      {/* Main Split Workbench */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left Column: Code Editor + Output Console */}
        <section
          className={`${
            mobilePane === 'visualizer' ? 'hidden lg:flex' : 'flex'
          } flex-col lg:w-[54%] min-w-0 min-h-0 lg:border-r border-slate-200 dark:border-slate-800 flex-1 lg:flex-none`}
        >
          {/* Editor Area */}
          <div
            className={`${
              mobilePane === 'output' ? 'hidden lg:block' : 'block'
            } flex-1 min-h-0 overflow-hidden bg-white dark:bg-slate-900`}
          >
            <CodeEditor
              value={currentCode}
              language={language}
              isDark={isDark}
              activeLine={activeTraceLine}
              errorLine={activeErrorLine}
              remoteCursors={remoteCursors}
              onChange={handleCodeChange}
              onCursorChange={handleCursorChange}
              onRunShortcut={handleRun}
              jumpToLineRequest={jumpToLineRequest}
            />
          </div>

          {/* Output & Stdin Area */}
          <div
            className={`${
              mobilePane === 'editor' ? 'hidden lg:flex' : 'flex'
            } flex-col lg:h-[34%] h-full min-h-[160px] border-t border-slate-200 dark:border-slate-800 shrink-0 lg:shrink`}
          >
            <OutputPanel
              execution={execution}
              isRunning={isRunning}
              stdin={stdin}
              onStdinChange={handleStdinChange}
              onClearOutput={() => {
                setExecution(null);
                setStepIndex(0);
                setIsPlaying(false);
              }}
              onJumpToLine={handleJumpToLine}
            />
          </div>
        </section>

        {/* Right Column: Execution Visualizer & Variable Inspector */}
        <section
          className={`${
            mobilePane === 'visualizer' ? 'flex' : 'hidden lg:flex'
          } flex-col lg:w-[46%] min-w-0 min-h-0 flex-1 lg:flex-none bg-white dark:bg-slate-950`}
        >
          <ExecutionVisualizer
            execution={execution}
            isRunning={isRunning}
            stepIndex={stepIndex}
            isPlaying={isPlaying}
            playSpeed={playSpeed}
            onStepChange={(idx) => {
              setIsPlaying(false);
              setStepIndex(idx);
            }}
            onTogglePlay={() => {
              if (!execution || execution.steps.length === 0) return;
              if (stepIndex >= execution.steps.length - 1) {
                setStepIndex(0);
                setIsPlaying(true);
              } else {
                setIsPlaying((p) => !p);
              }
            }}
            onSpeedChange={setPlaySpeed}
            onRunNow={handleRun}
            lastRunBy={lastRunBy}
          />
        </section>
      </main>

      <CollabModal
        isOpen={isCollabOpen}
        onClose={() => setIsCollabOpen(false)}
        roomId={collab.roomId}
        selfId={collab.selfId}
        displayName={collab.displayName}
        status={collab.status}
        collaborators={collab.collaborators}
        onUpdateDisplayName={collab.setDisplayName}
        onJoinRoom={collab.joinRoom}
        onCreateNewRoom={collab.createNewRoom}
      />

      <ExamplesDrawer
        isOpen={isExamplesOpen}
        onClose={() => setIsExamplesOpen(false)}
        activeLanguage={language}
        onSelectExample={handleSelectExample}
      />
    </div>
  );
}
