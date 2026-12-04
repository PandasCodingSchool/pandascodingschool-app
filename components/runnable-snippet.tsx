"use client";

import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeEditor } from "@/components/code-editor";
import { RunOutput } from "@/components/run-output";
import { useRunner } from "@/lib/runner/use-runner";
import { LANGUAGES, type Language } from "@/types";

export function RunnableSnippet({
  initialCode,
  language,
}: {
  initialCode: string;
  language: Language;
}) {
  const [code, setCode] = useState(initialCode);
  const { result, running, status, run, clear } = useRunner("article_run");
  const start = () => run(language, code);

  return (
    <div className="my-6 space-y-3">
      <div className="overflow-hidden rounded-xl border border-border">
        <div className="flex items-center justify-between border-b border-border bg-card px-3 py-2">
          <span className="text-xs font-medium text-muted-foreground">
            Try it · {LANGUAGES[language]}
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCode(initialCode);
                clear();
              }}
            >
              <RotateCcw /> Reset
            </Button>
            <Button size="sm" onClick={start} disabled={running}>
              <Play /> {running ? "Running..." : "Run"}
            </Button>
          </div>
        </div>
        <CodeEditor
          value={code}
          onChange={setCode}
          onRun={start}
          label="Editable example"
          language={language}
          height="h-72"
        />
      </div>
      {(result || status) && <RunOutput result={result} status={status} />}
    </div>
  );
}
