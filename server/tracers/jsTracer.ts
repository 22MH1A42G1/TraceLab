import * as acorn from 'acorn';

interface Edit {
  start: number;
  end: number;
  text: string;
}

interface AstNode {
  type: string;
  start: number;
  end: number;
  loc?: { start: { line: number; column: number }; end: { line: number; column: number } };
  [key: string]: unknown;
}

const MAX_VAR_NAME = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function collectPatternNames(pattern: AstNode | null | undefined, out: Set<string>): void {
  if (!pattern) return;
  switch (pattern.type) {
    case 'Identifier': {
      const name = String(pattern.name ?? '');
      if (MAX_VAR_NAME.test(name) && !name.startsWith('__tl_')) {
        out.add(name);
      }
      break;
    }
    case 'ArrayPattern': {
      const elements = (pattern.elements as Array<AstNode | null>) || [];
      for (const el of elements) collectPatternNames(el, out);
      break;
    }
    case 'ObjectPattern': {
      const props = (pattern.properties as AstNode[]) || [];
      for (const prop of props) {
        if (prop.type === 'RestElement') {
          collectPatternNames(prop.argument as AstNode, out);
        } else {
          collectPatternNames(prop.value as AstNode, out);
        }
      }
      break;
    }
    case 'AssignmentPattern':
      collectPatternNames(pattern.left as AstNode, out);
      break;
    case 'RestElement':
      collectPatternNames(pattern.argument as AstNode, out);
      break;
    default:
      break;
  }
}

function collectDeclaredNamesInStatement(node: AstNode, out: Set<string>): void {
  if (!node) return;
  if (node.type === 'VariableDeclaration') {
    const declarations = (node.declarations as AstNode[]) || [];
    for (const d of declarations) {
      collectPatternNames(d.id as AstNode, out);
    }
  } else if (node.type === 'FunctionDeclaration' && node.id) {
    collectPatternNames(node.id as AstNode, out);
  }
}

function makeSnapshotExpr(names: Set<string>): string {
  const entries = [...names].map((n) => `${JSON.stringify(n)}: (typeof ${n} === 'undefined' ? undefined : ${n})`);
  return `() => ({ ${entries.join(', ')} })`;
}

export function instrumentJavaScript(source: string): { code: string; instrumented: boolean; warning?: string } {
  let ast: AstNode;
  try {
    ast = acorn.parse(source, {
      ecmaVersion: 2022,
      sourceType: 'script',
      locations: true,
    }) as unknown as AstNode;
  } catch (err) {
    return {
      code: source,
      instrumented: false,
      warning: err instanceof Error ? err.message : 'Unable to parse JavaScript for tracing',
    };
  }

  const edits: Edit[] = [];

  function wrapBodyStatements(statements: AstNode[], funcName: string, scopeVars: Set<string>, isFuncBody = false): void {
    const currentVars = new Set<string>(scopeVars);
    // Pre-collect var and function declarations in this block for hoisting safety
    for (const stmt of statements) {
      if (stmt.type === 'VariableDeclaration' && stmt.kind === 'var') {
        collectDeclaredNamesInStatement(stmt, currentVars);
      }
    }

    for (const stmt of statements) {
      if (stmt.type === 'FunctionDeclaration') {
        instrumentFunction(stmt);
        continue;
      }

      const line = stmt.loc?.start.line ?? 1;

      if (stmt.type === 'BlockStatement') {
        wrapBodyStatements(stmt.body as AstNode[], funcName, currentVars);
        continue;
      }

      if (stmt.type === 'IfStatement') {
        edits.push({
          start: stmt.start,
          end: stmt.start,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`,
        });
        instrumentSubStatement(stmt.consequent as AstNode, funcName, currentVars);
        if (stmt.alternate) {
          instrumentSubStatement(stmt.alternate as AstNode, funcName, currentVars);
        }
        continue;
      }

      if (stmt.type === 'ForStatement') {
        const loopVars = new Set(currentVars);
        if (stmt.init && (stmt.init as AstNode).type === 'VariableDeclaration') {
          collectDeclaredNamesInStatement(stmt.init as AstNode, loopVars);
        }
        edits.push({
          start: stmt.start,
          end: stmt.start,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`,
        });
        instrumentLoopBody(stmt.body as AstNode, funcName, loopVars);
        continue;
      }

      if (stmt.type === 'ForOfStatement' || stmt.type === 'ForInStatement') {
        const loopVars = new Set(currentVars);
        if (stmt.left && (stmt.left as AstNode).type === 'VariableDeclaration') {
          collectDeclaredNamesInStatement(stmt.left as AstNode, loopVars);
        }
        edits.push({
          start: stmt.start,
          end: stmt.start,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`,
        });
        instrumentLoopBody(stmt.body as AstNode, funcName, loopVars);
        continue;
      }

      if (stmt.type === 'WhileStatement' || stmt.type === 'DoWhileStatement') {
        edits.push({
          start: stmt.start,
          end: stmt.start,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`,
        });
        instrumentLoopBody(stmt.body as AstNode, funcName, currentVars);
        continue;
      }

      if (stmt.type === 'ReturnStatement') {
        if (stmt.argument) {
          const arg = stmt.argument as AstNode;
          edits.push({
            start: arg.start,
            end: arg.start,
            text: `__tl_ret(${line}, ${JSON.stringify(funcName)}, (`,
          });
          edits.push({
            start: arg.end,
            end: arg.end,
            text: `), ${makeSnapshotExpr(currentVars)})`,
          });
        } else {
          edits.push({
            start: stmt.start,
            end: stmt.start,
            text: `__tl_ret(${line}, ${JSON.stringify(funcName)}, undefined, ${makeSnapshotExpr(currentVars)});`,
          });
        }
        continue;
      }

      if (stmt.type === 'VariableDeclaration') {
        // Instrument any function expressions inside initializers
        for (const decl of (stmt.declarations as AstNode[]) || []) {
          const init = decl.init as AstNode | null;
          if (init && (init.type === 'FunctionExpression' || init.type === 'ArrowFunctionExpression')) {
            const idNode = decl.id as AstNode | null;
            const inferredName = idNode?.type === 'Identifier' ? String(idNode.name) : 'anonymous';
            instrumentFunction(init, inferredName);
          }
        }
        // Register new names AFTER the declaration so we don't hit TDZ before initialization
        collectDeclaredNamesInStatement(stmt, currentVars);
        edits.push({
          start: stmt.end,
          end: stmt.end,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`,
        });
        continue;
      }

      if (
        stmt.type === 'ExpressionStatement' ||
        stmt.type === 'BreakStatement' ||
        stmt.type === 'ContinueStatement' ||
        stmt.type === 'ThrowStatement'
      ) {
        if (isFuncBody || stmt.type === 'ExpressionStatement') {
          if (stmt.type === 'ExpressionStatement') {
            edits.push({
              start: stmt.end,
              end: stmt.end,
              text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`,
            });
          } else {
            edits.push({
              start: stmt.start,
              end: stmt.start,
              text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`,
            });
          }
        }
      }
    }
  }

  function instrumentSubStatement(node: AstNode, funcName: string, scopeVars: Set<string>): void {
    if (!node) return;
    if (node.type === 'BlockStatement') {
      wrapBodyStatements(node.body as AstNode[], funcName, scopeVars);
    } else if (node.type === 'IfStatement') {
      wrapBodyStatements([node], funcName, scopeVars);
    } else {
      const line = node.loc?.start.line ?? 1;
      edits.push({ start: node.start, end: node.start, text: '{' });
      edits.push({
        start: node.end,
        end: node.end,
        text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(scopeVars)});}`,
      });
    }
  }

  function instrumentLoopBody(node: AstNode, funcName: string, loopVars: Set<string>): void {
    if (!node) return;
    const line = node.loc?.start.line ?? 1;
    if (node.type === 'BlockStatement') {
      edits.push({
        start: node.start + 1,
        end: node.start + 1,
        text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(loopVars)});`,
      });
      wrapBodyStatements(node.body as AstNode[], funcName, loopVars);
    } else {
      edits.push({
        start: node.start,
        end: node.start,
        text: `{__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(loopVars)});`,
      });
      edits.push({ start: node.end, end: node.end, text: '}' });
    }
  }

  function instrumentFunction(node: AstNode, fallbackName = 'anonymous'): void {
    const idNode = node.id as AstNode | null | undefined;
    const fnName = idNode && idNode.type === 'Identifier' ? String(idNode.name) : fallbackName;
    const body = node.body as AstNode;
    if (!body || body.type !== 'BlockStatement') return;

    const paramVars = new Set<string>();
    const params = (node.params as AstNode[]) || [];
    for (const p of params) {
      collectPatternNames(p, paramVars);
    }

    const line = node.loc?.start.line ?? 1;
    edits.push({
      start: body.start + 1,
      end: body.start + 1,
      text: `__tl_enter(${line}, ${JSON.stringify(fnName)}, ${makeSnapshotExpr(paramVars)}); try {`,
    });
    wrapBodyStatements(body.body as AstNode[], fnName, paramVars, true);
    edits.push({
      start: body.end - 1,
      end: body.end - 1,
      text: `} finally { __tl_exit(${JSON.stringify(fnName)}); }`,
    });
  }

  wrapBodyStatements(ast.body as AstNode[], 'global', new Set<string>(), false);

  // Apply edits in descending start order; for identical positions preserve insertion order
  const sorted = edits
    .map((e, idx) => ({ ...e, idx }))
    .sort((a, b) => {
      if (b.start !== a.start) return b.start - a.start;
      if (b.end !== a.end) return b.end - a.end;
      return b.idx - a.idx;
    });

  let output = source;
  for (const edit of sorted) {
    output = output.slice(0, edit.start) + edit.text + output.slice(edit.end);
  }

  return { code: output, instrumented: true };
}

export function buildJsRunnerFile(instrumentedCode: string, traceFilePath: string): string {
  return `'use strict';
const __tl_fs = require('fs');
const __tl_util = require('util');

const __tl_tracePath = ${JSON.stringify(traceFilePath)};
const __tl_MAX_STEPS = 250;
const __tl_MAX_ITEMS = 40;
const __tl_MAX_STR = 120;
const __tl_MAX_DEPTH = 4;

const __tl_steps = [];
let __tl_truncated = false;
const __tl_stack = [{ name: 'global', line: 1, locals: {} }];
let __tl_stdoutBuf = '';

const __tl_origLog = console.log.bind(console);
const __tl_origWarn = console.warn.bind(console);
const __tl_origError = console.error.bind(console);

function __tl_appendOut(args) {
  const line = args.map((a) => (typeof a === 'string' ? a : __tl_util.inspect(a, { depth: 2, colors: false }))).join(' ') + '\\n';
  if (__tl_stdoutBuf.length < 200000) {
    __tl_stdoutBuf += line;
  }
  return line;
}

console.log = (...args) => {
  __tl_appendOut(args);
  __tl_origLog(...args);
};

function __tl_ser(val, depth = 0, seen = new WeakSet()) {
  if (val === null) return { kind: 'null', type: 'null', preview: 'null', value: null };
  const t = typeof val;
  if (t === 'undefined') return { kind: 'undefined', type: 'undefined', preview: 'undefined' };
  if (t === 'boolean') return { kind: 'boolean', type: 'boolean', preview: val ? 'true' : 'false', value: val };
  if (t === 'number') {
    if (Number.isNaN(val)) return { kind: 'number', type: 'number', preview: 'NaN', value: null };
    if (!Number.isFinite(val)) return { kind: 'number', type: 'number', preview: String(val), value: null };
    const rounded = Number.isInteger(val) ? val : Number(val.toFixed(6));
    return { kind: 'number', type: 'number', preview: String(rounded), value: rounded };
  }
  if (t === 'string') {
    const s = val.length <= __tl_MAX_STR ? val : val.slice(0, __tl_MAX_STR) + '...';
    return { kind: 'string', type: 'string', preview: JSON.stringify(s), value: s, length: val.length, truncated: val.length > __tl_MAX_STR };
  }
  if (t === 'function') {
    return { kind: 'function', type: 'function', preview: '<fn ' + (val.name || 'anonymous') + '>' };
  }
  if (t !== 'object') {
    return { kind: 'other', type: t, preview: String(val) };
  }
  if (seen.has(val)) return { kind: 'other', type: 'ref', preview: '...' };
  if (depth >= __tl_MAX_DEPTH) return { kind: 'other', type: Array.isArray(val) ? 'Array' : 'Object', preview: '...' };
  seen.add(val);

  if (Array.isArray(val)) {
    const items = val.slice(0, __tl_MAX_ITEMS).map((x) => __tl_ser(x, depth + 1, seen));
    const inner = val.length <= 12
      ? items.map((i) => i.preview).join(', ')
      : items.slice(0, 10).map((i) => i.preview).join(', ') + ', ... (' + val.length + ')';
    return { kind: 'array', type: 'Array', preview: '[' + inner + ']', items, length: val.length, truncated: val.length > __tl_MAX_ITEMS };
  }
  if (val instanceof Set) {
    const arr = Array.from(val);
    const items = arr.slice(0, __tl_MAX_ITEMS).map((x) => __tl_ser(x, depth + 1, seen));
    return { kind: 'set', type: 'Set', preview: 'Set(' + arr.length + ')', items, length: arr.length, truncated: arr.length > __tl_MAX_ITEMS };
  }
  const keys = Object.keys(val);
  const entries = keys.slice(0, __tl_MAX_ITEMS).map((k) => ({ key: k, value: __tl_ser(val[k], depth + 1, seen) }));
  const inner = entries.slice(0, 6).map((e) => e.key + ': ' + e.value.preview).join(', ');
  return { kind: 'object', type: 'Object', preview: '{' + inner + (keys.length > 6 ? ', ...' : '') + '}', entries, length: keys.length, truncated: keys.length > __tl_MAX_ITEMS };
}

function __tl_safeEval(getter) {
  try {
    const raw = getter();
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      out[k] = __tl_ser(v);
    }
    return out;
  } catch {
    return {};
  }
}

function __tl_pushStep(line, funcName, event, locals, extra) {
  if (__tl_steps.length >= __tl_MAX_STEPS) {
    __tl_truncated = true;
    return;
  }
  const top = __tl_stack[__tl_stack.length - 1];
  if (top) {
    top.line = line;
    top.locals = locals;
  }
  const snapshotStack = __tl_stack.map((f) => ({ name: f.name, line: f.line, locals: f.locals }));
  const step = {
    index: __tl_steps.length,
    line,
    event,
    func: funcName,
    stdout: __tl_stdoutBuf.length > 8000 ? __tl_stdoutBuf.slice(-8000) : __tl_stdoutBuf,
    stack: snapshotStack,
    ...(extra || {}),
  };
  __tl_steps.push(step);
}

function __tl_step(line, funcName, event, getter) {
  const locals = __tl_safeEval(getter);
  __tl_pushStep(line, funcName, event, locals);
}

function __tl_enter(line, funcName, getter) {
  const locals = __tl_safeEval(getter);
  __tl_stack.push({ name: funcName, line, locals });
  __tl_pushStep(line, funcName, 'call', locals);
}

function __tl_ret(line, funcName, value, getter) {
  const locals = __tl_safeEval(getter);
  __tl_pushStep(line, funcName, 'return', locals, { returnValue: __tl_ser(value) });
  return value;
}

function __tl_exit(funcName) {
  if (__tl_stack.length > 1 && __tl_stack[__tl_stack.length - 1].name === funcName) {
    __tl_stack.pop();
  }
}

function __tl_saveTrace() {
  try {
    __tl_fs.writeFileSync(__tl_tracePath, JSON.stringify({ steps: __tl_steps, truncated: __tl_truncated }), 'utf8');
  } catch {}
}

let __tl_exitCode = 0;
try {
${instrumentedCode}
} catch (err) {
  __tl_exitCode = 1;
  const lineMatch = err && err.stack ? String(err.stack).match(/:(\\d+):\\d+/) : null;
  const errLine = lineMatch ? Number(lineMatch[1]) : 1;
  __tl_pushStep(errLine, __tl_stack[__tl_stack.length - 1]?.name || 'global', 'exception', __tl_stack[__tl_stack.length - 1]?.locals || {}, {
    exception: err ? (err.name + ': ' + err.message) : 'Runtime Error',
  });
  __tl_origError(err && err.stack ? err.stack : String(err));
} finally {
  __tl_saveTrace();
}
process.exitCode = __tl_exitCode;
`;
}
