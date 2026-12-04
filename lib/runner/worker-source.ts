/**
 * Source of the Web Worker that executes visitor code.
 *
 * It is kept as a plain string so the bundler cannot inject helpers that would
 * be missing inside the worker. String.raw keeps backslashes intact; the source
 * itself must not contain backticks or "${".
 */
export const WORKER_SOURCE = String.raw`
"use strict";
var send = self.postMessage.bind(self);
var MAX_LOGS = 200;
var MAX_TEXT = 2000;
var logCount = 0;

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
  if (logCount > MAX_LOGS) return;
  logCount += 1;
  var text = logCount > MAX_LOGS
    ? "Output limit reached. Further logs are hidden."
    : Array.prototype.map.call(args, function (arg) {
        return typeof arg === "string" ? arg : format(arg);
      }).join(" ");
  send({ type: "log", level: level, text: clip(text) });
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
    send({ type: "fatal", message: describe(error) });
    return;
  }

  for (var i = 0; i < job.tests.length; i += 1) {
    var test = job.tests[i];
    send({ type: "start", index: i });
    try {
      var actual = await new AsyncFunction(job.functionName, test.run)(userFunction);
      send({
        type: "test",
        index: i,
        passed: equal(actual, test.expected),
        actual: clip(format(actual)),
        expected: clip(format(test.expected))
      });
    } catch (error) {
      send({
        type: "test",
        index: i,
        passed: false,
        error: describe(error),
        expected: clip(format(test.expected))
      });
    }
  }
  send({ type: "done" });
}

self.addEventListener("unhandledrejection", function (event) {
  event.preventDefault();
  log("error", ["Unhandled promise rejection: " + describe(event.reason)]);
});

self.onmessage = function (event) {
  self.onmessage = null;
  execute(event.data);
};
`;
