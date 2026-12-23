"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeEditor } from "@/components/code-editor";
import { ConsoleOutput } from "@/components/console-output";
import { NewsletterForm } from "@/components/newsletter-form";
import { ShareSolve } from "@/components/share-solve";
import { runCode, type RunResult } from "@/lib/runner";
import { recordSolve, useProgress } from "@/lib/progress";
import { useStoredString } from "@/lib/storage";
import { LANGUAGES, type ChallengeTest, type Language } from "@/types";

interface ChallengeWorkspaceProps {
  slug: string;
  title: string;
  language: Language;
  functionName?: string;
  setup?: string;
  starterCode: string;
  tests: ChallengeTest[];
  hints: string[];
  /** Highlighted reference solution, rendered on the server */
  solution: React.ReactNode;
  /** Optional walkthrough explanation, rendered on the server */
  explanation?: React.ReactNode;
  next?: { slug: string; title: string };
}

export function ChallengeWorkspace({
  slug,
  title,
  language,
  functionName,
  setup,
  starterCode,
  tests,
  hints,
  solution,
  explanation,
  next,
}: ChallengeWorkspaceProps) {
  const [draft, setDraft] = useStoredString(`pcs:draft:${slug}`);
  const code = draft ?? starterCode;
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("");
  const [hintCount, setHintCount] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [activeTab, setActiveTab] = useState<"tests" | "explanation">("tests");
  const [elapsedMinutes, setElapsedMinutes] = useState<number | undefined>(undefined);
  const startTimeRef = useRef<number>(0);
  const { solved, streak } = useProgress();

  useEffect(() => {
    startTimeRef.current = Date.now();
  }, [slug]);

  const passedCount = result?.tests.filter((t) => t.passed).length ?? 0;
  const allPassed =
    !!result && !result.error && passedCount === tests.length;
  const isSolved = allPassed || Boolean(solved[slug]);

  async function run() {
    if (running) return;
    setRunning(true);
    setResult(null);
    const outcome = await runCode({
      language,
      code,
      functionName,
      setup,
      tests,
      onStatus: setStatus,
    });
    setStatus("");
    setResult(outcome);
    setRunning(false);

    const success =
      !outcome.error &&
      outcome.tests.length === tests.length &&
      outcome.tests.every((t) => t.passed);
    track("challenge_run", { slug, language, success });
    if (success) {
      if (!solved[slug]) track("challenge_solved", { slug });
      recordSolve(slug);
      if (startTimeRef.current > 0) {
        setElapsedMinutes(
          Math.max(1, Math.round((Date.now() - startTimeRef.current) / 60000))
        );
      }
    }
  }

  function reset() {
    if (draft !== null && !window.confirm("Replace your code with the starter code?")) {
      return;
    }
    setDraft(null);
    setResult(null);
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="overflow-hidden rounded-xl border border-border">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
          <span className="text-xs font-medium text-muted-foreground">
            {LANGUAGES[language]}
            {solved[slug] && (
              <span className="ml-2 inline-flex items-center gap-1 text-primary">
                <CheckCircle2 className="h-3.5 w-3.5" /> Solved
              </span>
            )}
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw /> Reset
            </Button>
            <Button size="sm" onClick={run} disabled={running}>
              <Play /> {running ? "Running..." : "Run tests"}
            </Button>
          </div>
        </div>
        <CodeEditor
          value={code}
          onChange={setDraft}
          onRun={run}
          label="Your solution"
          language={language}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Ctrl/⌘ + Enter runs the tests. Press Esc, then Tab, to leave the editor.
      </p>

      <div aria-live="polite" className="space-y-3">
        {status && <p className="text-sm text-muted-foreground">{status}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
          <div className="flex items-center gap-2" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "tests"}
              onClick={() => setActiveTab("tests")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === "tests"
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Tests ({tests.length})
            </button>
            {isSolved && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "explanation"}
                onClick={() => setActiveTab("explanation")}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeTab === "explanation"
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Explanation
              </button>
            )}
          </div>
          <span className="text-xs text-muted-foreground">
            {hints.length} {hints.length === 1 ? "hint" : "hints"}
          </span>
        </div>

        {activeTab === "explanation" && isSolved ? (
          <div className="space-y-3 rounded-lg border border-border bg-card p-4 text-sm">
            {explanation ? (
              <div className="prose-custom">{explanation}</div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Walkthrough explanation is pending (TODO). Reference solution:
              </p>
            )}
            {solution}
          </div>
        ) : (
          <>
            {result && (
              <p
                className={
                  allPassed
                    ? "font-semibold text-primary"
                    : "font-semibold text-foreground"
                }
              >
                {allPassed
                  ? "All tests passed. Nice work!"
                  : `${passedCount} of ${tests.length} tests passed`}
              </p>
            )}
        {result?.error && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 font-mono text-xs text-red-500">
            {result.error}
          </p>
        )}
        <ul className="space-y-2">
          {tests.map((test, i) => {
            const outcome = result?.tests.find((t) => t.index === i);
            return (
              <li key={test.name} className="rounded-lg border border-border p-3">
                <div className="flex items-start gap-2 text-sm">
                  {!outcome ? (
                    <span className="mt-1 h-3 w-3 shrink-0 rounded-full border border-muted-foreground" />
                  ) : outcome.passed ? (
                    <CheckCircle2 aria-label="Passed" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  ) : (
                    <XCircle aria-label="Failed" className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                  )}
                  <span className="text-foreground">{test.name}</span>
                </div>
                {outcome && !outcome.passed && (
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 break-all font-mono text-xs">
                    <dt className="text-muted-foreground">Expected</dt>
                    <dd className="text-foreground">{outcome.expected}</dd>
                    <dt className="text-muted-foreground">
                      {outcome.error ? "Error" : "Got"}
                    </dt>
                    <dd className="text-red-500">
                      {outcome.error ?? outcome.actual}
                    </dd>
                  </dl>
                )}
                {test.run && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-muted-foreground">
                      {language === "sql" ? "Show extra data" : "Show test code"}
                    </summary>
                    <pre className="mt-2 overflow-x-auto rounded bg-muted/50 p-2 font-mono text-xs text-foreground">
                      {test.run.trim()}
                    </pre>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
        {result && result.logs.length > 0 && (
          <div>
            <h3 className="mb-1 text-sm font-semibold text-foreground">Console</h3>
            <ConsoleOutput logs={result.logs} />
          </div>
        )}
          </>
        )}
      </div>

      {allPassed && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
          {next && (
            <Link
              href={`/challenges/${next.slug}`}
              className="mb-4 inline-flex items-center text-sm font-medium text-primary hover:text-primary/80"
            >
              Next challenge: {next.title}
              <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          )}
          <ShareSolve
            slug={slug}
            title={title}
            streak={streak}
            elapsedMinutes={elapsedMinutes}
          />
          <p className="mb-3 mt-5 text-sm text-muted-foreground">
            Get more real-world engineering problems in your inbox.
          </p>
          <NewsletterForm />
        </div>
      )}

      <div className="space-y-3 rounded-xl border border-border p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Lightbulb className="h-4 w-4 text-primary" /> Stuck?
        </h3>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          {hints.slice(0, hintCount).map((hint) => (
            <li key={hint}>{hint}</li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          {hintCount < hints.length && (
            <Button variant="outline" size="sm" onClick={() => setHintCount(hintCount + 1)}>
              Show hint {hintCount + 1} of {hints.length}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setShowSolution(!showSolution)}>
            {showSolution ? "Hide solution" : "Show solution"}
          </Button>
        </div>
        {showSolution && solution}
      </div>
    </div>
  );
}
