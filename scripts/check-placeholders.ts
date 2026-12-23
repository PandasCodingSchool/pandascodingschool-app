import fs from "node:fs";
import path from "node:path";

const TARGETS = [
  "data/authors.ts",
  "app/about/page.tsx",
  "app/editorial-policy/page.tsx",
  "app/contact/page.tsx",
];

const CONTENT_DIRS = ["content/tools", "content/challenges"];

const PLACEHOLDER_REGEX = /TODO[:\-\s]|TODO-your-handle|TODO-contact@/i;

function scanFile(relPath: string): { file: string; line: number; text: string }[] {
  const full = path.join(process.cwd(), relPath);
  if (!fs.existsSync(full)) return [];
  const lines = fs.readFileSync(full, "utf-8").split("\n");
  const hits: { file: string; line: number; text: string }[] = [];
  lines.forEach((line, idx) => {
    // Ignore comments that only document the check itself
    if (PLACEHOLDER_REGEX.test(line)) {
      hits.push({
        file: relPath,
        line: idx + 1,
        text: line.trim(),
      });
    }
  });
  return hits;
}

function main(): void {
  const allHits: { file: string; line: number; text: string }[] = [];

  for (const target of TARGETS) {
    allHits.push(...scanFile(target));
  }

  for (const dir of CONTENT_DIRS) {
    const fullDir = path.join(process.cwd(), dir);
    if (!fs.existsSync(fullDir)) continue;
    for (const entry of fs.readdirSync(fullDir)) {
      if (entry.endsWith(".md") || entry.endsWith(".mdx")) {
        const rel = path.join(dir, entry);
        allHits.push(...scanFile(rel));
        if (dir === "content/tools") {
          const raw = fs.readFileSync(path.join(fullDir, entry), "utf-8");
          const isDraft = /^status:\s*["']?draft["']?/m.test(raw) || /^draft:\s*true/m.test(raw);
          if (!isDraft) {
            if (!/^lastReviewed:/m.test(raw)) {
              allHits.push({
                file: rel,
                line: 1,
                text: "TODO: missing lastReviewed date in frontmatter",
              });
            }
            if (!/^pricingCheckedOn:/m.test(raw)) {
              allHits.push({
                file: rel,
                line: 1,
                text: "TODO: missing pricingCheckedOn date in frontmatter",
              });
            }
          }
        }
      }
    }
  }

  if (allHits.length > 0) {
    console.error(
      `\nProduction placeholder check FAILED: found ${allHits.length} unresolved TODO placeholder(s):\n`
    );
    for (const hit of allHits) {
      console.error(`  - ${hit.file}:${hit.line} -> ${hit.text}`);
    }
    console.error(
      "\nReplace all TODO placeholders with real information before deploying to production.\n"
    );
    process.exit(1);
  }

  console.log("Placeholder check passed: no unresolved TODO placeholders found.");
}

main();
