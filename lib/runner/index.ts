import type { ChallengeTest } from "@/types";
import { WORKER_SOURCE } from "./worker-source";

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
  code: string;
  /** Omit to simply execute the code, as the playground does */
  functionName?: string;
  tests?: ChallengeTest[];
  timeoutMs?: number;
}

type WorkerMessage =
  | ({ type: "log" } & LogEntry)
  | ({ type: "test" } & TestResult)
  | { type: "start"; index: number }
  | { type: "fatal"; message: string }
  | { type: "done" };

/*
 * The frame has an opaque origin (sandbox without allow-same-origin), so code
 * inside it cannot read this site's cookies or storage. Its content security
 * policy also blocks network requests. The code itself runs in a worker, which
 * keeps the page responsive and can be killed on timeout.
 */
const FRAME_HTML = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:">
<script>
  addEventListener("message", function start(event) {
    if (event.source !== parent) return;
    removeEventListener("message", start);
    try {
      var url = URL.createObjectURL(new Blob([event.data.source], { type: "text/javascript" }));
      var worker = new Worker(url);
      worker.onmessage = function (message) { parent.postMessage(message.data, "*"); };
      worker.onerror = function (error) {
        error.preventDefault();
        parent.postMessage({ type: "fatal", message: error.message || "The code runner crashed." }, "*");
      };
      worker.postMessage(event.data.job);
    } catch (error) {
      parent.postMessage({ type: "fatal", message: "Could not start the code runner: " + error.message }, "*");
    }
  });
</script>`;

export function runCode({
  code,
  functionName,
  tests = [],
  timeoutMs = 5000,
}: RunOptions): Promise<RunResult> {
  return new Promise((resolve) => {
    const result: RunResult = { logs: [], tests: [] };
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.setAttribute("aria-hidden", "true");
    frame.style.display = "none";
    frame.srcdoc = FRAME_HTML;

    function finish(error?: string) {
      clearTimeout(timer);
      window.removeEventListener("message", handleMessage);
      // Removing the frame also terminates its worker
      frame.remove();
      resolve({ ...result, error });
    }

    function handleMessage(event: MessageEvent<WorkerMessage>) {
      if (event.source !== frame.contentWindow) return;
      const message = event.data;
      if (message.type === "log") {
        result.logs.push({ level: message.level, text: message.text });
      } else if (message.type === "test") {
        result.tests.push(message);
      } else if (message.type === "fatal") {
        finish(message.message);
      } else if (message.type === "done") {
        finish();
      }
    }

    const timer = setTimeout(
      () =>
        finish(
          `Time limit of ${timeoutMs / 1000}s exceeded. Look for an infinite loop or a promise that never resolves.`
        ),
      timeoutMs
    );

    window.addEventListener("message", handleMessage);
    frame.addEventListener(
      "load",
      () => {
        frame.contentWindow?.postMessage(
          { source: WORKER_SOURCE, job: { code, functionName, tests } },
          "*"
        );
      },
      { once: true }
    );
    document.body.appendChild(frame);
  });
}
