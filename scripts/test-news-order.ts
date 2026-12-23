import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const NEWS_HTML = path.join(process.cwd(), ".next", "server", "app", "news.html");

function main(): void {
  if (!fs.existsSync(NEWS_HTML)) {
    throw new Error("Missing .next/server/app/news.html — run `pnpm run build` first.");
  }

  const rawHtml = fs.readFileSync(NEWS_HTML, "utf-8");
  // Strip <script> blocks (RSC Flight payload) so we check only the rendered DOM order
  const html = rawHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  // Match card dates rendered on /news (e.g., "Dec 22, 2026", "Jan 22, 2026")
  const dateMatches = Array.from(
    html.matchAll(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},\s+\d{4}\b/g)
  ).map((m) => m[0]);

  assert.ok(dateMatches.length >= 2, `Expected >= 2 news dates in /news HTML, found ${dateMatches.length}`);

  const timestamps = dateMatches.map((d) => Date.parse(d));
  for (let i = 1; i < timestamps.length; i++) {
    assert.ok(
      timestamps[i - 1] >= timestamps[i],
      `/news is not in descending date order: "${dateMatches[i - 1]}" appeared before "${dateMatches[i]}"`
    );
  }

  console.log(`PASS: /news lists ${dateMatches.length} items in descending date order: ${dateMatches.join(" -> ")}`);
}

main();
