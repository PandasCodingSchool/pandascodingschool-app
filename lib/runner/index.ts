import type { ChallengeTest, Language } from "@/types";
import {
  JAVASCRIPT_SOURCE,
  PERSISTENT_SOURCE,
  PYTHON_BASE,
  PYTHON_SOURCE,
  SHARED_SOURCE,
  SQL_BASE,
  SQL_SOURCE,
} from "./worker-source";
import { transpile } from "./typescript";

export interface LogEntry {
  level: "log" | "info" | "debug" | "warn" | "error";
  text: string;
}

export interface TestResult {
  index: number;
  passed: boolean;
  actual?: string;
  expected: string;
  error?: string;
}

export interface RunResult {
  logs: LogEntry[];
  tests: TestResult[];
  /** Set when the code could not run to completion */
  error?: string;
}

interface RunOptions {
  language?: Language;
  code: string;
  /** Omit to simply execute the code, as the playground does */
  functionName?: string;
  /** SQL schema and seed data */
  setup?: string;
  tests?: ChallengeTest[];
  /** Called while a runtime or compiler is being downloaded */
  onStatus?: (status: string) => void;
}

type Job = Pick<RunOptions, "code" | "functionName" | "setup" | "tests"> & {
  id: number;
};

type WorkerMessage = { id?: number } & (
  | ({ type: "log" } & LogEntry)
  | ({ type: "test" } & TestResult)
  | { type: "start"; index: number }
  | { type: "fatal" | "loadError"; message: string }
  | { type: "ready" }
  | { type: "done" }
);

interface Runtime {
  source: string;
  /** Origin path the runtime may download from */
  base?: string;
  /** Kept alive between runs because it is expensive to download */
  persistent: boolean;
  timeoutMs: number;
}

const RUNTIMES: Record<"javascript" | "python" | "sql", Runtime> = {
  javascript: {
    source: SHARED_SOURCE + JAVASCRIPT_SOURCE,
    persistent: false,
    timeoutMs: 5000,
  },
  python: {
    source: `const BASE = "${PYTHON_BASE}";\n${SHARED_SOURCE}${PYTHON_SOURCE}\n${PERSISTENT_SOURCE}`,
    base: PYTHON_BASE,
    persistent: true,
    timeoutMs: 10000,
  },
  sql: {
    source: `const BASE = "${SQL_BASE}";\n${SHARED_SOURCE}${SQL_SOURCE}\n${PERSISTENT_SOURCE}`,
    base: SQL_BASE,
    persistent: true,
    timeoutMs: 5000,
  },
};

const LOAD_TIMEOUT_MS = 60000;

/*
 * The frame has an opaque origin (sandbox without allow-same-origin), so code
 * inside it cannot read this site's cookies or storage. Its content security
 * policy blocks network requests, except for the runtime's own download path.
 * The code itself runs in a worker, which keeps the page responsive and can be
 * killed on timeout.
 */
function frameHtml({ base }: Runtime) {
  const policy = [
    "default-src 'none'",
    `script-src 'unsafe-inline' 'unsafe-eval' blob: ${base ?? ""}`,
    "worker-src blob:",
    base ? `connect-src ${base}` : "",
  ].join("; ");

  return `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="${policy}">
<script>
  var worker;
  addEventListener("message", function (event) {
    if (event.source !== parent) return;
    if (worker) return worker.postMessage(event.data.job);
    try {
      var url = URL.createObjectURL(new Blob([event.data.source], { type: "text/javascript" }));
      worker = new Worker(url);
      worker.onmessage = function (message) { parent.postMessage(message.data, "*"); };
      worker.onerror = function (error) {
        error.preventDefault();
        parent.postMessage({ type: "loadError", message: error.message || "The code runner crashed." }, "*");
      };
      if (event.data.job) worker.postMessage(event.data.job);
    } catch (error) {
      parent.postMessage({ type: "loadError", message: "Could not start the code runner: " + error.message }, "*");
    }
  });
</script>`;
}

interface Session {
  frame: HTMLIFrameElement;
  ready: boolean;
  /** Runs are queued so one runtime handles one job at a time */
  queue: Promise<unknown>;
}

const sessions = new Map<Runtime, Session>();
let nextJobId = 1;

function createSession(runtime: Runtime): Session {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.setAttribute("aria-hidden", "true");
  frame.style.display = "none";
  frame.srcdoc = frameHtml(runtime);
  return { frame, ready: false, queue: Promise.resolve() };
}

function execute(
  runtime: Runtime,
  session: Session,
  job: Job,
  onStatus?: RunOptions["onStatus"]
): Promise<RunResult> {
  return new Promise((resolve) => {
    const result: RunResult = { logs: [], tests: [] };
    const { frame } = session;
    const loading = runtime.persistent && !session.ready;
    let timer: ReturnType<typeof setTimeout>;

    function finish(error?: string, discard = !runtime.persistent) {
      clearTimeout(timer);
      window.removeEventListener("message", handleMessage);
      if (discard) {
        // Removing the frame also terminates its worker
        frame.remove();
        if (sessions.get(runtime) === session) sessions.delete(runtime);
      }
      resolve({ ...result, error });
    }

    function startTimer(ms: number, message: string) {
      clearTimeout(timer);
      timer = setTimeout(() => finish(message, true), ms);
    }

    const startExecutionTimer = () =>
      startTimer(
        runtime.timeoutMs,
        `Time limit of ${runtime.timeoutMs / 1000}s exceeded. Look for an infinite loop or something that never finishes.`
      );

    function handleMessage(event: MessageEvent<WorkerMessage>) {
      if (event.source !== frame.contentWindow) return;
      const message = event.data;
      if (message.type === "ready") {
        session.ready = true;
        onStatus?.("");
        startExecutionTimer();
      } else if (message.type === "loadError") {
        finish(
          `Could not start the runtime. Check your connection and try again. (${message.message})`,
          true
        );
      } else if (message.id !== job.id) {
        return;
      } else if (message.type === "log") {
        result.logs.push({ level: message.level, text: message.text });
      } else if (message.type === "test") {
        result.tests.push(message);
      } else if (message.type === "fatal") {
        finish(message.message);
      } else if (message.type === "done") {
        finish();
      }
    }

    window.addEventListener("message", handleMessage);
    if (loading) {
      onStatus?.("Downloading the runtime (first run only)...");
      startTimer(LOAD_TIMEOUT_MS, "The runtime took too long to download. Please try again.");
    } else {
      startExecutionTimer();
    }

    const start = () =>
      frame.contentWindow?.postMessage(
        { source: runtime.source, job },
        "*"
      );

    if (frame.isConnected) start();
    else {
      frame.addEventListener("load", start, { once: true });
      document.body.appendChild(frame);
    }
  });
}

export async function runCode({
  language = "javascript",
  code,
  functionName,
  setup,
  tests = [],
  onStatus,
}: RunOptions): Promise<RunResult> {
  let source = code;
  if (language === "typescript") {
    onStatus?.("Compiling TypeScript...");
    const compiled = await transpile(code);
    onStatus?.("");
    if (compiled.error !== undefined) {
      return { logs: [], tests: [], error: compiled.error };
    }
    source = compiled.code;
  }

  const runtime = RUNTIMES[language === "typescript" ? "javascript" : language];
  const job: Job = { id: nextJobId++, code: source, functionName, setup, tests };

  if (!runtime.persistent) {
    return execute(runtime, createSession(runtime), job, onStatus);
  }

  const session = sessions.get(runtime) ?? createSession(runtime);
  sessions.set(runtime, session);
  const run = session.queue.then(() => {
    // An earlier job may have timed out and discarded this session
    const current = sessions.get(runtime) ?? createSession(runtime);
    sessions.set(runtime, current);
    return execute(runtime, current, job, onStatus);
  });
  session.queue = run;
  return run;
}
