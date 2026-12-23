export const CPP_TRACE_HEADER = `#pragma once
#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>
#include <array>
#include <map>
#include <set>
#include <utility>
#include <cmath>
#include <algorithm>
#include <type_traits>

namespace __tracelab {

static const int MAX_STEPS = 250;
static const int MAX_ITEMS = 40;
static const int MAX_STR = 120;

inline std::string json_escape(const std::string& s) {
    std::string out;
    out.reserve(s.size() + 8);
    for (char c : s) {
        switch (c) {
            case '"': out += "\\\\\\""; break;
            case '\\\\': out += "\\\\\\\\"; break;
            case '\\n': out += "\\\\n"; break;
            case '\\r': out += "\\\\r"; break;
            case '\\t': out += "\\\\t"; break;
            default:
                if (static_cast<unsigned char>(c) < 0x20) out += ' ';
                else out += c;
        }
    }
    return out;
}

inline std::string ser_val(int v) {
    return "{\\"kind\\":\\"number\\",\\"type\\":\\"int\\",\\"preview\\":\\"" + std::to_string(v) + "\\",\\"value\\":" + std::to_string(v) + "}";
}
inline std::string ser_val(long v) {
    return "{\\"kind\\":\\"number\\",\\"type\\":\\"long\\",\\"preview\\":\\"" + std::to_string(v) + "\\",\\"value\\":" + std::to_string(v) + "}";
}
inline std::string ser_val(long long v) {
    return "{\\"kind\\":\\"number\\",\\"type\\":\\"long long\\",\\"preview\\":\\"" + std::to_string(v) + "\\",\\"value\\":" + std::to_string(v) + "}";
}
inline std::string ser_val(unsigned int v) {
    return "{\\"kind\\":\\"number\\",\\"type\\":\\"uint\\",\\"preview\\":\\"" + std::to_string(v) + "\\",\\"value\\":" + std::to_string(v) + "}";
}
inline std::string ser_val(unsigned long v) {
    return "{\\"kind\\":\\"number\\",\\"type\\":\\"size_t\\",\\"preview\\":\\"" + std::to_string(v) + "\\",\\"value\\":" + std::to_string(v) + "}";
}
inline std::string ser_val(unsigned long long v) {
    return "{\\"kind\\":\\"number\\",\\"type\\":\\"ull\\",\\"preview\\":\\"" + std::to_string(v) + "\\",\\"value\\":" + std::to_string(v) + "}";
}
inline std::string ser_val(double v) {
    if (!std::isfinite(v)) return "{\\"kind\\":\\"number\\",\\"type\\":\\"double\\",\\"preview\\":\\"NaN\\",\\"value\\":null}";
    std::ostringstream oss;
    oss << v;
    std::string s = oss.str();
    return "{\\"kind\\":\\"number\\",\\"type\\":\\"double\\",\\"preview\\":\\"" + s + "\\",\\"value\\":" + s + "}";
}
inline std::string ser_val(float v) { return ser_val(static_cast<double>(v)); }
inline std::string ser_val(bool v) {
    return std::string("{\\"kind\\":\\"boolean\\",\\"type\\":\\"bool\\",\\"preview\\":\\"") + (v ? "true" : "false") + "\\",\\"value\\":" + (v ? "true" : "false") + "}";
}
inline std::string ser_val(char v) {
    std::string s(1, v);
    return "{\\"kind\\":\\"string\\",\\"type\\":\\"char\\",\\"preview\\":\\"'" + json_escape(s) + "'\\",\\"value\\":\\"" + json_escape(s) + "\\"}";
}
inline std::string ser_val(const std::string& v) {
    bool trunc = v.size() > static_cast<size_t>(MAX_STR);
    std::string s = trunc ? v.substr(0, MAX_STR) + "..." : v;
    return "{\\"kind\\":\\"string\\",\\"type\\":\\"string\\",\\"preview\\":\\"\\\\\\"" + json_escape(s) + "\\\\\\"\\",\\"value\\":\\"" + json_escape(s) + "\\",\\"length\\":" + std::to_string(v.size()) + "}";
}
inline std::string ser_val(const char* v) {
    return ser_val(std::string(v ? v : ""));
}

template <typename T>
inline std::string ser_val(const std::vector<T>& v) {
    std::ostringstream items;
    std::ostringstream prev;
    size_t limit = std::min(v.size(), static_cast<size_t>(MAX_ITEMS));
    for (size_t i = 0; i < limit; ++i) {
        if (i > 0) {
            items << ",";
            if (i < 12) prev << ", ";
        }
        std::string itemJson = ser_val(v[i]);
        items << itemJson;
        if (i < 12) {
            size_t pk = itemJson.find("\\"preview\\":\\"");
            if (pk != std::string::npos) {
                size_t start = pk + 11;
                size_t end = itemJson.find("\\",\\"", start);
                if (end == std::string::npos) end = itemJson.find("\\"}", start);
                if (end != std::string::npos) {
                    prev << itemJson.substr(start, end - start);
                }
            }
        }
    }
    if (v.size() > 12) prev << ", ... (" << v.size() << ")";
    return "{\\"kind\\":\\"array\\",\\"type\\":\\"vector\\",\\"preview\\":\\"[" + json_escape(prev.str()) + "]\\",\\"items\\":[" + items.str() + "],\\"length\\":" + std::to_string(v.size()) + "}";
}

template <typename T>
inline std::string ser_val(const std::set<T>& s) {
    std::vector<T> tmp(s.begin(), s.end());
    std::string arr = ser_val(tmp);
    return arr;
}

template <typename K, typename V>
inline std::string ser_val(const std::map<K, V>& m) {
    std::ostringstream entries;
    size_t idx = 0;
    for (const auto& kv : m) {
        if (idx >= static_cast<size_t>(MAX_ITEMS)) break;
        if (idx > 0) entries << ",";
        std::ostringstream ks;
        ks << kv.first;
        entries << "{\\"key\\":\\"" << json_escape(ks.str()) << "\\",\\"value\\":" << ser_val(kv.second) << "}";
        idx++;
    }
    return "{\\"kind\\":\\"object\\",\\"type\\":\\"map\\",\\"preview\\":\\"map(" + std::to_string(m.size()) + ")\\",\\"entries\\":[" + entries.str() + "],\\"length\\":" + std::to_string(m.size()) + "}";
}

inline std::string ser_val(const std::pair<int, int>& p) {
    std::string pr = "(" + std::to_string(p.first) + ", " + std::to_string(p.second) + ")";
    return "{\\"kind\\":\\"array\\",\\"type\\":\\"pair\\",\\"preview\\":\\"" + pr + "\\",\\"items\\":[" + ser_val(p.first) + "," + ser_val(p.second) + "],\\"length\\":2}";
}

class TeeBuf : public std::streambuf {
    std::streambuf* orig_;
    std::string& cap_;
protected:
    int overflow(int c) override {
        if (c == EOF) return !EOF;
        if (cap_.size() < 200000) cap_.push_back(static_cast<char>(c));
        return orig_->sputc(c);
    }
    std::streamsize xsputn(const char* s, std::streamsize n) override {
        if (cap_.size() < 200000) {
            size_t avail = 200000 - cap_.size();
            cap_.append(s, std::min(static_cast<size_t>(n), avail));
        }
        return orig_->sputn(s, n);
    }
    int sync() override { return orig_->pubsync(); }
public:
    TeeBuf(std::streambuf* orig, std::string& cap) : orig_(orig), cap_(cap) {}
};

struct Frame {
    std::string name;
    int line;
    std::string localsJson;
};

struct Tracer {
    std::string outPath;
    std::string stdoutBuf;
    std::streambuf* origBuf = nullptr;
    TeeBuf* teeBuf = nullptr;
    std::vector<Frame> stack;
    std::vector<std::string> stepsJson;
    bool truncated = false;
    bool installed = false;

    Tracer() {
        const char* envPath = std::getenv("TRACELAB_TRACE_PATH");
        outPath = envPath ? envPath : "trace.json";
        origBuf = std::cout.rdbuf();
        teeBuf = new TeeBuf(origBuf, stdoutBuf);
        std::cout.rdbuf(teeBuf);
        installed = true;
    }

    ~Tracer() {
        if (installed) {
            std::cout.flush();
            std::cout.rdbuf(origBuf);
            delete teeBuf;
            installed = false;
        }
        std::ofstream ofs(outPath);
        if (ofs.is_open()) {
            ofs << "{\\"steps\\":[";
            for (size_t i = 0; i < stepsJson.size(); ++i) {
                if (i > 0) ofs << ",";
                ofs << stepsJson[i];
            }
            ofs << "],\\"truncated\\":" << (truncated ? "true" : "false") << "}";
            ofs.close();
        }
    }

    void record(int line, const char* funcName, const char* eventName, const std::string& localsJson) {
        if (static_cast<int>(stepsJson.size()) >= MAX_STEPS) {
            truncated = true;
            return;
        }
        if (stack.empty()) {
            stack.push_back({funcName, line, localsJson});
        } else {
            stack.back().line = line;
            stack.back().localsJson = localsJson;
        }
        std::string outSnap = stdoutBuf.size() > 8000 ? stdoutBuf.substr(stdoutBuf.size() - 8000) : stdoutBuf;
        std::ostringstream oss;
        oss << "{\\"index\\":" << stepsJson.size()
            << ",\\"line\\":" << line
            << ",\\"event\\":\\"" << eventName << "\\""
            << ",\\"func\\":\\"" << json_escape(funcName) << "\\""
            << ",\\"stdout\\":\\"" << json_escape(outSnap) << "\\""
            << ",\\"stack\\":[";
        for (size_t i = 0; i < stack.size(); ++i) {
            if (i > 0) oss << ",";
            oss << "{\\"name\\":\\"" << json_escape(stack[i].name)
                << "\\",\\"line\\":" << stack[i].line
                << ",\\"locals\\":{" << stack[i].localsJson << "}}";
        }
        oss << "]}";
        stepsJson.push_back(oss.str());
    }
};

inline Tracer& get_tracer() {
    static Tracer t;
    return t;
}

struct FrameGuard {
    std::string fn;
    FrameGuard(const char* name, int line) : fn(name) {
        auto& tr = get_tracer();
        tr.stack.push_back({name, line, ""});
    }
    ~FrameGuard() {
        auto& tr = get_tracer();
        if (!tr.stack.empty()) tr.stack.pop_back();
    }
};

template <typename... Args>
inline std::string make_locals(Args&&... args) {
    return "";
}

inline std::string pair_kv(const char* key, const std::string& valJson) {
    return std::string("\\"") + key + "\\":" + valJson;
}

inline std::string join_kv(const std::vector<std::string>& items) {
    std::string out;
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) out += ",";
        out += items[i];
    }
    return out;
}

} // namespace __tracelab
`;

interface ScopeEntry {
  depth: number;
  vars: Set<string>;
}

const CPP_KEYWORDS = new Set([
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'return', 'break', 'continue',
  'int', 'long', 'double', 'float', 'bool', 'char', 'void', 'auto', 'const', 'static',
  'unsigned', 'signed', 'short', 'string', 'vector', 'map', 'set', 'pair', 'true', 'false',
  'nullptr', 'sizeof', 'namespace', 'using', 'struct', 'class', 'public', 'private', 'std',
  'cout', 'cin', 'endl', 'swap', 'sort', 'min', 'max', 'push_back', 'size', 'main',
]);

function stripLineCommentsAndStrings(line: string): string {
  let out = '';
  let inStr = false;
  let inChar = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];
    if (inStr) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (inChar) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === "'") inChar = false;
      continue;
    }
    if (ch === '/' && next === '/') break;
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === "'") {
      inChar = true;
      continue;
    }
    out += ch;
  }
  return out;
}

function buildProbe(lineNo: number, funcName: string, vars: Set<string>, event = 'line'): string {
  const list = [...vars];
  if (list.length === 0) {
    return `__tracelab::get_tracer().record(${lineNo}, ${JSON.stringify(funcName)}, ${JSON.stringify(event)}, "");`;
  }
  const items = list.map((v) => `__tracelab::pair_kv(${JSON.stringify(v)}, __tracelab::ser_val(${v}))`);
  return `__tracelab::get_tracer().record(${lineNo}, ${JSON.stringify(funcName)}, ${JSON.stringify(event)}, __tracelab::join_kv({${items.join(',')}}));`;
}

function isSupportedVarType(typeStr: string): boolean {
  const cleaned = typeStr
    .replace(/\bconst\b|\bstatic\b|\bunsigned\b|\bsigned\b|\bvolatile\b/g, '')
    .trim();
  if (/^(int|long(\s+long)?|short|double|float|bool|char|size_t|std::string|string)$/.test(cleaned)) {
    return true;
  }
  if (/^(std::)?vector\s*<\s*(int|long|double|float|bool|char|std::string|string)\s*>$/.test(cleaned)) {
    return true;
  }
  if (/^(std::)?(set|map)\s*</.test(cleaned)) {
    return true;
  }
  return false;
}

function extractDeclaredVar(cleanLine: string): string | null {
  const trimmed = cleanLine.trim();
  if (trimmed.startsWith('for') || trimmed.startsWith('if') || trimmed.startsWith('while') || trimmed.startsWith('return')) {
    return null;
  }
  const match = trimmed.match(
    /^((?:const\s+|unsigned\s+|signed\s+|static\s+)*(?:std::)?(?:vector\s*<[^>]+>|map\s*<[^>]+>|set\s*<[^>]+>|long\s+long|int|long|short|double|float|bool|char|size_t|string))\s+([A-Za-z_][A-Za-z0-9_]*)\s*(=|\{[^;]*\}|;)/,
  );
  if (!match) return null;
  const [, typeStr, name] = match;
  if (!isSupportedVarType(typeStr)) return null;
  if (CPP_KEYWORDS.has(name) || name.startsWith('__tl_')) return null;
  return name;
}

export function instrumentCpp(source: string): { code: string; instrumented: boolean } {
  const lines = source.split('\n');
  const out: string[] = ['#include "tracelab_trace.hpp"'];

  let braceDepth = 0;
  let funcName: string | null = null;
  let funcDepth = -1;
  const scopes: ScopeEntry[] = [];

  const getAllVars = (): Set<string> => {
    const s = new Set<string>();
    for (const sc of scopes) {
      for (const v of sc.vars) s.add(v);
    }
    return s;
  };

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const raw = lines[i];
    const clean = stripLineCommentsAndStrings(raw);
    const trimmed = clean.trim();

    // Detect function start at top level (e.g. int main() {)
    if (braceDepth === 0 && !funcName) {
      const fnMatch = trimmed.match(
        /^(?:int|void|double|float|long|bool|auto|std::string|string)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*\{/,
      );
      if (fnMatch) {
        funcName = fnMatch[1];
        const paramsStr = fnMatch[2].trim();
        braceDepth += (clean.match(/\{/g) || []).length - (clean.match(/\}/g) || []).length;
        funcDepth = braceDepth;
        const paramVars = new Set<string>();
        if (paramsStr) {
          for (const part of paramsStr.split(',')) {
            const p = part.trim().replace(/&/g, ' ').trim();
            const pm = p.match(/^(.+?)\s+([A-Za-z_][A-Za-z0-9_]*)$/);
            if (pm && isSupportedVarType(pm[1]) && !CPP_KEYWORDS.has(pm[2])) {
              paramVars.add(pm[2]);
            }
          }
        }
        scopes.push({ depth: braceDepth, vars: paramVars });
        out.push(raw);
        out.push(`__tracelab::FrameGuard __tl_fg_${lineNo}(${JSON.stringify(funcName)}, ${lineNo});`);
        if (funcName === 'main') {
          out.push(buildProbe(lineNo, funcName, getAllVars(), 'call'));
        }
        continue;
      }
    }

    // Track closing braces before emitting probe inside a shrinking scope
    const openCount = (clean.match(/\{/g) || []).length;
    const closeCount = (clean.match(/\}/g) || []).length;

    if (funcName && trimmed.startsWith('return') && trimmed.endsWith(';')) {
      out.push(buildProbe(lineNo, funcName, getAllVars(), 'return'));
      out.push(raw);
      continue;
    }

    // Check if inside function
    if (funcName && braceDepth >= funcDepth) {
      // Handle `for (int i = 0; ...)` opening a block
      const forMatch = trimmed.match(/^for\s*\(\s*(?:int|long|size_t)\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/);
      const rangeForMatch = trimmed.match(/^for\s*\(\s*(?:const\s+)?(?:int|long|double|float|char|auto)\s*&?\s*([A-Za-z_][A-Za-z0-9_]*)\s*:/);

      if (forMatch && openCount > 0) {
        out.push(raw);
        braceDepth += openCount - closeCount;
        const loopVars = new Set<string>();
        if (!CPP_KEYWORDS.has(forMatch[1])) loopVars.add(forMatch[1]);
        scopes.push({ depth: braceDepth, vars: loopVars });
        out.push(buildProbe(lineNo, funcName, getAllVars()));
        continue;
      }

      if (rangeForMatch && openCount > 0) {
        out.push(raw);
        braceDepth += openCount - closeCount;
        scopes.push({ depth: braceDepth, vars: new Set() });
        continue;
      }

      // Variable declaration statement ending with semicolon (including balanced brace initializers)
      const declared = extractDeclaredVar(clean);
      if (declared && trimmed.endsWith(';') && openCount === closeCount) {
        out.push(raw);
        const top = scopes[scopes.length - 1];
        if (top) top.vars.add(declared);
        out.push(buildProbe(lineNo, funcName, getAllVars()));
        continue;
      }

      // General assignment / swap / push_back / cout statement
      if (
        openCount === closeCount &&
        trimmed.endsWith(';') &&
        trimmed.length > 1 &&
        !trimmed.startsWith('using ') &&
        !trimmed.startsWith('#') &&
        !trimmed.startsWith('cout <<')
      ) {
        // Avoid tracing inside simple `if (...) stmt;` without braces where adding a line could alter semantics
        out.push(raw);
        if (
          /(?:=|swap\s*\(|push_back\s*\(|pop_back\s*\(|sort\s*\(|\+\+|--|break\s*;|continue\s*;)/.test(trimmed) &&
          !trimmed.startsWith('for') &&
          !trimmed.startsWith('while') &&
          !trimmed.startsWith('if')
        ) {
          out.push(buildProbe(lineNo, funcName, getAllVars()));
        }
        continue;
      }

      if (openCount === closeCount && trimmed.startsWith('cout') && trimmed.endsWith(';')) {
        out.push(raw);
        out.push(buildProbe(lineNo, funcName, getAllVars()));
        continue;
      }
    }

    // Track brace changes
    out.push(raw);
    if (openCount > closeCount) {
      braceDepth += openCount - closeCount;
      if (funcName) {
        scopes.push({ depth: braceDepth, vars: new Set() });
      }
    } else if (closeCount > openCount) {
      const nextDepth = braceDepth + openCount - closeCount;
      while (scopes.length > 0 && scopes[scopes.length - 1].depth > nextDepth) {
        scopes.pop();
      }
      braceDepth = nextDepth;
      if (funcName && braceDepth < funcDepth) {
        funcName = null;
        funcDepth = -1;
      }
    }
  }

  return { code: out.join('\n'), instrumented: true };
}
