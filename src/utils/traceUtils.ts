import type { SerializedValue, StackFrame, TraceStep } from '../shared/types';

export type ChangeStatus = 'same' | 'changed' | 'added';

export interface VisualArray {
  name: string;
  values: number[];
  rawItems: SerializedValue[];
  pointers: Array<{ name: string; index: number }>;
  changedIndices: number[];
}

const POINTER_NAME_SET = new Set([
  'i',
  'j',
  'k',
  'l',
  'r',
  'left',
  'right',
  'low',
  'high',
  'lo',
  'hi',
  'mid',
  'pivot',
  'min_idx',
  'max_idx',
  'minIdx',
  'maxIdx',
  'idx',
  'index',
  'pos',
  'found',
  'curr',
  'prev',
  'start',
  'end',
]);

export function sanitizeRoomId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  return cleaned.length >= 3 ? cleaned : '';
}

export function computeVariableDiff(
  currentLocals: Record<string, SerializedValue>,
  previousLocals: Record<string, SerializedValue> | null,
): Record<string, ChangeStatus> {
  const diff: Record<string, ChangeStatus> = {};
  for (const [key, val] of Object.entries(currentLocals)) {
    if (!previousLocals || !(key in previousLocals)) {
      diff[key] = 'added';
    } else if (previousLocals[key].preview !== val.preview) {
      diff[key] = 'changed';
    } else {
      diff[key] = 'same';
    }
  }
  return diff;
}

export function isNumericArray(val: SerializedValue): boolean {
  if (val.kind !== 'array' || !val.items || val.items.length === 0 || val.items.length > 40) {
    return false;
  }
  return val.items.every(
    (item) => item.kind === 'number' && typeof item.value === 'number' && Number.isFinite(item.value),
  );
}

export function extractVisualArrays(
  currentFrame: StackFrame | null,
  previousFrame: StackFrame | null,
): VisualArray[] {
  if (!currentFrame) return [];
  const locals = currentFrame.locals;
  const prevLocals = previousFrame?.name === currentFrame.name ? previousFrame.locals : null;

  const result: VisualArray[] = [];
  for (const [name, val] of Object.entries(locals)) {
    if (!isNumericArray(val) || !val.items) continue;

    const values = val.items.map((item) => item.value as number);
    const prevVal = prevLocals?.[name];
    const changedIndices: number[] = [];

    if (prevVal && prevVal.kind === 'array' && prevVal.items) {
      for (let i = 0; i < values.length; i++) {
        const prevItem = prevVal.items[i];
        if (!prevItem || prevItem.value !== values[i]) {
          changedIndices.push(i);
        }
      }
    }

    const pointers: Array<{ name: string; index: number }> = [];
    for (const [pName, pVal] of Object.entries(locals)) {
      if (pName === name) continue;
      if (
        pVal.kind === 'number' &&
        typeof pVal.value === 'number' &&
        Number.isInteger(pVal.value) &&
        pVal.value >= 0 &&
        pVal.value < values.length &&
        (POINTER_NAME_SET.has(pName) || /(_idx|Idx|_pos|Pos|index|Index)$/.test(pName))
      ) {
        pointers.push({ name: pName, index: pVal.value });
      }
    }

    result.push({
      name,
      values,
      rawItems: val.items,
      pointers,
      changedIndices,
    });
  }
  return result;
}

export function getPreviousComparableFrame(
  steps: TraceStep[],
  stepIndex: number,
): StackFrame | null {
  if (stepIndex <= 0 || stepIndex >= steps.length) return null;
  const currStep = steps[stepIndex];
  const currTop = currStep.stack[currStep.stack.length - 1];
  if (!currTop) return null;

  const prevStep = steps[stepIndex - 1];
  const prevTop = prevStep.stack[prevStep.stack.length - 1];
  if (prevTop && prevTop.name === currTop.name && prevStep.stack.length === currStep.stack.length) {
    return prevTop;
  }

  for (let i = stepIndex - 1; i >= Math.max(0, stepIndex - 10); i--) {
    const candidate = steps[i];
    if (
      candidate.stack.length === currStep.stack.length &&
      candidate.stack[candidate.stack.length - 1]?.name === currTop.name
    ) {
      return candidate.stack[candidate.stack.length - 1];
    }
  }
  return null;
}

export function parseErrorLine(stderr: string, language: 'python' | 'javascript' | 'cpp'): number | undefined {
  if (!stderr) return undefined;
  if (language === 'python') {
    const matches = [...stderr.matchAll(/line (\d+)/g)];
    if (matches.length > 0) {
      return Number(matches[matches.length - 1][1]);
    }
  } else if (language === 'javascript') {
    const match = stderr.match(/main\.js:(\d+)(?::\d+)?/);
    if (match) return Number(match[1]);
  } else if (language === 'cpp') {
    const match = stderr.match(/main\.cpp:(\d+)(?::\d+)?:\s*error/);
    if (match) return Number(match[1]);
    const fallback = stderr.match(/main\.cpp:(\d+)/);
    if (fallback) return Number(fallback[1]);
  }
  return undefined;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}
