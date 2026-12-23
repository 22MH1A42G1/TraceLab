import test from 'node:test';
import assert from 'node:assert/strict';
import { ALGORITHM_EXAMPLES } from '../src/shared/examples';
import { executeCode } from './executor';

test('executes Python Selection Sort with stdout and visual trace steps', async () => {
  const ex = ALGORITHM_EXAMPLES.find((e) => e.id === 'py-selection-sort')!;
  const res = await executeCode({ language: 'python', code: ex.code, trace: true });
  assert.equal(res.ok, true, res.stderr);
  assert.match(res.stdout, /Sorted: \[9, 18, 23, 29, 42, 51, 65\]/);
  assert.ok(res.steps.length > 10, `expected > 10 steps, got ${res.steps.length}`);
  assert.ok(res.steps.some((s) => s.stack.some((f) => 'arr' in f.locals)));
});

test('executes JavaScript Selection Sort with stdout and visual trace steps', async () => {
  const ex = ALGORITHM_EXAMPLES.find((e) => e.id === 'js-selection-sort')!;
  const res = await executeCode({ language: 'javascript', code: ex.code, trace: true });
  assert.equal(res.ok, true, res.stderr);
  assert.match(res.stdout, /Sorted: 11, 16, 28, 31, 45, 54, 72/);
  assert.ok(res.steps.length > 10, `expected > 10 steps, got ${res.steps.length}`);
  assert.ok(res.steps.some((s) => s.stack.some((f) => 'arr' in f.locals)));
});

test('executes C++ Selection Sort with stdout and visual trace steps', async () => {
  const ex = ALGORITHM_EXAMPLES.find((e) => e.id === 'cpp-selection-sort')!;
  const res = await executeCode({ language: 'cpp', code: ex.code, trace: true });
  assert.equal(res.ok, true, res.compileError || res.stderr);
  assert.match(res.stdout, /Sorted: 9 18 23 29 42 51 65/);
  assert.ok(res.steps.length > 10, `expected > 10 steps, got ${res.steps.length}`);
  assert.ok(res.steps.some((s) => s.stack.some((f) => 'arr' in f.locals)));
});

test('executes C++ Binary Search and captures pointers', async () => {
  const ex = ALGORITHM_EXAMPLES.find((e) => e.id === 'cpp-binary-search')!;
  const res = await executeCode({ language: 'cpp', code: ex.code, trace: true });
  assert.equal(res.ok, true, res.compileError || res.stderr);
  assert.match(res.stdout, /Result index: 6/);
  assert.ok(res.steps.length > 5);
});

test('reports syntax/compile errors with line numbers without crashing', async () => {
  const pyErr = await executeCode({ language: 'python', code: 'x = 1\ny = (2 + 3\n', trace: true });
  assert.equal(pyErr.ok, false);
  assert.ok(pyErr.stderr.length > 0);
  assert.equal(pyErr.errorLine, 2);

  const cppErr = await executeCode({
    language: 'cpp',
    code: '#include <iostream>\nint main() {\n  int x = 5\n  return 0;\n}',
    trace: true,
  });
  assert.equal(cppErr.ok, false);
  assert.ok(cppErr.compileError && cppErr.compileError.includes('error'));
  assert.ok(typeof cppErr.errorLine === 'number' && cppErr.errorLine >= 3);
});

test('does not leak host environment secrets to executed code', async () => {
  const prev = process.env.TEST_SECRET_TOKEN;
  process.env.TEST_SECRET_TOKEN = 'super-secret-value-123';
  try {
    const res = await executeCode({
      language: 'python',
      code: 'import os\nprint(os.environ.get("TEST_SECRET_TOKEN", "SAFE"))\n',
      trace: false,
    });
    assert.equal(res.ok, true);
    assert.equal(res.stdout.trim(), 'SAFE');
  } finally {
    if (prev === undefined) delete process.env.TEST_SECRET_TOKEN;
    else process.env.TEST_SECRET_TOKEN = prev;
  }
});
