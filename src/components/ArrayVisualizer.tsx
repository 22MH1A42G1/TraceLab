import type { VisualArray } from '../utils/traceUtils';

interface ArrayVisualizerProps {
  array: VisualArray;
}

export function ArrayVisualizer({ array }: ArrayVisualizerProps) {
  const maxAbs = Math.max(1, ...array.values.map((v) => Math.abs(v)));
  const minVal = Math.min(...array.values);
  const allPositive = minVal >= 0;

  // Group pointer variable names by array index
  const pointersByIndex = new Map<number, string[]>();
  for (const p of array.pointers) {
    const existing = pointersByIndex.get(p.index) || [];
    existing.push(p.name);
    pointersByIndex.set(p.index, existing);
  }

  return (
    <div className="space-y-3" data-testid={`visual-array-${array.name}`}>
      <div className="flex items-baseline justify-between gap-4">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
            {array.name}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {array.values.length} items
          </span>
        </div>
        {array.changedIndices.length > 0 && (
          <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
            Updated index {array.changedIndices.join(', ')}
          </span>
        )}
      </div>

      {/* Bar chart representation */}
      <div className="flex items-end gap-1.5 h-32 px-2 pt-5 pb-1 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-md overflow-x-auto">
        {array.values.map((val, idx) => {
          const isChanged = array.changedIndices.includes(idx);
          const ptrs = pointersByIndex.get(idx) || [];
          const hasPointer = ptrs.length > 0;
          const heightPct = allPositive
            ? Math.max(10, Math.round((val / maxAbs) * 100))
            : Math.max(12, Math.round((Math.abs(val) / maxAbs) * 100));

          const barColor = isChanged
            ? 'bg-amber-500 dark:bg-amber-400'
            : hasPointer
              ? 'bg-blue-600 dark:bg-blue-500'
              : 'bg-slate-400/70 dark:bg-slate-600';

          return (
            <div
              key={idx}
              className="flex flex-col items-center justify-end flex-1 min-w-[28px] h-full"
            >
              <span
                className={`text-[11px] font-mono tabular-nums mb-1 leading-none ${
                  isChanged
                    ? 'font-semibold text-amber-700 dark:text-amber-300'
                    : hasPointer
                      ? 'font-semibold text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {val}
              </span>
              <div
                className={`w-full max-w-[44px] rounded-t-sm transition-all duration-150 ${barColor}`}
                style={{ height: `${heightPct}%` }}
                aria-label={`${array.name}[${idx}] = ${val}${isChanged ? ' (updated)' : ''}${hasPointer ? ` (pointer ${ptrs.join(', ')})` : ''}`}
              />
            </div>
          );
        })}
      </div>

      {/* Indexed cell strip + pointer labels */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {array.values.map((val, idx) => {
          const isChanged = array.changedIndices.includes(idx);
          const ptrs = pointersByIndex.get(idx) || [];
          const hasPointer = ptrs.length > 0;

          return (
            <div key={idx} className="flex flex-col items-center flex-1 min-w-[28px] gap-1">
              <div
                className={`w-full max-w-[48px] text-center py-1 font-mono text-xs tabular-nums rounded border transition-colors ${
                  isChanged
                    ? 'border-amber-500/70 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-500/60 font-semibold'
                    : hasPointer
                      ? 'border-blue-500/70 bg-blue-50 text-blue-900 dark:bg-blue-950/50 dark:text-blue-200 dark:border-blue-400/60 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {val}
              </div>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-500 tabular-nums leading-none">
                {idx}
              </span>
              {ptrs.length > 0 && (
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-[10px] font-mono font-semibold text-blue-700 dark:text-blue-300 leading-tight whitespace-nowrap">
                    {ptrs.join(', ')}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
