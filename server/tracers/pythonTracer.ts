export const PYTHON_RUNNER_SCRIPT = `
import sys
import io
import json
import os
import traceback
import types

MAX_STEPS = 250
MAX_ITEMS = 40
MAX_STR = 120
MAX_DEPTH = 4
MAX_STDOUT_SNAP = 8000

target_path = os.path.abspath(sys.argv[1])
trace_path = os.path.abspath(sys.argv[2])

steps = []
truncated = False
stdout_chunks = []
stdout_len = 0

class _CaptureStream(io.TextIOBase):
    def __init__(self, real_stream):
        self._real = real_stream

    def write(self, s):
        global stdout_len
        if not s:
            return 0
        text = str(s)
        if stdout_len < 200000:
            stdout_chunks.append(text)
            stdout_len += len(text)
        self._real.write(text)
        self._real.flush()
        return len(text)

    def flush(self):
        self._real.flush()

def _current_stdout():
    joined = "".join(stdout_chunks)
    if len(joined) > MAX_STDOUT_SNAP:
        return joined[-MAX_STDOUT_SNAP:]
    return joined

def _serialize(val, depth=0, seen=None):
    if seen is None:
        seen = set()
    if val is None:
        return {"kind": "null", "type": "None", "preview": "None", "value": None}
    if isinstance(val, bool):
        return {"kind": "boolean", "type": "bool", "preview": "True" if val else "False", "value": val}
    if isinstance(val, int):
        return {"kind": "number", "type": "int", "preview": str(val), "value": val if abs(val) < 9007199254740991 else str(val)}
    if isinstance(val, float):
        if val != val:
            return {"kind": "number", "type": "float", "preview": "NaN", "value": None}
        if val == float("inf") or val == float("-inf"):
            return {"kind": "number", "type": "float", "preview": str(val), "value": None}
        rounded = round(val, 6)
        return {"kind": "number", "type": "float", "preview": str(rounded), "value": rounded}
    if isinstance(val, str):
        s = val if len(val) <= MAX_STR else val[:MAX_STR] + "..."
        return {"kind": "string", "type": "str", "preview": repr(s), "value": s, "length": len(val), "truncated": len(val) > MAX_STR}
    if isinstance(val, (types.FunctionType, types.BuiltinFunctionType, types.MethodType)):
        name = getattr(val, "__name__", "fn")
        return {"kind": "function", "type": "function", "preview": f"<fn {name}>"}
    if isinstance(val, types.ModuleType):
        return {"kind": "other", "type": "module", "preview": f"<module {val.__name__}>"}

    obj_id = id(val)
    if obj_id in seen:
        return {"kind": "other", "type": type(val).__name__, "preview": "..."}
    if depth >= MAX_DEPTH:
        try:
            prev = repr(val)
            if len(prev) > MAX_STR:
                prev = prev[:MAX_STR] + "..."
        except Exception:
            prev = f"<{type(val).__name__}>"
        return {"kind": "other", "type": type(val).__name__, "preview": prev}

    seen = seen | {obj_id}

    if isinstance(val, (list, tuple)):
        tname = "list" if isinstance(val, list) else "tuple"
        items = [_serialize(x, depth + 1, seen) for x in val[:MAX_ITEMS]]
        is_trunc = len(val) > MAX_ITEMS
        if len(val) <= 12:
            inner = ", ".join(item["preview"] for item in items)
        else:
            inner = ", ".join(item["preview"] for item in items[:10]) + f", ... ({len(val)} items)"
        preview = f"[{inner}]" if tname == "list" else f"({inner})"
        return {
            "kind": "array",
            "type": tname,
            "preview": preview,
            "items": items,
            "length": len(val),
            "truncated": is_trunc,
        }

    if isinstance(val, set):
        lst = list(val)
        items = [_serialize(x, depth + 1, seen) for x in lst[:MAX_ITEMS]]
        inner = ", ".join(item["preview"] for item in items[:10])
        return {
            "kind": "set",
            "type": "set",
            "preview": "{" + inner + ("..." if len(lst) > 10 else "") + "}",
            "items": items,
            "length": len(lst),
            "truncated": len(lst) > MAX_ITEMS,
        }

    if isinstance(val, dict):
        entries = []
        raw_items = list(val.items())
        for k, v in raw_items[:MAX_ITEMS]:
            entries.append({"key": str(k), "value": _serialize(v, depth + 1, seen)})
        inner = ", ".join(f"{e['key']}: {e['value']['preview']}" for e in entries[:6])
        return {
            "kind": "object",
            "type": "dict",
            "preview": "{" + inner + (", ..." if len(raw_items) > 6 else "") + "}",
            "entries": entries,
            "length": len(raw_items),
            "truncated": len(raw_items) > MAX_ITEMS,
        }

    try:
        prev = repr(val)
        if len(prev) > MAX_STR:
            prev = prev[:MAX_STR] + "..."
    except Exception:
        prev = f"<{type(val).__name__}>"
    return {"kind": "other", "type": type(val).__name__, "preview": prev}

def _capture_stack(frame):
    frames = []
    cur = frame
    while cur is not None and len(frames) < 12:
        if os.path.abspath(cur.f_code.co_filename) == target_path:
            locals_dict = {}
            for k, v in cur.f_locals.items():
                if k.startswith("__") and k.endswith("__"):
                    continue
                if isinstance(v, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType)):
                    continue
                try:
                    locals_dict[str(k)] = _serialize(v)
                except Exception:
                    locals_dict[str(k)] = {"kind": "other", "type": "unknown", "preview": "<unreadable>"}
            name = cur.f_code.co_name
            if name == "<module>":
                name = "global"
            frames.append({
                "name": name,
                "line": cur.f_lineno,
                "locals": locals_dict,
            })
        cur = cur.f_back
    frames.reverse()
    return frames

def _tracer(frame, event, arg):
    global truncated
    if os.path.abspath(frame.f_code.co_filename) != target_path:
        return None
    if event not in ("line", "call", "return", "exception"):
        return _tracer
    if len(steps) >= MAX_STEPS:
        truncated = True
        return None

    name = frame.f_code.co_name
    if name == "<module>":
        name = "global"

    if event == "call" and name == "global" and frame.f_lineno == 0:
        return _tracer

    step = {
        "index": len(steps),
        "line": frame.f_lineno,
        "event": event,
        "func": name,
        "stdout": _current_stdout(),
        "stack": _capture_stack(frame),
    }

    if event == "return" and name != "global":
        step["returnValue"] = _serialize(arg)
    elif event == "exception" and arg is not None:
        exc_type, exc_val, _ = arg
        step["exception"] = f"{exc_type.__name__}: {exc_val}"

    steps.append(step)
    return _tracer

def main():
    with open(target_path, "r", encoding="utf-8") as f:
        source = f.read()

    real_stdout = sys.stdout
    capture = _CaptureStream(real_stdout)
    sys.stdout = capture

    glb = {
        "__name__": "__main__",
        "__file__": target_path,
        "__builtins__": __builtins__,
    }

    exit_code = 0
    try:
        code_obj = compile(source, target_path, "exec")
        sys.settrace(_tracer)
        exec(code_obj, glb, glb)
    except SystemExit as e:
        exit_code = e.code if isinstance(e.code, int) else 0
    except Exception:
        sys.settrace(None)
        exit_code = 1
        sys.stderr.write(traceback.format_exc())
    finally:
        sys.settrace(None)
        sys.stdout = real_stdout
        try:
            with open(trace_path, "w", encoding="utf-8") as tf:
                json.dump({"steps": steps, "truncated": truncated}, tf)
        except Exception:
            pass
    sys.exit(exit_code)

if __name__ == "__main__":
    main()
`;
