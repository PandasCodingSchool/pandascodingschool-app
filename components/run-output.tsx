import { ConsoleOutput } from "@/components/console-output";
import type { RunResult } from "@/lib/runner";

export function RunOutput({
  result,
  status,
}: {
  result: RunResult | null;
  status: string;
}) {
  return (
    <div aria-live="polite" className="space-y-2">
      {status && <p className="text-sm text-muted-foreground">{status}</p>}
      {result?.logs.length ? <ConsoleOutput logs={result.logs} /> : null}
      {result?.error && (
        <p className="whitespace-pre-wrap rounded-lg border border-red-500/30 bg-red-500/5 p-3 font-mono text-xs text-red-500">
          {result.error}
        </p>
      )}
      {result && !result.logs.length && !result.error && (
        <p className="text-sm text-muted-foreground">Finished with no output.</p>
      )}
    </div>
  );
}
