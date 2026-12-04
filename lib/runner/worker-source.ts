/**
 * Sources of the Web Workers that execute visitor code.
 *
 * They are kept as plain strings so the bundler cannot inject helpers that would
 * be missing inside a worker. String.raw keeps backslashes intact; the sources
 * themselves must not contain backticks or "${".
 */

/** Python and SQL runtimes are downloaded from jsDelivr on first use */
export const PYTHON_BASE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
export const SQL_BASE = "https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/";

export const SHARED_SOURCE = String.raw`
"use strict";
var send = self.postMessage.bind(self);
var MAX_LOGS = 200;
var MAX_TEXT = 2000;
var logCount = 0;
var jobId = 0;
var muted = false;

function post(message) {
  message.id = jobId;
  send(message);
}

function format(value, seen) {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "function") return "[Function]";
  if (typeof value === "bigint") return String(value) + "n";
  if (value === null || typeof value !== "object") return String(value);
  if (value instanceof Error) return value.name + ": " + value.message;
  seen = seen || [];
  if (seen.indexOf(value) !== -1) return "[Circular]";
  if (seen.length > 5) return "[...]";
  var next = seen.concat([value]);
  if (value instanceof Map) {
    return "Map " + format(Array.from(value.entries()), next);
  }
  if (value instanceof Set) {
    return "Set " + format(Array.from(value.values()), next);
  }
  if (Array.isArray(value)) {
    return "[" + value.slice(0, 100).map(function (item) {
      return format(item, next);
    }).join(", ") + (value.length > 100 ? ", ..." : "") + "]";
  }
  return "{" + Object.keys(value).slice(0, 100).map(function (key) {
    return key + ": " + format(value[key], next);
  }).join(", ") + "}";
}

function clip(text) {
  return text.length > MAX_TEXT ? text.slice(0, MAX_TEXT) + "..." : text;
}

function log(level, args) {
  if (muted || logCount > MAX_LOGS) return;
  logCount += 1;
  var text = logCount > MAX_LOGS
    ? "Output limit reached. Further logs are hidden."
    : Array.prototype.map.call(args, function (arg) {
        return typeof arg === "string" ? arg : format(arg);
      }).join(" ");
  post({ type: "log", level: level, text: clip(text) });
}

["log", "info", "debug", "warn", "error"].forEach(function (level) {
  console[level] = function () { log(level, arguments); };
});

function equal(actual, expected) {
  if (Object.is(actual, expected)) return true;
  if (typeof actual === "number" && typeof expected === "number") {
    return Math.abs(actual - expected) < 1e-6;
  }
  if (actual === null || expected === null) return false;
  if (typeof actual !== "object" || typeof expected !== "object") return false;
  if (Array.isArray(actual) !== Array.isArray(expected)) return false;
  var keys = Object.keys(actual);
  if (keys.length !== Object.keys(expected).length) return false;
  return keys.every(function (key) {
    return Object.prototype.hasOwnProperty.call(expected, key) &&
      equal(actual[key], expected[key]);
  });
}

function describe(error) {
  if (error && error.name && error.message !== undefined) {
    return clip(error.name + ": " + error.message);
  }
  return clip("Thrown: " + format(error));
}
`;

export const JAVASCRIPT_SOURCE = String.raw`
var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

async function execute(job) {
  var userFunction;
  try {
    if (job.functionName) {
      var factory = new Function(
        job.code + "\n;return typeof " + job.functionName +
        " === 'function' ? " + job.functionName + " : undefined;"
      );
      userFunction = factory();
      if (!userFunction) {
        throw new Error("Define a function named " + job.functionName + ".");
      }
    } else {
      await new AsyncFunction(job.code)();
    }
  } catch (error) {
    post({ type: "fatal", message: describe(error) });
    return;
  }

  for (var i = 0; i < job.tests.length; i += 1) {
    var test = job.tests[i];
    post({ type: "start", index: i });
    try {
      var actual = await new AsyncFunction(job.functionName, test.run)(userFunction);
      post({
        type: "test",
        index: i,
        passed: equal(actual, test.expected),
        actual: clip(format(actual)),
        expected: clip(format(test.expected))
      });
    } catch (error) {
      post({
        type: "test",
        index: i,
        passed: false,
        error: describe(error),
        expected: clip(format(test.expected))
      });
    }
  }
  post({ type: "done" });
}

self.addEventListener("unhandledrejection", function (event) {
  event.preventDefault();
  log("error", ["Unhandled promise rejection: " + describe(event.reason)]);
});

self.onmessage = function (event) {
  self.onmessage = null;
  jobId = event.data.id;
  execute(event.data);
};
`;

export const PYTHON_SOURCE = String.raw`
var pyodide;
var harness;

var HARNESS = [
  "import json",
  "from pyodide.code import eval_code_async",
  "",
  "async def run_job(code, test, name, expected):",
  "    scope = {'__name__': '__main__'}",
  "    await eval_code_async(code, globals=scope)",
  "    if name and not callable(scope.get(name)):",
  "        raise NameError('Define a function named ' + name + '.')",
  "    if test is None:",
  "        return None",
  "    value = await eval_code_async(test, globals=scope)",
  "    return json.dumps({",
  "        'value': json.loads(json.dumps(value, allow_nan=False)),",
  "        'text': repr(value),",
  "        'expected': repr(json.loads(expected)),",
  "    })"
].join("\n");

async function load() {
  var module = await import(BASE + "pyodide.mjs");
  pyodide = await module.loadPyodide({ indexURL: BASE });
  pyodide.setStdout({ batched: function (text) { log("log", [text]); } });
  pyodide.setStderr({ batched: function (text) { log("error", [text]); } });
  var scope = pyodide.globals.get("dict")();
  pyodide.runPython(HARNESS, { globals: scope });
  harness = scope.get("run_job");
}

/* Reduces a Python traceback to the error and the line in the visitor's code */
function explain(error) {
  var lines = String(error && error.message || error).trim().split("\n");
  var line = null;
  lines.forEach(function (text) {
    var match = text.match(/File "<exec>", line (\d+)/);
    if (match) line = match[1];
  });
  var start = lines.length - 1;
  while (start > 0 && !/^[A-Za-z_.]*(Error|Exception|Interrupt|Exit)\b/.test(lines[start])) start -= 1;
  var summary = /^[A-Za-z_.]*(Error|Exception|Interrupt|Exit)\b/.test(lines[start])
    ? lines.slice(start).join("\n") : lines[lines.length - 1];
  return clip(summary + (line ? " (line " + line + ")" : ""));
}

async function execute(job) {
  try {
    // With tests this only checks that the code loads, so its output is muted
    muted = job.tests.length > 0;
    await harness(job.code, undefined, job.functionName || undefined, "null");
    muted = false;
  } catch (error) {
    muted = false;
    post({ type: "fatal", message: explain(error) });
    return;
  }
  for (var i = 0; i < job.tests.length; i += 1) {
    var test = job.tests[i];
    var expected = JSON.stringify(test.expected);
    try {
      var outcome = JSON.parse(await harness(job.code, test.run, job.functionName, expected));
      post({
        type: "test",
        index: i,
        passed: equal(outcome.value, test.expected),
        actual: clip(outcome.text),
        expected: clip(outcome.expected)
      });
    } catch (error) {
      post({ type: "test", index: i, passed: false, error: explain(error), expected: clip(expected) });
    }
  }
  post({ type: "done" });
}
`;

export const SQL_SOURCE = String.raw`
var SQL;

async function load() {
  importScripts(BASE + "sql-wasm.js");
  SQL = await initSqlJs({ locateFile: function (file) { return BASE + file; } });
}

function table(result) {
  var rows = [result.columns].concat(result.values.slice(0, 50).map(function (row) {
    return row.map(function (cell) { return cell === null ? "NULL" : String(cell); });
  }));
  var widths = result.columns.map(function (_, i) {
    return Math.max.apply(null, rows.map(function (row) { return row[i].length; }));
  });
  var lines = rows.map(function (row) {
    return row.map(function (cell, i) { return cell.padEnd(widths[i]); }).join("  ");
  });
  lines.splice(1, 0, widths.map(function (w) { return "-".repeat(w); }).join("  "));
  if (result.values.length > 50) lines.push("... " + (result.values.length - 50) + " more rows");
  return lines.join("\n");
}

function query(job, seed) {
  var db = new SQL.Database();
  try {
    if (job.setup) db.exec(job.setup);
    if (seed) db.exec(seed);
    return db.exec(job.code);
  } finally {
    db.close();
  }
}

async function execute(job) {
  if (job.tests.length === 0) {
    try {
      var results = query(job);
      results.forEach(function (result) { log("log", [table(result)]); });
    } catch (error) {
      post({ type: "fatal", message: describe(error) });
      return;
    }
    post({ type: "done" });
    return;
  }
  for (var i = 0; i < job.tests.length; i += 1) {
    var test = job.tests[i];
    try {
      var sets = query(job, test.run);
      var last = sets[sets.length - 1];
      var rows = last ? last.values : [];
      if (i === 0 && last) log("log", [table(last)]);
      post({
        type: "test",
        index: i,
        passed: Boolean(last) && equal(rows, test.expected),
        actual: clip(format(rows)),
        expected: clip(format(test.expected))
      });
    } catch (error) {
      post({ type: "test", index: i, passed: false, error: describe(error), expected: clip(format(test.expected)) });
    }
  }
  post({ type: "done" });
}
`;

export const PERSISTENT_SOURCE = String.raw`
var ready = load().then(
  function () { send({ type: "ready" }); return true; },
  function (error) { send({ type: "loadError", message: describe(error) }); return false; }
);

self.onmessage = async function (event) {
  if (!(await ready)) return;
  jobId = event.data.id;
  logCount = 0;
  await execute(event.data);
};
`;
