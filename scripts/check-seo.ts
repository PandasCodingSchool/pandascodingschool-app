import fs from "node:fs";
import path from "node:path";

const APP_OUT = path.join(process.cwd(), ".next", "server", "app");

function walkHtml(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkHtml(full));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      out.push(full);
    }
  }
  return out;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'");
}

function extractTagAttr(html: string, regex: RegExp): string | null {
  const m = html.match(regex);
  return m ? decodeHtml(m[1].trim()) : null;
}

function main(): void {
  if (!fs.existsSync(APP_OUT)) {
    console.error("Missing .next/server/app — run `pnpm run build` first.");
    process.exit(1);
  }

  const htmlFiles = walkHtml(APP_OUT)
    .filter((f) => {
      const rel = path.relative(APP_OUT, f);
      return rel !== "_not-found.html" && rel !== "_global-error.html";
    })
    .sort();

  const failures: { route: string; issues: string[] }[] = [];

  for (const file of htmlFiles) {
    const rel = path.relative(APP_OUT, file);
    const route =
      rel === "index.html" ? "/" : `/${rel.replace(/\.html$/, "")}`;
    const html = fs.readFileSync(file, "utf-8");

    const title = extractTagAttr(html, /<title[^>]*>([^<]*)<\/title>/i);
    const desc =
      extractTagAttr(
        html,
        /<meta\s+name="description"\s+content="([^"]*)"/i
      ) ||
      extractTagAttr(
        html,
        /<meta\s+content="([^"]*)"\s+name="description"/i
      );
    const canonical =
      extractTagAttr(
        html,
        /<link\s+rel="canonical"\s+href="([^"]*)"/i
      ) ||
      extractTagAttr(
        html,
        /<link\s+href="([^"]*)"\s+rel="canonical"/i
      );
    const ogImage =
      extractTagAttr(
        html,
        /<meta\s+property="og:image"\s+content="([^"]*)"/i
      ) ||
      extractTagAttr(
        html,
        /<meta\s+content="([^"]*)"\s+property="og:image"/i
      );
    const hasKeywords = /<meta\s+name="keywords"/i.test(html);
    const robotsMatches = html.match(/<meta\s+name="(?:robots|googlebot)"/gi) || [];

    const issues: string[] = [];
    if (!title) {
      issues.push("missing <title>");
    } else {
      if (title.length > 60) {
        issues.push(`title too long (${title.length} > 60): "${title}"`);
      }
      if (title.endsWith("...")) {
        issues.push(`title is truncated with "...": "${title}"`);
      }
    }

    if (!desc) {
      issues.push("missing meta description");
    } else if (desc.length < 120 || desc.length > 160) {
      issues.push(`description length ${desc.length} outside 120..160`);
    }

    if (!canonical) {
      issues.push("missing canonical link");
    }

    if (!ogImage) {
      issues.push("missing og:image");
    }

    if (hasKeywords) {
      issues.push("meta keywords tag present");
    }

    if (robotsMatches.length > 1) {
      issues.push(`duplicate robots/googlebot meta tags (${robotsMatches.length})`);
    }

    if (issues.length > 0) {
      failures.push({ route, issues });
    }
  }

  console.log(`Checked ${htmlFiles.length} built HTML pages.`);
  if (failures.length > 0) {
    console.error(`\nSEO check failed on ${failures.length} page(s):`);
    for (const f of failures) {
      console.error(`- ${f.route}: ${f.issues.join("; ")}`);
    }
    process.exit(1);
  }

  console.log("All checked pages passed SEO checks (title <= 60, description 120..160, canonical, og:image, no keywords, single robots).");
}

main();
