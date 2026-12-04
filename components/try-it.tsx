import fs from "fs";
import path from "path";
import { RunnableSnippet } from "@/components/runnable-snippet";
import type { Language } from "@/types";

const SNIPPETS_DIR = path.join(process.cwd(), "content/snippets");

const extensions: Record<string, Language> = {
  ".js": "javascript",
  ".ts": "typescript",
  ".py": "python",
  ".sql": "sql",
};

/** Editable, runnable example for MDX articles: <TryIt snippet="name.ts" /> */
export function TryIt({ snippet }: { snippet: string }) {
  const file = path.basename(snippet);
  const language = extensions[path.extname(file)];
  if (!language) throw new Error(`Unsupported snippet type: ${snippet}`);
  const code = fs.readFileSync(path.join(SNIPPETS_DIR, file), "utf-8");

  return <RunnableSnippet initialCode={code.trimEnd()} language={language} />;
}
