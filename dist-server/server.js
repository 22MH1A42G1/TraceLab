// server.ts
import http from "node:http";
import path2 from "node:path";
import express from "express";
import { fileURLToPath } from "node:url";

// server/collab.ts
import crypto from "node:crypto";
import { WebSocket, WebSocketServer } from "ws";

// src/shared/examples.ts
var ALGORITHM_EXAMPLES = [
  // PYTHON EXAMPLES
  {
    id: "py-selection-sort",
    title: "Selection Sort",
    category: "Sorting",
    description: "Finds the minimum element in the unsorted region and swaps it into position.",
    language: "python",
    code: `def selection_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        min_idx = i
        for j in range(i + 1, n):
            if arr[j] < arr[min_idx]:
                min_idx = j
        if min_idx != i:
            arr[i], arr[min_idx] = arr[min_idx], arr[i]
            print(f"Pass {i + 1}: swapped index {i} and {min_idx} -> {arr}")
    return arr

numbers = [42, 18, 65, 29, 9, 51, 23]
print("Initial:", numbers)
sorted_nums = selection_sort(numbers)
print("Sorted:", sorted_nums)
`
  },
  {
    id: "py-binary-search",
    title: "Binary Search",
    category: "Searching",
    description: "Repeatedly halves a sorted list to locate a target value in logarithmic time.",
    language: "python",
    code: `def binary_search(arr, target):
    left = 0
    right = len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        guess = arr[mid]
        print(f"Checking index {mid} (value {guess})")
        if guess == target:
            return mid
        elif guess < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

arr = [4, 11, 19, 27, 35, 48, 56, 63, 79, 92]
target = 56
index = binary_search(arr, target)
print(f"Found {target} at index {index}")
`
  },
  {
    id: "py-bubble-sort",
    title: "Bubble Sort",
    category: "Sorting",
    description: "Compares adjacent elements and bubbles larger values toward the end each pass.",
    language: "python",
    code: `def bubble_sort(arr):
    n = len(arr)
    swaps = 0
    for i in range(n - 1):
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swaps += 1
        print(f"After pass {i + 1}: {arr}")
    return swaps

arr = [38, 12, 47, 7, 25, 19]
total_swaps = bubble_sort(arr)
print(f"Sorted in {total_swaps} swaps: {arr}")
`
  },
  {
    id: "py-fibonacci",
    title: "Fibonacci (Recursion)",
    category: "Recursion",
    description: "Illustrates recursive call stacks and return values with a sequence array.",
    language: "python",
    code: `def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

results = []
for i in range(7):
    val = fib(i)
    results.append(val)
    print(f"fib({i}) = {val}")

print("Sequence:", results)
`
  },
  // JAVASCRIPT EXAMPLES
  {
    id: "js-selection-sort",
    title: "Selection Sort",
    category: "Sorting",
    description: "Sorts an array in place by repeatedly selecting the smallest remaining item.",
    language: "javascript",
    code: `function selectionSort(arr) {
  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let min_idx = i;
    for (let j = i + 1; j < n; j++) {
      if (arr[j] < arr[min_idx]) {
        min_idx = j;
      }
    }
    if (min_idx !== i) {
      const temp = arr[i];
      arr[i] = arr[min_idx];
      arr[min_idx] = temp;
      console.log("Pass " + (i + 1) + ":", arr.join(", "));
    }
  }
  return arr;
}

const arr = [45, 16, 72, 28, 11, 54, 31];
console.log("Initial:", arr.join(", "));
const sorted = selectionSort(arr);
console.log("Sorted:", sorted.join(", "));
`
  },
  {
    id: "js-binary-search",
    title: "Binary Search",
    category: "Searching",
    description: "Narrow down the search window using left, right, and mid index pointers.",
    language: "javascript",
    code: `function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const current = arr[mid];
    console.log("Checking mid=" + mid + ", value=" + current);
    if (current === target) {
      return mid;
    } else if (current < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return -1;
}

const arr = [3, 9, 14, 22, 31, 44, 58, 67, 81, 95];
const target = 67;
const foundIndex = binarySearch(arr, target);
console.log("Found " + target + " at index " + foundIndex);
`
  },
  {
    id: "js-insertion-sort",
    title: "Insertion Sort",
    category: "Sorting",
    description: "Builds the sorted prefix one item at a time by shifting larger elements right.",
    language: "javascript",
    code: `function insertionSort(arr) {
  for (let i = 1; i < arr.length; i++) {
    const key = arr[i];
    let j = i - 1;
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      j = j - 1;
    }
    arr[j + 1] = key;
    console.log("Inserted " + key + ":", arr.join(", "));
  }
  return arr;
}

const arr = [29, 10, 44, 15, 37, 8];
console.log("Start:", arr.join(", "));
insertionSort(arr);
console.log("Final:", arr.join(", "));
`
  },
  {
    id: "js-fibonacci-dp",
    title: "Fibonacci (Dynamic Programming)",
    category: "Dynamic Programming",
    description: "Builds the Fibonacci table iteratively while inspecting array growth.",
    language: "javascript",
    code: `function buildFibonacci(count) {
  const dp = [0, 1];
  for (let i = 2; i < count; i++) {
    const next = dp[i - 1] + dp[i - 2];
    dp.push(next);
    console.log("dp[" + i + "] = " + next);
  }
  return dp;
}

const sequence = buildFibonacci(9);
console.log("Sequence:", sequence.join(", "));
`
  },
  // C++ EXAMPLES
  {
    id: "cpp-selection-sort",
    title: "Selection Sort",
    category: "Sorting",
    description: "Sorts a std::vector<int> by scanning for min_idx and swapping elements.",
    language: "cpp",
    code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> arr = {42, 18, 65, 29, 9, 51, 23};
    int n = arr.size();
    cout << "Initial array ready (" << n << " items)" << endl;

    for (int i = 0; i < n - 1; i++) {
        int min_idx = i;
        for (int j = i + 1; j < n; j++) {
            if (arr[j] < arr[min_idx]) {
                min_idx = j;
            }
        }
        if (min_idx != i) {
            swap(arr[i], arr[min_idx]);
            cout << "Swapped index " << i << " and " << min_idx << endl;
        }
    }

    cout << "Sorted:";
    for (int k = 0; k < n; k++) {
        cout << " " << arr[k];
    }
    cout << endl;
    return 0;
}
`
  },
  {
    id: "cpp-binary-search",
    title: "Binary Search",
    category: "Searching",
    description: "Halves a sorted vector using left, right, and mid index pointers.",
    language: "cpp",
    code: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> arr = {5, 12, 19, 24, 33, 47, 58, 69, 82, 94};
    int target = 58;
    int left = 0;
    int right = static_cast<int>(arr.size()) - 1;
    int found = -1;

    while (left <= right) {
        int mid = left + (right - left) / 2;
        int value = arr[mid];
        cout << "Checking mid=" << mid << " value=" << value << endl;
        if (value == target) {
            found = mid;
            break;
        } else if (value < target) {
            left = mid + 1;
        } else {
            right = mid - 1;
        }
    }

    cout << "Result index: " << found << endl;
    return 0;
}
`
  },
  {
    id: "cpp-bubble-sort",
    title: "Bubble Sort",
    category: "Sorting",
    description: "Counts swaps while bubbling larger numbers to the end of the vector.",
    language: "cpp",
    code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> arr = {34, 15, 49, 8, 27, 19};
    int n = arr.size();
    int swaps = 0;

    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                swap(arr[j], arr[j + 1]);
                swaps++;
            }
        }
        cout << "Completed pass " << (i + 1) << " (swaps=" << swaps << ")" << endl;
    }

    cout << "Sorted:";
    for (int x : arr) {
        cout << " " << x;
    }
    cout << endl;
    return 0;
}
`
  },
  {
    id: "cpp-fibonacci",
    title: "Fibonacci (Dynamic Programming)",
    category: "Dynamic Programming",
    description: "Generates the Fibonacci sequence iteratively inside a std::vector<int>.",
    language: "cpp",
    code: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int count = 9;
    vector<int> dp = {0, 1};

    for (int i = 2; i < count; i++) {
        int next = dp[i - 1] + dp[i - 2];
        dp.push_back(next);
        cout << "dp[" << i << "] = " << next << endl;
    }

    int sum = 0;
    for (int x : dp) {
        sum += x;
    }
    cout << "Sum of first " << count << " terms: " << sum << endl;
    return 0;
}
`
  }
];
function getDefaultCodeByLang() {
  return {
    python: ALGORITHM_EXAMPLES.find((e) => e.id === "py-selection-sort").code,
    javascript: ALGORITHM_EXAMPLES.find((e) => e.id === "js-selection-sort").code,
    cpp: ALGORITHM_EXAMPLES.find((e) => e.id === "cpp-selection-sort").code
  };
}

// src/utils/traceUtils.ts
function sanitizeRoomId(raw) {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  return cleaned.length >= 3 ? cleaned : "";
}
function parseErrorLine(stderr, language) {
  if (!stderr) return void 0;
  if (language === "python") {
    const matches = [...stderr.matchAll(/line (\d+)/g)];
    if (matches.length > 0) {
      return Number(matches[matches.length - 1][1]);
    }
  } else if (language === "javascript") {
    const match = stderr.match(/main\.js:(\d+)(?::\d+)?/);
    if (match) return Number(match[1]);
  } else if (language === "cpp") {
    const match = stderr.match(/main\.cpp:(\d+)(?::\d+)?:\s*error/);
    if (match) return Number(match[1]);
    const fallback = stderr.match(/main\.cpp:(\d+)/);
    if (fallback) return Number(fallback[1]);
  }
  return void 0;
}

// server/collab.ts
var MAX_ROOMS = 200;
var MAX_CODE_CHARS = 5e4;
var MAX_STDIN_CHARS = 1e4;
var COLLAB_COLORS = [
  "#2563EB",
  // Cobalt
  "#059669",
  // Emerald
  "#D97706",
  // Amber
  "#DB2777",
  // Rose
  "#7C3AED",
  // Violet
  "#0891B2",
  // Cyan
  "#EA580C",
  // Orange
  "#4F46E5"
  // Indigo
];
function isLanguage(value) {
  return value === "python" || value === "javascript" || value === "cpp";
}
function sanitizeDisplayName(raw) {
  if (typeof raw !== "string") return "Guest";
  const cleaned = raw.trim().replace(/\s+/g, " ").slice(0, 28);
  return cleaned || "Guest";
}
function sendJson(ws, msg) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}
var CollaborationHub = class {
  constructor(httpServer) {
    this.rooms = /* @__PURE__ */ new Map();
    this.wss = new WebSocketServer({
      server: httpServer,
      path: "/ws",
      maxPayload: 2 * 1024 * 1024
    });
    this.wss.on("connection", (ws) => {
      const session = {
        ws,
        clientId: crypto.randomUUID().slice(0, 8),
        roomId: null,
        name: "Guest",
        color: COLLAB_COLORS[Math.floor(Math.random() * COLLAB_COLORS.length)],
        language: "python",
        cursorLine: 1,
        cursorCol: 1,
        active: true
      };
      ws.on("message", (data) => {
        try {
          const text = typeof data === "string" ? data : data.toString("utf8");
          const msg = JSON.parse(text);
          this.handleMessage(session, msg);
        } catch {
          sendJson(ws, { type: "error", message: "Invalid message payload" });
        }
      });
      ws.on("close", () => {
        this.leaveRoom(session);
      });
      ws.on("error", () => {
        this.leaveRoom(session);
      });
    });
    setInterval(() => this.pruneRooms(), 6e4).unref();
  }
  getOrCreateRoom(roomId) {
    const existing = this.rooms.get(roomId);
    if (existing) {
      existing.updatedAt = Date.now();
      return existing;
    }
    if (this.rooms.size >= MAX_ROOMS) {
      this.evictOldestEmptyRoom();
    }
    const room = {
      roomId,
      language: "python",
      codeByLang: getDefaultCodeByLang(),
      stdin: "",
      version: 1,
      lastExecution: null,
      lastRunBy: null,
      clients: /* @__PURE__ */ new Map(),
      updatedAt: Date.now()
    };
    this.rooms.set(roomId, room);
    return room;
  }
  evictOldestEmptyRoom() {
    let oldestKey = null;
    let oldestTime = Infinity;
    for (const [id, room] of this.rooms.entries()) {
      if (room.clients.size === 0 && room.updatedAt < oldestTime) {
        oldestTime = room.updatedAt;
        oldestKey = id;
      }
    }
    if (oldestKey) {
      this.rooms.delete(oldestKey);
    }
  }
  pruneRooms() {
    const cutoff = Date.now() - 30 * 6e4;
    for (const [id, room] of this.rooms.entries()) {
      if (room.clients.size === 0 && room.updatedAt < cutoff) {
        this.rooms.delete(id);
      }
    }
  }
  getCollaborators(room) {
    return [...room.clients.values()].map((c) => ({
      clientId: c.clientId,
      name: c.name,
      color: c.color,
      language: c.language,
      cursorLine: c.cursorLine,
      cursorCol: c.cursorCol,
      active: c.active
    }));
  }
  broadcast(room, msg, excludeClientId) {
    const serialized = JSON.stringify(msg);
    for (const client of room.clients.values()) {
      if (excludeClientId && client.clientId === excludeClientId) continue;
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(serialized);
      }
    }
  }
  leaveRoom(session) {
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (room) {
      room.clients.delete(session.clientId);
      room.updatedAt = Date.now();
      this.broadcast(room, {
        type: "presence:updated",
        collaborators: this.getCollaborators(room)
      });
    }
    session.roomId = null;
  }
  handleMessage(session, msg) {
    if (!msg || typeof msg.type !== "string") return;
    if (msg.type === "room:join") {
      const validRoomId = sanitizeRoomId(String(msg.roomId || ""));
      if (!validRoomId) {
        sendJson(session.ws, { type: "error", message: "Room ID must be 3-32 alphanumeric characters." });
        return;
      }
      if (session.roomId && session.roomId !== validRoomId) {
        this.leaveRoom(session);
      }
      const room2 = this.getOrCreateRoom(validRoomId);
      session.roomId = validRoomId;
      session.name = sanitizeDisplayName(msg.name);
      if (typeof msg.color === "string" && /^#[0-9a-fA-F]{6}$/.test(msg.color)) {
        session.color = msg.color;
      } else {
        session.color = COLLAB_COLORS[room2.clients.size % COLLAB_COLORS.length];
      }
      session.language = room2.language;
      room2.clients.set(session.clientId, session);
      room2.updatedAt = Date.now();
      const payload = {
        roomId: room2.roomId,
        language: room2.language,
        codeByLang: room2.codeByLang,
        stdin: room2.stdin,
        version: room2.version,
        collaborators: this.getCollaborators(room2),
        lastExecution: room2.lastExecution,
        lastRunBy: room2.lastRunBy
      };
      sendJson(session.ws, { type: "room:state", payload, selfId: session.clientId });
      this.broadcast(
        room2,
        { type: "presence:updated", collaborators: this.getCollaborators(room2) },
        session.clientId
      );
      return;
    }
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (!room) return;
    if (msg.type === "code:update") {
      if (!isLanguage(msg.language) || typeof msg.code !== "string") return;
      if (msg.code.length > MAX_CODE_CHARS) return;
      room.codeByLang[msg.language] = msg.code;
      room.version += 1;
      room.updatedAt = Date.now();
      this.broadcast(
        room,
        {
          type: "code:updated",
          language: msg.language,
          code: msg.code,
          version: room.version,
          clientId: session.clientId
        },
        session.clientId
      );
      return;
    }
    if (msg.type === "language:change") {
      if (!isLanguage(msg.language)) return;
      room.language = msg.language;
      session.language = msg.language;
      room.version += 1;
      room.updatedAt = Date.now();
      this.broadcast(
        room,
        {
          type: "language:changed",
          language: msg.language,
          version: room.version,
          clientId: session.clientId
        },
        session.clientId
      );
      this.broadcast(room, { type: "presence:updated", collaborators: this.getCollaborators(room) });
      return;
    }
    if (msg.type === "stdin:change") {
      if (typeof msg.stdin !== "string" || msg.stdin.length > MAX_STDIN_CHARS) return;
      room.stdin = msg.stdin;
      room.version += 1;
      room.updatedAt = Date.now();
      this.broadcast(
        room,
        {
          type: "stdin:changed",
          stdin: msg.stdin,
          version: room.version,
          clientId: session.clientId
        },
        session.clientId
      );
      return;
    }
    if (msg.type === "cursor:move") {
      if (!isLanguage(msg.language)) return;
      const line = Math.max(1, Math.min(1e4, Math.floor(Number(msg.line) || 1)));
      const col = Math.max(1, Math.min(1e4, Math.floor(Number(msg.col) || 1)));
      session.language = msg.language;
      session.cursorLine = line;
      session.cursorCol = col;
      this.broadcast(
        room,
        {
          type: "cursor:moved",
          clientId: session.clientId,
          language: msg.language,
          line,
          col
        },
        session.clientId
      );
      return;
    }
    if (msg.type === "profile:update") {
      session.name = sanitizeDisplayName(msg.name);
      this.broadcast(room, { type: "presence:updated", collaborators: this.getCollaborators(room) });
      return;
    }
    if (msg.type === "execution:share") {
      if (!msg.result || typeof msg.result !== "object") return;
      room.lastExecution = msg.result;
      room.lastRunBy = sanitizeDisplayName(msg.runBy || session.name);
      room.updatedAt = Date.now();
      this.broadcast(
        room,
        {
          type: "execution:shared",
          result: msg.result,
          runBy: room.lastRunBy,
          clientId: session.clientId
        },
        session.clientId
      );
      return;
    }
  }
  getRoomSummary(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return { exists: false, count: 0 };
    return { exists: true, count: room.clients.size, language: room.language };
  }
};

// server/executor.ts
import { execFile, spawn } from "node:child_process";
import crypto2 from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

// server/tracers/cppTracer.ts
var CPP_TRACE_HEADER = `#pragma once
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
var CPP_KEYWORDS = /* @__PURE__ */ new Set([
  "if",
  "else",
  "for",
  "while",
  "do",
  "switch",
  "case",
  "return",
  "break",
  "continue",
  "int",
  "long",
  "double",
  "float",
  "bool",
  "char",
  "void",
  "auto",
  "const",
  "static",
  "unsigned",
  "signed",
  "short",
  "string",
  "vector",
  "map",
  "set",
  "pair",
  "true",
  "false",
  "nullptr",
  "sizeof",
  "namespace",
  "using",
  "struct",
  "class",
  "public",
  "private",
  "std",
  "cout",
  "cin",
  "endl",
  "swap",
  "sort",
  "min",
  "max",
  "push_back",
  "size",
  "main"
]);
function stripLineCommentsAndStrings(line) {
  let out = "";
  let inStr = false;
  let inChar = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];
    if (inStr) {
      if (ch === "\\") {
        i++;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (inChar) {
      if (ch === "\\") {
        i++;
        continue;
      }
      if (ch === "'") inChar = false;
      continue;
    }
    if (ch === "/" && next === "/") break;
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
function buildProbe(lineNo, funcName, vars, event = "line") {
  const list = [...vars];
  if (list.length === 0) {
    return `__tracelab::get_tracer().record(${lineNo}, ${JSON.stringify(funcName)}, ${JSON.stringify(event)}, "");`;
  }
  const items = list.map((v) => `__tracelab::pair_kv(${JSON.stringify(v)}, __tracelab::ser_val(${v}))`);
  return `__tracelab::get_tracer().record(${lineNo}, ${JSON.stringify(funcName)}, ${JSON.stringify(event)}, __tracelab::join_kv({${items.join(",")}}));`;
}
function isSupportedVarType(typeStr) {
  const cleaned = typeStr.replace(/\bconst\b|\bstatic\b|\bunsigned\b|\bsigned\b|\bvolatile\b/g, "").trim();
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
function extractDeclaredVar(cleanLine) {
  const trimmed = cleanLine.trim();
  if (trimmed.startsWith("for") || trimmed.startsWith("if") || trimmed.startsWith("while") || trimmed.startsWith("return")) {
    return null;
  }
  const match = trimmed.match(
    /^((?:const\s+|unsigned\s+|signed\s+|static\s+)*(?:std::)?(?:vector\s*<[^>]+>|map\s*<[^>]+>|set\s*<[^>]+>|long\s+long|int|long|short|double|float|bool|char|size_t|string))\s+([A-Za-z_][A-Za-z0-9_]*)\s*(=|\{[^;]*\}|;)/
  );
  if (!match) return null;
  const [, typeStr, name] = match;
  if (!isSupportedVarType(typeStr)) return null;
  if (CPP_KEYWORDS.has(name) || name.startsWith("__tl_")) return null;
  return name;
}
function instrumentCpp(source) {
  const lines = source.split("\n");
  const out = ['#include "tracelab_trace.hpp"'];
  let braceDepth = 0;
  let funcName = null;
  let funcDepth = -1;
  const scopes = [];
  const getAllVars = () => {
    const s = /* @__PURE__ */ new Set();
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
    if (braceDepth === 0 && !funcName) {
      const fnMatch = trimmed.match(
        /^(?:int|void|double|float|long|bool|auto|std::string|string)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*\{/
      );
      if (fnMatch) {
        funcName = fnMatch[1];
        const paramsStr = fnMatch[2].trim();
        braceDepth += (clean.match(/\{/g) || []).length - (clean.match(/\}/g) || []).length;
        funcDepth = braceDepth;
        const paramVars = /* @__PURE__ */ new Set();
        if (paramsStr) {
          for (const part of paramsStr.split(",")) {
            const p = part.trim().replace(/&/g, " ").trim();
            const pm = p.match(/^(.+?)\s+([A-Za-z_][A-Za-z0-9_]*)$/);
            if (pm && isSupportedVarType(pm[1]) && !CPP_KEYWORDS.has(pm[2])) {
              paramVars.add(pm[2]);
            }
          }
        }
        scopes.push({ depth: braceDepth, vars: paramVars });
        out.push(raw);
        out.push(`__tracelab::FrameGuard __tl_fg_${lineNo}(${JSON.stringify(funcName)}, ${lineNo});`);
        if (funcName === "main") {
          out.push(buildProbe(lineNo, funcName, getAllVars(), "call"));
        }
        continue;
      }
    }
    const openCount = (clean.match(/\{/g) || []).length;
    const closeCount = (clean.match(/\}/g) || []).length;
    if (funcName && trimmed.startsWith("return") && trimmed.endsWith(";")) {
      out.push(buildProbe(lineNo, funcName, getAllVars(), "return"));
      out.push(raw);
      continue;
    }
    if (funcName && braceDepth >= funcDepth) {
      const forMatch = trimmed.match(/^for\s*\(\s*(?:int|long|size_t)\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/);
      const rangeForMatch = trimmed.match(/^for\s*\(\s*(?:const\s+)?(?:int|long|double|float|char|auto)\s*&?\s*([A-Za-z_][A-Za-z0-9_]*)\s*:/);
      if (forMatch && openCount > 0) {
        out.push(raw);
        braceDepth += openCount - closeCount;
        const loopVars = /* @__PURE__ */ new Set();
        if (!CPP_KEYWORDS.has(forMatch[1])) loopVars.add(forMatch[1]);
        scopes.push({ depth: braceDepth, vars: loopVars });
        out.push(buildProbe(lineNo, funcName, getAllVars()));
        continue;
      }
      if (rangeForMatch && openCount > 0) {
        out.push(raw);
        braceDepth += openCount - closeCount;
        scopes.push({ depth: braceDepth, vars: /* @__PURE__ */ new Set() });
        continue;
      }
      const declared = extractDeclaredVar(clean);
      if (declared && trimmed.endsWith(";") && openCount === closeCount) {
        out.push(raw);
        const top = scopes[scopes.length - 1];
        if (top) top.vars.add(declared);
        out.push(buildProbe(lineNo, funcName, getAllVars()));
        continue;
      }
      if (openCount === closeCount && trimmed.endsWith(";") && trimmed.length > 1 && !trimmed.startsWith("using ") && !trimmed.startsWith("#") && !trimmed.startsWith("cout <<")) {
        out.push(raw);
        if (/(?:=|swap\s*\(|push_back\s*\(|pop_back\s*\(|sort\s*\(|\+\+|--|break\s*;|continue\s*;)/.test(trimmed) && !trimmed.startsWith("for") && !trimmed.startsWith("while") && !trimmed.startsWith("if")) {
          out.push(buildProbe(lineNo, funcName, getAllVars()));
        }
        continue;
      }
      if (openCount === closeCount && trimmed.startsWith("cout") && trimmed.endsWith(";")) {
        out.push(raw);
        out.push(buildProbe(lineNo, funcName, getAllVars()));
        continue;
      }
    }
    out.push(raw);
    if (openCount > closeCount) {
      braceDepth += openCount - closeCount;
      if (funcName) {
        scopes.push({ depth: braceDepth, vars: /* @__PURE__ */ new Set() });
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
  return { code: out.join("\n"), instrumented: true };
}

// server/tracers/jsTracer.ts
import * as acorn from "acorn";
var MAX_VAR_NAME = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
function collectPatternNames(pattern, out) {
  if (!pattern) return;
  switch (pattern.type) {
    case "Identifier": {
      const name = String(pattern.name ?? "");
      if (MAX_VAR_NAME.test(name) && !name.startsWith("__tl_")) {
        out.add(name);
      }
      break;
    }
    case "ArrayPattern": {
      const elements = pattern.elements || [];
      for (const el of elements) collectPatternNames(el, out);
      break;
    }
    case "ObjectPattern": {
      const props = pattern.properties || [];
      for (const prop of props) {
        if (prop.type === "RestElement") {
          collectPatternNames(prop.argument, out);
        } else {
          collectPatternNames(prop.value, out);
        }
      }
      break;
    }
    case "AssignmentPattern":
      collectPatternNames(pattern.left, out);
      break;
    case "RestElement":
      collectPatternNames(pattern.argument, out);
      break;
    default:
      break;
  }
}
function collectDeclaredNamesInStatement(node, out) {
  if (!node) return;
  if (node.type === "VariableDeclaration") {
    const declarations = node.declarations || [];
    for (const d of declarations) {
      collectPatternNames(d.id, out);
    }
  } else if (node.type === "FunctionDeclaration" && node.id) {
    collectPatternNames(node.id, out);
  }
}
function makeSnapshotExpr(names) {
  const entries = [...names].map((n) => `${JSON.stringify(n)}: (typeof ${n} === 'undefined' ? undefined : ${n})`);
  return `() => ({ ${entries.join(", ")} })`;
}
function instrumentJavaScript(source) {
  let ast;
  try {
    ast = acorn.parse(source, {
      ecmaVersion: 2022,
      sourceType: "script",
      locations: true
    });
  } catch (err) {
    return {
      code: source,
      instrumented: false,
      warning: err instanceof Error ? err.message : "Unable to parse JavaScript for tracing"
    };
  }
  const edits = [];
  function wrapBodyStatements(statements, funcName, scopeVars, isFuncBody = false) {
    const currentVars = new Set(scopeVars);
    for (const stmt of statements) {
      if (stmt.type === "VariableDeclaration" && stmt.kind === "var") {
        collectDeclaredNamesInStatement(stmt, currentVars);
      }
    }
    for (const stmt of statements) {
      if (stmt.type === "FunctionDeclaration") {
        instrumentFunction(stmt);
        continue;
      }
      const line = stmt.loc?.start.line ?? 1;
      if (stmt.type === "BlockStatement") {
        wrapBodyStatements(stmt.body, funcName, currentVars);
        continue;
      }
      if (stmt.type === "IfStatement") {
        edits.push({
          start: stmt.start,
          end: stmt.start,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`
        });
        instrumentSubStatement(stmt.consequent, funcName, currentVars);
        if (stmt.alternate) {
          instrumentSubStatement(stmt.alternate, funcName, currentVars);
        }
        continue;
      }
      if (stmt.type === "ForStatement") {
        const loopVars = new Set(currentVars);
        if (stmt.init && stmt.init.type === "VariableDeclaration") {
          collectDeclaredNamesInStatement(stmt.init, loopVars);
        }
        edits.push({
          start: stmt.start,
          end: stmt.start,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`
        });
        instrumentLoopBody(stmt.body, funcName, loopVars);
        continue;
      }
      if (stmt.type === "ForOfStatement" || stmt.type === "ForInStatement") {
        const loopVars = new Set(currentVars);
        if (stmt.left && stmt.left.type === "VariableDeclaration") {
          collectDeclaredNamesInStatement(stmt.left, loopVars);
        }
        edits.push({
          start: stmt.start,
          end: stmt.start,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`
        });
        instrumentLoopBody(stmt.body, funcName, loopVars);
        continue;
      }
      if (stmt.type === "WhileStatement" || stmt.type === "DoWhileStatement") {
        edits.push({
          start: stmt.start,
          end: stmt.start,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`
        });
        instrumentLoopBody(stmt.body, funcName, currentVars);
        continue;
      }
      if (stmt.type === "ReturnStatement") {
        if (stmt.argument) {
          const arg = stmt.argument;
          edits.push({
            start: arg.start,
            end: arg.start,
            text: `__tl_ret(${line}, ${JSON.stringify(funcName)}, (`
          });
          edits.push({
            start: arg.end,
            end: arg.end,
            text: `), ${makeSnapshotExpr(currentVars)})`
          });
        } else {
          edits.push({
            start: stmt.start,
            end: stmt.start,
            text: `__tl_ret(${line}, ${JSON.stringify(funcName)}, undefined, ${makeSnapshotExpr(currentVars)});`
          });
        }
        continue;
      }
      if (stmt.type === "VariableDeclaration") {
        for (const decl of stmt.declarations || []) {
          const init = decl.init;
          if (init && (init.type === "FunctionExpression" || init.type === "ArrowFunctionExpression")) {
            const idNode = decl.id;
            const inferredName = idNode?.type === "Identifier" ? String(idNode.name) : "anonymous";
            instrumentFunction(init, inferredName);
          }
        }
        collectDeclaredNamesInStatement(stmt, currentVars);
        edits.push({
          start: stmt.end,
          end: stmt.end,
          text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`
        });
        continue;
      }
      if (stmt.type === "ExpressionStatement" || stmt.type === "BreakStatement" || stmt.type === "ContinueStatement" || stmt.type === "ThrowStatement") {
        if (isFuncBody || stmt.type === "ExpressionStatement") {
          if (stmt.type === "ExpressionStatement") {
            edits.push({
              start: stmt.end,
              end: stmt.end,
              text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`
            });
          } else {
            edits.push({
              start: stmt.start,
              end: stmt.start,
              text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(currentVars)});`
            });
          }
        }
      }
    }
  }
  function instrumentSubStatement(node, funcName, scopeVars) {
    if (!node) return;
    if (node.type === "BlockStatement") {
      wrapBodyStatements(node.body, funcName, scopeVars);
    } else if (node.type === "IfStatement") {
      wrapBodyStatements([node], funcName, scopeVars);
    } else {
      const line = node.loc?.start.line ?? 1;
      edits.push({ start: node.start, end: node.start, text: "{" });
      edits.push({
        start: node.end,
        end: node.end,
        text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(scopeVars)});}`
      });
    }
  }
  function instrumentLoopBody(node, funcName, loopVars) {
    if (!node) return;
    const line = node.loc?.start.line ?? 1;
    if (node.type === "BlockStatement") {
      edits.push({
        start: node.start + 1,
        end: node.start + 1,
        text: `__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(loopVars)});`
      });
      wrapBodyStatements(node.body, funcName, loopVars);
    } else {
      edits.push({
        start: node.start,
        end: node.start,
        text: `{__tl_step(${line}, ${JSON.stringify(funcName)}, 'line', ${makeSnapshotExpr(loopVars)});`
      });
      edits.push({ start: node.end, end: node.end, text: "}" });
    }
  }
  function instrumentFunction(node, fallbackName = "anonymous") {
    const idNode = node.id;
    const fnName = idNode && idNode.type === "Identifier" ? String(idNode.name) : fallbackName;
    const body = node.body;
    if (!body || body.type !== "BlockStatement") return;
    const paramVars = /* @__PURE__ */ new Set();
    const params = node.params || [];
    for (const p of params) {
      collectPatternNames(p, paramVars);
    }
    const line = node.loc?.start.line ?? 1;
    edits.push({
      start: body.start + 1,
      end: body.start + 1,
      text: `__tl_enter(${line}, ${JSON.stringify(fnName)}, ${makeSnapshotExpr(paramVars)}); try {`
    });
    wrapBodyStatements(body.body, fnName, paramVars, true);
    edits.push({
      start: body.end - 1,
      end: body.end - 1,
      text: `} finally { __tl_exit(${JSON.stringify(fnName)}); }`
    });
  }
  wrapBodyStatements(ast.body, "global", /* @__PURE__ */ new Set(), false);
  const sorted = edits.map((e, idx) => ({ ...e, idx })).sort((a, b) => {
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
function buildJsRunnerFile(instrumentedCode, traceFilePath) {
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

// server/tracers/pythonTracer.ts
var PYTHON_RUNNER_SCRIPT = `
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

// server/executor.ts
var execFileAsync = promisify(execFile);
var MAX_CODE_BYTES = 5e4;
var MAX_STDIN_BYTES = 1e4;
var MAX_OUTPUT_BYTES = 256e3;
var RUN_TIMEOUT_MS = 5e3;
var COMPILE_TIMEOUT_MS = 1e4;
var runtimeVersionsCache = null;
function createSanitizedEnv(tmpDir, extra) {
  return {
    PATH: process.env.PATH || "/usr/local/bin:/usr/bin:/bin",
    HOME: tmpDir,
    TMPDIR: tmpDir,
    LANG: "C.UTF-8",
    LC_ALL: "C.UTF-8",
    ...extra || {}
  };
}
function safeResolveInside(baseDir, filename) {
  const resolved = path.resolve(baseDir, filename);
  const normalizedBase = path.resolve(baseDir);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error("Invalid file path resolution");
  }
  return resolved;
}
function runProcess(cmd, args, options) {
  return new Promise((resolve) => {
    const start = performance.now();
    const child = spawn(cmd, args, {
      cwd: options.cwd,
      env: options.env,
      shell: false,
      stdio: ["pipe", "pipe", "pipe"]
    });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let settled = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, options.timeoutMs);
    child.stdout.on("data", (chunk) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString("utf8").slice(0, MAX_OUTPUT_BYTES - stdout.length);
      }
    });
    child.stderr.on("data", (chunk) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString("utf8").slice(0, MAX_OUTPUT_BYTES - stderr.length);
      }
    });
    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: stderr + (err.message || "Process launch failed"),
        exitCode: 1,
        timedOut: false,
        durationMs: Math.round(performance.now() - start)
      });
    });
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        exitCode: code,
        timedOut,
        durationMs: Math.round(performance.now() - start)
      });
    });
    if (options.stdin && options.stdin.length > 0) {
      child.stdin.write(options.stdin);
    }
    child.stdin.end();
  });
}
async function readTraceJson(tracePath) {
  try {
    const raw = await fs.readFile(tracePath, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.steps)) {
      return { steps: parsed.steps, truncated: Boolean(parsed.truncated) };
    }
  } catch {
  }
  return { steps: [], truncated: false };
}
async function getRuntimeVersions() {
  if (runtimeVersionsCache) return runtimeVersionsCache;
  const safe = async (cmd, args, fallback) => {
    try {
      const { stdout, stderr } = await execFileAsync(cmd, args, { timeout: 2e3 });
      const firstLine = (stdout || stderr).split("\n")[0]?.trim();
      return firstLine || fallback;
    } catch {
      return fallback;
    }
  };
  const [py, js, cpp] = await Promise.all([
    safe("python3", ["--version"], "Python 3"),
    safe("node", ["--version"], "Node.js"),
    safe("g++", ["--version"], "g++ (C++17)")
  ]);
  runtimeVersionsCache = {
    python: py,
    javascript: `Node.js ${js}`,
    cpp: cpp.split("(")[0]?.trim() || "g++"
  };
  return runtimeVersionsCache;
}
async function executeCode(params) {
  const { language, code, stdin = "", trace = true } = params;
  if (typeof code !== "string" || Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) {
    throw new Error("Code exceeds maximum allowed size (50 KB).");
  }
  if (typeof stdin !== "string" || Buffer.byteLength(stdin, "utf8") > MAX_STDIN_BYTES) {
    throw new Error("Standard input exceeds maximum allowed size (10 KB).");
  }
  const versions = await getRuntimeVersions();
  const runId = crypto2.randomUUID();
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `tracelab-${runId}-`));
  try {
    const env = createSanitizedEnv(tmpDir);
    const tracePath = safeResolveInside(tmpDir, "trace.json");
    if (language === "python") {
      const mainPath = safeResolveInside(tmpDir, "main.py");
      const runnerPath = safeResolveInside(tmpDir, "_tracelab_runner.py");
      await fs.writeFile(mainPath, code, "utf8");
      await fs.writeFile(runnerPath, PYTHON_RUNNER_SCRIPT, "utf8");
      const args = trace ? ["-I", runnerPath, mainPath, tracePath] : ["-I", mainPath];
      const runRes = await runProcess("python3", args, {
        cwd: tmpDir,
        env,
        stdin,
        timeoutMs: RUN_TIMEOUT_MS
      });
      const traceData = trace ? await readTraceJson(tracePath) : { steps: [], truncated: false };
      const cleanedStderr = runRes.stderr.replaceAll(mainPath, "main.py").replaceAll(runnerPath, "<tracer>");
      return {
        ok: !runRes.timedOut && runRes.exitCode === 0,
        language,
        stdout: runRes.stdout,
        stderr: cleanedStderr,
        exitCode: runRes.exitCode,
        timedOut: runRes.timedOut,
        durationMs: runRes.durationMs,
        runtimeVersion: versions.python,
        steps: traceData.steps,
        traceTruncated: traceData.truncated,
        errorLine: runRes.exitCode !== 0 ? parseErrorLine(cleanedStderr, "python") : void 0
      };
    }
    if (language === "javascript") {
      const mainPath = safeResolveInside(tmpDir, "main.js");
      await fs.writeFile(mainPath, code, "utf8");
      let useTrace = trace;
      let traceWarning;
      let runnerPath = mainPath;
      if (trace) {
        const inst = instrumentJavaScript(code);
        if (inst.instrumented) {
          runnerPath = safeResolveInside(tmpDir, "_tracelab_run.cjs");
          await fs.writeFile(runnerPath, buildJsRunnerFile(inst.code, tracePath), "utf8");
        } else {
          useTrace = false;
          traceWarning = inst.warning;
        }
      }
      const runRes = await runProcess("node", ["--max-old-space-size=128", runnerPath], {
        cwd: tmpDir,
        env,
        stdin,
        timeoutMs: RUN_TIMEOUT_MS
      });
      const traceData = useTrace ? await readTraceJson(tracePath) : { steps: [], truncated: false };
      const cleanedStderr = runRes.stderr.replaceAll(runnerPath, "main.js").replaceAll(mainPath, "main.js");
      return {
        ok: !runRes.timedOut && runRes.exitCode === 0,
        language,
        stdout: runRes.stdout,
        stderr: cleanedStderr,
        exitCode: runRes.exitCode,
        timedOut: runRes.timedOut,
        durationMs: runRes.durationMs,
        runtimeVersion: versions.javascript,
        steps: traceData.steps,
        traceTruncated: traceData.truncated,
        traceWarning,
        errorLine: runRes.exitCode !== 0 ? parseErrorLine(cleanedStderr, "javascript") : void 0
      };
    }
    if (language === "cpp") {
      const mainPath = safeResolveInside(tmpDir, "main.cpp");
      const binPath = safeResolveInside(tmpDir, "program");
      await fs.writeFile(mainPath, code, "utf8");
      let compileRes = null;
      let useTrace = trace;
      let traceWarning;
      if (trace) {
        const headerPath = safeResolveInside(tmpDir, "tracelab_trace.hpp");
        const tracedCppPath = safeResolveInside(tmpDir, "_tracelab_main.cpp");
        const inst = instrumentCpp(code);
        await fs.writeFile(headerPath, CPP_TRACE_HEADER, "utf8");
        await fs.writeFile(tracedCppPath, inst.code, "utf8");
        compileRes = await runProcess(
          "g++",
          ["-std=c++17", "-O0", "-I", tmpDir, tracedCppPath, "-o", binPath],
          { cwd: tmpDir, env, timeoutMs: COMPILE_TIMEOUT_MS }
        );
        if (compileRes.exitCode !== 0) {
          useTrace = false;
          traceWarning = "Ran without step tracing due to C++ syntax or template construct.";
          compileRes = await runProcess(
            "g++",
            ["-std=c++17", "-O0", mainPath, "-o", binPath],
            { cwd: tmpDir, env, timeoutMs: COMPILE_TIMEOUT_MS }
          );
        }
      } else {
        compileRes = await runProcess(
          "g++",
          ["-std=c++17", "-O0", mainPath, "-o", binPath],
          { cwd: tmpDir, env, timeoutMs: COMPILE_TIMEOUT_MS }
        );
      }
      if (compileRes.timedOut || compileRes.exitCode !== 0) {
        const cleanedErr = compileRes.stderr.replaceAll(mainPath, "main.cpp");
        return {
          ok: false,
          language,
          stdout: "",
          stderr: cleanedErr,
          compileError: cleanedErr,
          exitCode: compileRes.exitCode,
          timedOut: compileRes.timedOut,
          durationMs: 0,
          compileDurationMs: compileRes.durationMs,
          runtimeVersion: versions.cpp,
          steps: [],
          traceTruncated: false,
          errorLine: parseErrorLine(cleanedErr, "cpp")
        };
      }
      const runEnv = createSanitizedEnv(tmpDir, { TRACELAB_TRACE_PATH: tracePath });
      const runRes = await runProcess(binPath, [], {
        cwd: tmpDir,
        env: runEnv,
        stdin,
        timeoutMs: RUN_TIMEOUT_MS
      });
      const traceData = useTrace ? await readTraceJson(tracePath) : { steps: [], truncated: false };
      return {
        ok: !runRes.timedOut && runRes.exitCode === 0,
        language,
        stdout: runRes.stdout,
        stderr: runRes.stderr,
        exitCode: runRes.exitCode,
        timedOut: runRes.timedOut,
        durationMs: runRes.durationMs,
        compileDurationMs: compileRes.durationMs,
        runtimeVersion: versions.cpp,
        steps: traceData.steps,
        traceTruncated: traceData.truncated,
        traceWarning
      };
    }
    throw new Error(`Unsupported language: ${String(language)}`);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => void 0);
  }
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path2.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var isProd = process.env.NODE_ENV === "production";
var executionBuckets = /* @__PURE__ */ new Map();
var RATE_LIMIT_WINDOW_MS = 1e4;
var RATE_LIMIT_MAX_RUNS = 18;
function checkRateLimit(ip) {
  const now = Date.now();
  const list = (executionBuckets.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (list.length >= RATE_LIMIT_MAX_RUNS) {
    executionBuckets.set(ip, list);
    return false;
  }
  list.push(now);
  executionBuckets.set(ip, list);
  return true;
}
function isValidLanguage(val) {
  return val === "python" || val === "javascript" || val === "cpp";
}
async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "128kb" }));
  const httpServer = http.createServer(app);
  const hub = new CollaborationHub(httpServer);
  app.get("/api/health", async (_req, res) => {
    const versions = await getRuntimeVersions();
    res.json({ ok: true, runtimes: versions });
  });
  app.get("/api/rooms/:roomId", (req, res) => {
    const roomId = sanitizeRoomId(req.params.roomId || "");
    if (!roomId) {
      res.status(400).json({ error: "Invalid room ID" });
      return;
    }
    res.json({ roomId, ...hub.getRoomSummary(roomId) });
  });
  app.post("/api/execute", async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "local";
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: "Too many runs in a short window. Please wait a moment and try again." });
      return;
    }
    const body = req.body;
    const language = body?.language;
    const code = body?.code;
    const stdin = body?.stdin ?? "";
    const trace = body?.trace !== false;
    if (!isValidLanguage(language)) {
      res.status(400).json({ error: "Language must be python, javascript, or cpp." });
      return;
    }
    if (typeof code !== "string") {
      res.status(400).json({ error: "Code must be a string." });
      return;
    }
    if (typeof stdin !== "string") {
      res.status(400).json({ error: "Standard input must be a string." });
      return;
    }
    try {
      const result = await executeCode({ language, code, stdin, trace });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Execution failed";
      res.status(400).json({ error: message });
    }
  });
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path2.resolve(__dirname, "..", "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path2.join(distDir, "index.html"));
    });
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`TraceLab server listening on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
