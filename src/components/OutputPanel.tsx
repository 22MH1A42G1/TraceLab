import { useState } from 'react';
import { AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import type { ExecutionResult } from '../shared/types';
import { formatDuration } from '../utils/traceUtils';

interface OutputPanelProps {
  execution: ExecutionResult | null;
  isRunning: boolean;
  stdin: string;
  onStdinChange: (value: string) => void;
  onClearOutput: () => void;
  onJumpToLine: (line: number) => void;
}

export function OutputPanel({
  execution,
  isRunning,
  stdin,
  onStdinChange,
  onClearOutput,
  onJumpToLine,
}: OutputPanelProps) {
  const [tab, setTab] = useState<'output' | 'stdin'>('output');

  const hasError = Boolean(
    execution && (!execution.ok || execution.compileError || execution.stderr.trim().length > 0),
  );

  return (
    <div className="flex flex-col h-full min-h-0 bg-white dark:bg-slate-950">
      {/* Header tabs */}
      <div className="flex items-center justify-between gap-4 px-4 h-10 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 shrink-0">
        <div className="flex items-center gap-1" role="tablist" aria-label="Console tabs">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'output'}
            onClick={() => setTab('output')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'output'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Output
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'stdin'}
            onClick={() => setTab('stdin')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'stdin'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Input (stdin)
          </button>
        </div>

        <div className="flex items-center gap-3 min-w-0">
          {execution && !isRunning && tab === 'output' && (
            <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums truncate">
              {execution.ok ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Exited 0
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-medium whitespace-nowrap">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {execution.timedOut
                    ? 'Timed out'
                    : execution.compileError
                      ? 'Compile error'
                      : `Exit ${execution.exitCode ?? 1}`}
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{formatDuration(execution.durationMs)}</span>
              {typeof execution.compileDurationMs === 'number' && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline whitespace-nowrap">
                    Built in {formatDuration(execution.compileDurationMs)}
                  </span>
                </>
              )}
            </div>
          )}

          {execution && tab === 'output' && (
            <button
              type="button"
              onClick={onClearOutput}
              aria-label="Clear output console"
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      {tab === 'stdin' ? (
        <div className="flex-1 p-3 min-h-0 flex flex-col">
          <label htmlFor="stdin-textarea" className="sr-only">
            Program standard input
          </label>
          <textarea
            id="stdin-textarea"
            value={stdin}
            onChange={(e) => onStdinChange(e.target.value)}
            placeholder="Optional input passed to stdin when the program runs (synced across collaborators)..."
            className="flex-1 w-full resize-none font-mono text-xs p-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>
      ) : (
        <div
          className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed min-h-0"
          data-testid="output-console"
        >
          {isRunning ? (
            <p className="text-slate-500 dark:text-slate-400">Running program...</p>
          ) : !execution ? (
            <p className="text-slate-500 dark:text-slate-400">
              Output will appear here when you run your code (Ctrl/Cmd + Enter).
            </p>
          ) : (
            <div className="space-y-3">
              {execution.stdout && (
                <pre className="whitespace-pre-wrap break-words text-slate-900 dark:text-slate-100">
                  {execution.stdout}
                </pre>
              )}

              {hasError && (
                <div className="space-y-1.5">
                  {execution.errorLine && (
                    <button
                      type="button"
                      onClick={() => onJumpToLine(execution.errorLine!)}
                      className="text-[11px] font-sans font-medium text-red-700 dark:text-red-400 underline underline-offset-2 hover:text-red-800 dark:hover:text-red-300 cursor-pointer"
                    >
                      Jump to line {execution.errorLine}
                    </button>
                  )}
                  <pre className="whitespace-pre-wrap break-words text-red-700 dark:text-red-400">
                    {execution.compileError || execution.stderr || (execution.timedOut ? 'Process terminated after exceeding the 5-second limit.' : 'Program exited with an error.')}
                  </pre>
                </div>
              )}

              {!execution.stdout && !hasError && (
                <p className="text-slate-500 dark:text-slate-400 italic">
                  Program finished with no output.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
