import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Terminal,
} from 'lucide-react';
import type { ExecutionResult, SerializedValue } from '../shared/types';
import {
  computeVariableDiff,
  extractVisualArrays,
  getPreviousComparableFrame,
} from '../utils/traceUtils';
import { ArrayVisualizer } from './ArrayVisualizer';

interface ExecutionVisualizerProps {
  execution: ExecutionResult | null;
  isRunning: boolean;
  stepIndex: number;
  isPlaying: boolean;
  playSpeed: number;
  onStepChange: (nextIndex: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (speed: number) => void;
  onRunNow: () => void;
  lastRunBy: string | null;
}

const SPEED_OPTIONS = [0.5, 1, 2, 4];

const EVENT_LABEL: Record<string, string> = {
  call: 'Entered function',
  line: 'Executed statement',
  return: 'Returned value',
  exception: 'Raised exception',
};

function renderValueInline(val: SerializedValue) {
  if (val.kind === 'number') {
    return (
      <span className="font-mono text-xs tabular-nums text-amber-700 dark:text-amber-300">
        {val.preview}
      </span>
    );
  }
  if (val.kind === 'string') {
    return (
      <span className="font-mono text-xs text-emerald-700 dark:text-emerald-300 break-all">
        {val.preview}
      </span>
    );
  }
  if (val.kind === 'boolean') {
    return (
      <span className="font-mono text-xs font-medium text-blue-700 dark:text-blue-300">
        {val.preview}
      </span>
    );
  }
  if (val.kind === 'null' || val.kind === 'undefined') {
    return (
      <span className="font-mono text-xs italic text-slate-500 dark:text-slate-400">
        {val.preview}
      </span>
    );
  }
  return (
    <span className="font-mono text-xs text-slate-800 dark:text-slate-200 break-all">
      {val.preview}
    </span>
  );
}

export function ExecutionVisualizer({
  execution,
  isRunning,
  stepIndex,
  isPlaying,
  playSpeed,
  onStepChange,
  onTogglePlay,
  onSpeedChange,
  onRunNow,
  lastRunBy,
}: ExecutionVisualizerProps) {
  const [selectedFrameOffset, setSelectedFrameOffset] = useState(0);

  const steps = execution?.steps || [];
  const totalSteps = steps.length;
  const clampedIdx = totalSteps > 0 ? Math.max(0, Math.min(stepIndex, totalSteps - 1)) : 0;
  const currentStep = totalSteps > 0 ? steps[clampedIdx] : null;

  useEffect(() => {
    setSelectedFrameOffset(0);
  }, [clampedIdx, execution]);

  if (isRunning) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <div className="w-7 h-7 border-2 border-slate-300 dark:border-slate-700 border-t-blue-600 dark:border-t-blue-400 rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          Compiling and tracing execution
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Capturing variable snapshots and output steps
        </p>
      </div>
    );
  }

  if (!execution) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <div className="w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center mb-4">
          <Layers className="w-5 h-5 text-slate-500 dark:text-slate-400" />
        </div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Execution Visualizer
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mt-2 leading-relaxed">
          Run your code to step through every execution line, watch arrays and pointers move, and inspect live variable states and call stacks.
        </p>
        <button
          type="button"
          onClick={onRunNow}
          className="mt-5 px-4 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
        >
          Run and Visualize
        </button>
      </div>
    );
  }

  if (totalSteps === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <div className="w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center mb-4">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
        </div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {execution.compileError
            ? 'Compilation failed before execution'
            : execution.timedOut
              ? 'Execution timed out'
              : 'No trace steps captured'}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mt-2 leading-relaxed">
          {execution.compileError
            ? 'Review the compiler error in the Output pane, fix the highlighted line, and run again.'
            : execution.traceWarning || 'Your program finished without recorded trace events. Check the Output pane for stdout and stderr.'}
        </p>
      </div>
    );
  }

  const stack = currentStep?.stack || [];
  const activeFrameIdx = Math.max(0, stack.length - 1 - selectedFrameOffset);
  const activeFrame = stack[activeFrameIdx] || null;
  const prevComparableFrame =
    selectedFrameOffset === 0 ? getPreviousComparableFrame(steps, clampedIdx) : null;
  const diff = activeFrame
    ? computeVariableDiff(activeFrame.locals, prevComparableFrame?.locals || null)
    : {};
  const visualArrays = extractVisualArrays(activeFrame, prevComparableFrame);
  const localEntries = activeFrame ? Object.entries(activeFrame.locals) : [];

  return (
    <div className="flex flex-col h-full min-h-0" data-testid="execution-visualizer">
      {/* Playback & Step Scrubber Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onStepChange(0)}
              disabled={clampedIdx === 0}
              aria-label="Jump to first step"
              className="p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onStepChange(Math.max(0, clampedIdx - 1))}
              disabled={clampedIdx === 0}
              aria-label="Previous step"
              className="p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause playback' : 'Play execution steps'}
              className="px-3 py-1.5 rounded-md text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => onStepChange(Math.min(totalSteps - 1, clampedIdx + 1))}
              disabled={clampedIdx >= totalSteps - 1}
              aria-label="Next step"
              className="p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onStepChange(totalSteps - 1)}
              disabled={clampedIdx >= totalSteps - 1}
              aria-label="Jump to final step"
              className="p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="speed-select" className="sr-only">
              Playback speed
            </label>
            <select
              id="speed-select"
              aria-label="Playback speed"
              value={playSpeed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              className="text-xs font-medium font-mono tabular-nums px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {SPEED_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}x speed
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onStepChange(0)}
              aria-label="Reset trace to start"
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrubber range */}
        <div className="space-y-1.5">
          <input
            type="range"
            aria-label="Execution step scrubber"
            min={0}
            max={Math.max(0, totalSteps - 1)}
            value={clampedIdx}
            onChange={(e) => onStepChange(Number(e.target.value))}
            className="w-full h-1.5 accent-blue-600 cursor-pointer bg-slate-200 dark:bg-slate-800 rounded-lg"
          />
          <div className="flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 flex-wrap">
            <div className="flex items-center gap-2 tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Step {clampedIdx + 1} of {totalSteps}
              </span>
              <span aria-hidden="true">·</span>
              <span>Line {currentStep?.line}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {currentStep?.func}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span>{currentStep ? EVENT_LABEL[currentStep.event] || currentStep.event : ''}</span>
              {lastRunBy && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Run by {lastRunBy}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {execution.traceTruncated && (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Trace capped at {totalSteps} steps to keep playback responsive.
          </p>
        )}
        {execution.traceWarning && (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            {execution.traceWarning}
          </p>
        )}
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 min-h-0">
        {/* Exception Banner */}
        {currentStep?.event === 'exception' && currentStep.exception && (
          <section className="p-3 rounded-md border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40">
            <div className="flex items-center gap-2 text-xs font-semibold text-red-700 dark:text-red-300 mb-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Exception on line {currentStep.line}</span>
            </div>
            <p className="font-mono text-xs text-red-800 dark:text-red-200 break-words">
              {currentStep.exception}
            </p>
          </section>
        )}

        {/* Return Value Callout */}
        {currentStep?.event === 'return' && currentStep.returnValue && (
          <section className="pb-4 border-b border-slate-200 dark:border-slate-800 flex items-baseline justify-between gap-4">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Return value ({currentStep.func})
            </span>
            <div className="flex items-baseline gap-2">
              {renderValueInline(currentStep.returnValue)}
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {currentStep.returnValue.type}
              </span>
            </div>
          </section>
        )}

        {/* Array & Sequence Visualization */}
        {visualArrays.length > 0 && (
          <section className="space-y-5 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xs font-semibold tracking-wide text-slate-900 dark:text-slate-100">
                Array and Pointer State
              </h2>
              <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 dark:bg-blue-500 inline-block" />
                  Pointer
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 dark:bg-amber-400 inline-block" />
                  Updated
                </span>
              </div>
            </div>
            {visualArrays.map((arr) => (
              <ArrayVisualizer key={arr.name} array={arr} />
            ))}
          </section>
        )}

        {/* Variable State Table */}
        <section className="space-y-3 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xs font-semibold tracking-wide text-slate-900 dark:text-slate-100">
              Variables in {activeFrame?.name || 'global'}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {localEntries.length} {localEntries.length === 1 ? 'variable' : 'variables'}
            </span>
          </div>

          {localEntries.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              No local variables initialized in this frame yet. Step forward to inspect state changes.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-1.5 pr-3">Name</th>
                    <th className="py-1.5 pr-3">Type</th>
                    <th className="py-1.5 pr-3">Value</th>
                    <th className="py-1.5 text-right">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {localEntries.map(([name, val]) => {
                    const change = diff[name] || 'same';
                    const isChanged = change === 'changed';
                    const isAdded = change === 'added';

                    return (
                      <tr
                        key={name}
                        className={
                          isChanged
                            ? 'bg-amber-50/70 dark:bg-amber-950/25'
                            : isAdded
                              ? 'bg-blue-50/60 dark:bg-blue-950/25'
                              : ''
                        }
                      >
                        <td className="py-2 pr-3 font-mono text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap align-top">
                          {name}
                        </td>
                        <td className="py-2 pr-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap align-top">
                          {val.type}
                        </td>
                        <td className="py-2 pr-3 align-top">
                          {renderValueInline(val)}
                        </td>
                        <td className="py-2 text-right whitespace-nowrap align-top">
                          {isChanged ? (
                            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                              Updated
                            </span>
                          ) : isAdded ? (
                            <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                              New
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 dark:text-slate-600">
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Call Stack Frames */}
        <section className="space-y-2.5 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xs font-semibold tracking-wide text-slate-900 dark:text-slate-100">
              Call Stack
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Depth {stack.length}
            </span>
          </div>
          <div className="space-y-1">
            {[...stack].reverse().map((frame, revIdx) => {
              const isSelected = revIdx === selectedFrameOffset;
              const isTop = revIdx === 0;
              return (
                <button
                  key={`${frame.name}-${revIdx}`}
                  type="button"
                  onClick={() => setSelectedFrameOffset(revIdx)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 border border-blue-200 dark:border-blue-900'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 border border-transparent'
                  }`}
                >
                  <span className="font-mono font-medium truncate">
                    {frame.name}()
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap ml-3">
                    Line {frame.line}{isTop ? ' · Active' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Output up to this step */}
        <section className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-900 dark:text-slate-100">
            <Terminal className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <h2>Output at Step {clampedIdx + 1}</h2>
          </div>
          <pre className="p-3 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words min-h-[56px] max-h-48 overflow-y-auto">
            {currentStep?.stdout ? currentStep.stdout : 'No output emitted yet at this step.'}
          </pre>
        </section>
      </div>
    </div>
  );
}
