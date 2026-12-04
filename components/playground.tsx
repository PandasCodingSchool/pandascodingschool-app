"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";
import { Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeEditor } from "@/components/code-editor";
import { ConsoleOutput } from "@/components/console-output";
import { runCode, type RunResult } from "@/lib/runner";
import { useStoredString } from "@/lib/storage";

const SAMPLE = `// Write any JavaScript and press Run
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

console.log("Hello from Panda Coding School");
await sleep(200);
console.log([1, 2, 3].map((n) => n * n));
`;

export function Playground() {
  const [draft, setDraft] = useStoredString("pcs:playground");
  const code = draft ?? SAMPLE;
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);

  async function run() {
    if (running) return;
    setRunning(true);
    setResult(null);
    setResult(await runCode({ code }));
    setRunning(false);
    track("playground_run");
  }

  function reset() {
    if (draft !== null && !window.confirm("Replace your code with the sample?")) {
      return;
    }
    setDraft(null);
    setResult(null);
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-border">
        <div className="flex items-center justify-between border-b border-border bg-card px-3 py-2">
          <span className="text-xs font-medium text-muted-foreground">
            JavaScript
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw /> Reset
            </Button>
            <Button size="sm" onClick={run} disabled={running}>
              <Play /> {running ? "Running..." : "Run"}
            </Button>
          </div>
        </div>
        <CodeEditor value={code} onChange={setDraft} onRun={run} label="Playground code" />
      </div>
      <p className="text-xs text-muted-foreground">
        Ctrl/⌘ + Enter runs the code. Code runs in your browser without network access.
      </p>
      <div aria-live="polite" className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">Output</h2>
        {result?.logs.length ? <ConsoleOutput logs={result.logs} /> : null}
        {result?.error && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 font-mono text-xs text-red-500">
            {result.error}
          </p>
        )}
        {!result?.logs.length && !result?.error && (
          <p className="text-sm text-muted-foreground">
            {result ? "Finished with no output." : "Nothing yet."}
          </p>
        )}
      </div>
    </div>
  );
}
