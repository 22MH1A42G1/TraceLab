import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeVariableDiff,
  extractVisualArrays,
  formatDuration,
  parseErrorLine,
  sanitizeRoomId,
} from './traceUtils';
import type { StackFrame } from '../shared/types';

test('sanitizeRoomId keeps valid alphanumeric rooms and rejects short inputs', () => {
  assert.equal(sanitizeRoomId('team-alpha_01'), 'team-alpha_01');
  assert.equal(sanitizeRoomId('a!b@c#d'), 'abcd');
  assert.equal(sanitizeRoomId('ab'), '');
});

test('computeVariableDiff detects added, changed, and unchanged variables', () => {
  const prev = {
    i: { kind: 'number' as const, type: 'int', preview: '0', value: 0 },
    n: { kind: 'number' as const, type: 'int', preview: '5', value: 5 },
  };
  const curr = {
    i: { kind: 'number' as const, type: 'int', preview: '1', value: 1 },
    n: { kind: 'number' as const, type: 'int', preview: '5', value: 5 },
    min_idx: { kind: 'number' as const, type: 'int', preview: '1', value: 1 },
  };
  assert.deepEqual(computeVariableDiff(curr, prev), {
    i: 'changed',
    n: 'same',
    min_idx: 'added',
  });
});

test('extractVisualArrays finds numeric arrays, changed indices, and pointer variables', () => {
  const prev: StackFrame = {
    name: 'sort',
    line: 5,
    locals: {
      arr: {
        kind: 'array',
        type: 'list',
        preview: '[3, 1, 2]',
        items: [
          { kind: 'number', type: 'int', preview: '3', value: 3 },
          { kind: 'number', type: 'int', preview: '1', value: 1 },
          { kind: 'number', type: 'int', preview: '2', value: 2 },
        ],
      },
      i: { kind: 'number', type: 'int', preview: '0', value: 0 },
      j: { kind: 'number', type: 'int', preview: '1', value: 1 },
    },
  };
  const curr: StackFrame = {
    name: 'sort',
    line: 6,
    locals: {
      arr: {
        kind: 'array',
        type: 'list',
        preview: '[1, 3, 2]',
        items: [
          { kind: 'number', type: 'int', preview: '1', value: 1 },
          { kind: 'number', type: 'int', preview: '3', value: 3 },
          { kind: 'number', type: 'int', preview: '2', value: 2 },
        ],
      },
      i: { kind: 'number', type: 'int', preview: '0', value: 0 },
      min_idx: { kind: 'number', type: 'int', preview: '1', value: 1 },
      huge: { kind: 'number', type: 'int', preview: '99', value: 99 },
    },
  };

  const arrays = extractVisualArrays(curr, prev);
  assert.equal(arrays.length, 1);
  assert.equal(arrays[0].name, 'arr');
  assert.deepEqual(arrays[0].values, [1, 3, 2]);
  assert.deepEqual(arrays[0].changedIndices, [0, 1]);
  assert.deepEqual(arrays[0].pointers, [
    { name: 'i', index: 0 },
    { name: 'min_idx', index: 1 },
  ]);
});

test('parseErrorLine extracts line numbers across Python, JS, and C++', () => {
  assert.equal(parseErrorLine('File "main.py", line 7, in <module>', 'python'), 7);
  assert.equal(parseErrorLine('ReferenceError: x is not defined\n    at main.js:12:5', 'javascript'), 12);
  assert.equal(parseErrorLine("main.cpp:9:5: error: expected ';'", 'cpp'), 9);
});

test('formatDuration formats milliseconds and seconds cleanly', () => {
  assert.equal(formatDuration(42), '42 ms');
  assert.equal(formatDuration(1250), '1.25 s');
});
