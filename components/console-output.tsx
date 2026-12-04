import { cn } from "@/lib/utils";
import type { LogEntry } from "@/lib/runner";

export function ConsoleOutput({ logs }: { logs: LogEntry[] }) {
  return (
    <pre className="max-h-64 overflow-auto whitespace-normal rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-5">
      {logs.map((entry, i) => (
        <div
          key={i}
          className={cn(
            "whitespace-pre-wrap break-words text-foreground [tab-size:4]",
            entry.level === "error" && "text-red-500",
            entry.level === "warn" && "text-yellow-600 dark:text-yellow-400"
          )}
        >
          {entry.text}
        </div>
      ))}
    </pre>
  );
}
