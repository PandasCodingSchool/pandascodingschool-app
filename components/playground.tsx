"use client";

import { Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeEditor } from "@/components/code-editor";
import { RunOutput } from "@/components/run-output";
import { useRunner } from "@/lib/runner/use-runner";
import { useStoredString } from "@/lib/storage";
import { LANGUAGES, type Language } from "@/types";

const SAMPLES: Record<Language, string> = {
  javascript: `// Write any JavaScript and press Run
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

console.log("Hello from Panda Coding School");
await sleep(200);
console.log([1, 2, 3].map((n) => n * n));
`,
  typescript: `type User = { name: string; score: number };

const users: User[] = [
  { name: "Asha", score: 91 },
  { name: "Ben", score: 78 },
];

const best = users.reduce((a, b) => (a.score >= b.score ? a : b));
console.log(best);
`,
  python: `# Python runs in your browser (standard library)
from collections import Counter

words = "to be or not to be".split()
print(Counter(words).most_common(2))
`,
  sql: `-- SQLite. Create your own tables and query them.
CREATE TABLE users (name TEXT, score INTEGER);
INSERT INTO users VALUES ('Asha', 91), ('Ben', 78);

SELECT * FROM users ORDER BY score DESC;
`,
};

export function Playground() {
  const [storedLanguage, setLanguage] = useStoredString("pcs:playground:language");
  const language: Language =
    storedLanguage && storedLanguage in SAMPLES
      ? (storedLanguage as Language)
      : "javascript";
  // JavaScript keeps the original key so saved code is not lost
  const [draft, setDraft] = useStoredString(
    language === "javascript" ? "pcs:playground" : `pcs:playground:${language}`
  );
  const code = draft ?? SAMPLES[language];
  const { result, running, status, run, clear } = useRunner("playground_run");
  const start = () => run(language, code);

  function reset() {
    if (draft !== null && !window.confirm("Replace your code with the sample?")) {
      return;
    }
    setDraft(null);
    clear();
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              clear();
            }}
            disabled={running}
            aria-label="Language"
            className="rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground"
          >
            {Object.entries(LANGUAGES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw /> Reset
            </Button>
            <Button size="sm" onClick={start} disabled={running}>
              <Play /> {running ? "Running..." : "Run"}
            </Button>
          </div>
        </div>
        <CodeEditor
          value={code}
          onChange={setDraft}
          onRun={start}
          label="Playground code"
          language={language}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Ctrl/⌘ + Enter runs the code. Your code runs in your browser. Python and
        SQL download their runtime on first use. TypeScript types are not checked.
      </p>
      <h2 className="text-sm font-semibold text-foreground">Output</h2>
      <RunOutput result={result} status={status} />
      {!result && !status && <p className="text-sm text-muted-foreground">Nothing yet.</p>}
    </div>
  );
}
