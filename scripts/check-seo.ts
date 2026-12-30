import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { SITE_URL, WWW_HOST } from "../lib/site-url";

const APP_OUT = path.join(process.cwd(), ".next", "server", "app");
const BRAND = "Panda Coding School";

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

/** Read a <meta> content by attribute name/value, in either attribute order. */
function getMeta(html: string, attr: "name" | "property", key: string): string | null {
  return (
    extractTagAttr(html, new RegExp(`<meta\\s+${attr}="${key}"\\s+content="([^"]*)"`, "i")) ||
    extractTagAttr(html, new RegExp(`<meta\\s+content="([^"]*)"\\s+${attr}="${key}"`, "i"))
  );
}

function getCanonical(html: string): string | null {
  return (
    extractTagAttr(html, /<link\s+rel="canonical"\s+href="([^"]*)"/i) ||
    extractTagAttr(html, /<link\s+href="([^"]*)"\s+rel="canonical"/i)
  );
}

function getJsonLdBlocks(html: string): { raw: string; data: unknown; error?: string }[] {
  const blocks: { raw: string; data: unknown; error?: string }[] = [];
  const re = /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    try {
      blocks.push({ raw: m[1], data: JSON.parse(m[1]) });
    } catch (err) {
      blocks.push({ raw: m[1], data: null, error: (err as Error).message });
    }
  }
  return blocks;
}

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === "object") {
    Object.values(value as Record<string, unknown>).forEach((v) => collectStrings(v, out));
  }
  return out;
}

function findByType(blocks: { data: unknown }[], type: string): Record<string, unknown>[] {
  return blocks
    .map((b) => b.data)
    .filter(
      (d): d is Record<string, unknown> =>
        !!d && typeof d === "object" && (d as Record<string, unknown>)["@type"] === type
    );
}

function checkHomepage(html: string, issues: string[]): void {
  const title = extractTagAttr(html, /<title[^>]*>([^<]*)<\/title>/i) ?? "";
  if (!title.startsWith(BRAND)) issues.push(`homepage title must start with "${BRAND}": "${title}"`);

  const desc = getMeta(html, "name", "description") ?? "";
  if (desc.length < 140 || desc.length > 155) {
    issues.push(`homepage description length ${desc.length} outside 140..155`);
  }
  const brandCount = desc.split(BRAND).length - 1;
  if (brandCount !== 1) issues.push(`homepage description must mention "${BRAND}" exactly once (found ${brandCount})`);

  const h1s = html.match(/<h1[\s>][\s\S]*?<\/h1>/gi) ?? [];
  if (h1s.length !== 1) {
    issues.push(`homepage must have exactly one <h1> (found ${h1s.length})`);
  } else {
    const text = decodeHtml(h1s[0].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    if (!text.includes(BRAND)) issues.push(`homepage <h1> must contain "${BRAND}": "${text}"`);
  }

  const homeCanonical = getCanonical(html);
  if (homeCanonical !== `${SITE_URL}/` && homeCanonical !== SITE_URL) {
    issues.push(`homepage canonical must be "${SITE_URL}/" (got "${homeCanonical}")`);
  }
  if (getMeta(html, "property", "og:type") !== "website") issues.push("homepage og:type must be website");
  if (getMeta(html, "property", "og:site_name") !== BRAND) issues.push(`homepage og:site_name must be "${BRAND}"`);

  const blocks = getJsonLdBlocks(html);
  blocks.forEach((b, i) => {
    if (b.error) issues.push(`JSON-LD block #${i + 1} is not valid JSON: ${b.error}`);
  });

  const orgs = findByType(blocks, "Organization");
  const sites = findByType(blocks, "WebSite");
  if (orgs.length !== 1) issues.push(`homepage must have exactly one Organization JSON-LD (found ${orgs.length})`);
  if (sites.length !== 1) issues.push(`homepage must have exactly one WebSite JSON-LD (found ${sites.length})`);

  const org = orgs[0];
  if (org) {
    if (org.name !== BRAND) issues.push(`Organization.name must be "${BRAND}"`);
    if (org.url !== SITE_URL) issues.push(`Organization.url must be "${SITE_URL}"`);
    const logo = org.logo as { url?: string; width?: number; height?: number } | string | undefined;
    const logoUrl = typeof logo === "string" ? logo : logo?.url;
    if (!logoUrl || !logoUrl.startsWith(`${SITE_URL}/`)) issues.push("Organization.logo must be an absolute URL on SITE_URL");
    if (typeof logo === "object") {
      if (!logo.width || !logo.height || logo.width !== logo.height || logo.width < 112) {
        issues.push("Organization.logo must be square and at least 112x112");
      }
    }
    if (!Array.isArray(org.sameAs) || org.sameAs.length === 0) issues.push("Organization.sameAs must be a non-empty array");
  }

  const site = sites[0];
  if (site) {
    if (site.name !== BRAND) issues.push(`WebSite.name must be "${BRAND}"`);
    if (site.url !== SITE_URL) issues.push(`WebSite.url must be "${SITE_URL}"`);
    const alt = site.alternateName;
    if (!Array.isArray(alt) || !alt.includes("Panda Coding") || !alt.includes(BRAND)) {
      issues.push('WebSite.alternateName must include "Panda Coding" and "Panda Coding School"');
    }
  }
}

function checkWww(html: string, issues: string[]): void {
  const canonical = getCanonical(html);
  const bad: string[] = [];
  if (canonical?.includes(WWW_HOST)) bad.push(`canonical (${canonical})`);
  for (const key of ["og:url", "og:image", "twitter:image"]) {
    const attr = key.startsWith("twitter") ? "name" : "property";
    const v = getMeta(html, attr, key);
    if (v?.includes(WWW_HOST)) bad.push(`${key} (${v})`);
  }
  for (const block of getJsonLdBlocks(html)) {
    if (collectStrings(block.data).some((s) => s.includes(WWW_HOST))) bad.push("JSON-LD url");
  }
  if (bad.length) issues.push(`contains "${WWW_HOST}" in: ${bad.join(", ")}`);
}

function checkSitemapAndRobots(failures: { route: string; issues: string[] }[]): void {
  const sitemapPath = path.join(APP_OUT, "sitemap.xml.body");
  const robotsPath = path.join(APP_OUT, "robots.txt.body");

  if (fs.existsSync(sitemapPath)) {
    const xml = fs.readFileSync(sitemapPath, "utf-8");
    const issues: string[] = [];
    if (xml.includes(WWW_HOST)) issues.push(`sitemap contains "${WWW_HOST}"`);
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const offHost = locs.filter((l) => !l.startsWith(`${SITE_URL}/`) && l !== SITE_URL);
    if (offHost.length) issues.push(`sitemap has ${offHost.length} <loc> not on ${SITE_URL}: ${offHost[0]}`);
    for (const requiredExplorerPath of [
      "/devops/architecture-explorer",
      "/devops/architecture-explorer/kubernetes-cluster",
      "/devops/architecture-explorer/docker-engine",
    ]) {
      if (!locs.includes(`${SITE_URL}${requiredExplorerPath}`)) {
        issues.push(`sitemap missing published Architecture Explorer route: ${requiredExplorerPath}`);
      }
    }
    if (issues.length) failures.push({ route: "/sitemap.xml", issues });
  } else {
    failures.push({ route: "/sitemap.xml", issues: ["sitemap.xml.body not found in build output"] });
  }

  if (fs.existsSync(robotsPath)) {
    const txt = fs.readFileSync(robotsPath, "utf-8");
    const issues: string[] = [];
    if (txt.includes(WWW_HOST)) issues.push(`robots.txt contains "${WWW_HOST}"`);
    if (!txt.split("\n").some((l) => l.trim() === `Sitemap: ${SITE_URL}/sitemap.xml`)) {
      issues.push(`robots.txt must contain "Sitemap: ${SITE_URL}/sitemap.xml"`);
    }
    if (issues.length) failures.push({ route: "/robots.txt", issues });
  } else {
    failures.push({ route: "/robots.txt", issues: ["robots.txt.body not found in build output"] });
  }
}

const MIN_INDEXABLE_BLOG_WORDS = 150;

function countBodyWords(content: string): number {
  const plain = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_~>|]/g, " ")
    .trim();
  return plain ? plain.split(/\s+/).length : 0;
}

function checkPlaceholderPosts(failures: { route: string; issues: string[] }[]): void {
  const blogDir = path.join(process.cwd(), "content", "blog");
  if (!fs.existsSync(blogDir)) return;

  const sitemapPath = path.join(APP_OUT, "sitemap.xml.body");
  const sitemapXml = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, "utf-8") : "";

  const files = fs.readdirSync(blogDir).filter((f) => f.endsWith(".mdx")).sort();
  for (const filename of files) {
    const slug = filename.replace(/\.mdx$/, "");
    const raw = fs.readFileSync(path.join(blogDir, filename), "utf-8");
    const { data, content } = matter(raw);
    const words = countBodyWords(content);
    const isComingSoon =
      typeof data.status === "string" && data.status.toLowerCase() === "coming-soon";
    const isThin = words < MIN_INDEXABLE_BLOG_WORDS;
    if (!isComingSoon && !isThin) continue;

    const reason = isComingSoon
      ? 'status is "coming-soon"'
      : `only ${words} body words (< ${MIN_INDEXABLE_BLOG_WORDS})`;
    const issues: string[] = [];
    const url = `${SITE_URL}/blog/${slug}`;
    if (sitemapXml.includes(`<loc>${url}</loc>`)) {
      issues.push(`placeholder/thin post (${reason}) must not be in sitemap.xml`);
    }

    const htmlPath = path.join(APP_OUT, "blog", `${slug}.html`);
    if (fs.existsSync(htmlPath)) {
      const html = fs.readFileSync(htmlPath, "utf-8");
      const robots = getMeta(html, "name", "robots") ?? "";
      if (!/noindex/i.test(robots)) {
        issues.push(`placeholder/thin post (${reason}) lacks robots noindex`);
      }
    }

    if (issues.length > 0) failures.push({ route: `/blog/${slug}`, issues });
  }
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
  const seenTitles = new Map<string, string>();
  const seenDescs = new Map<string, string>();

  for (const file of htmlFiles) {
    const rel = path.relative(APP_OUT, file);
    const route = rel === "index.html" ? "/" : `/${rel.replace(/\.html$/, "")}`;
    const html = fs.readFileSync(file, "utf-8");

    const title = extractTagAttr(html, /<title[^>]*>([^<]*)<\/title>/i);
    const desc = getMeta(html, "name", "description");
    const canonical = getCanonical(html);
    const ogImage = getMeta(html, "property", "og:image");
    const hasKeywords = /<meta\s+name="keywords"/i.test(html);
    const robotsMatches = html.match(/<meta\s+name="(?:robots|googlebot)"/gi) || [];
    const robotsContent = getMeta(html, "name", "robots") ?? "";
    const isNoindex = /noindex/i.test(robotsContent);

    const issues: string[] = [];
    if (!title) {
      issues.push("missing <title>");
    } else {
      if (title.length > 60) issues.push(`title too long (${title.length} > 60): "${title}"`);
      if (title.endsWith("...")) issues.push(`title is truncated with "...": "${title}"`);
      if (!isNoindex) {
        const prev = seenTitles.get(title);
        if (prev) issues.push(`duplicate <title> shared with ${prev}: "${title}"`);
        else seenTitles.set(title, route);
      }
    }

    if (!desc) {
      issues.push("missing meta description");
    } else {
      if (desc.endsWith("...")) issues.push(`description is truncated with "...": "${desc}"`);
      if (desc.length < 120 || desc.length > 160) {
        issues.push(`description length ${desc.length} outside 120..160`);
      }
      if (!isNoindex) {
        const prev = seenDescs.get(desc);
        if (prev) issues.push(`duplicate description shared with ${prev}`);
        else seenDescs.set(desc, route);
      }
    }

    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
    if (h1Count !== 1 && !isNoindex) {
      issues.push(`expected exactly 1 <h1> on indexable page (found ${h1Count})`);
    }

    for (const block of getJsonLdBlocks(html)) {
      if (block.error) {
        issues.push(`invalid JSON-LD block: ${block.error}`);
      } else if (block.raw.includes('"AggregateRating"')) {
        issues.push("synthetic AggregateRating JSON-LD found (use single Review/Rating)");
      }
    }

    if (!canonical) {
      issues.push("missing canonical link");
    } else if (!canonical.startsWith(SITE_URL)) {
      issues.push(`canonical not on ${SITE_URL}: ${canonical}`);
    }

    if (!ogImage) issues.push("missing og:image");
    if (!getMeta(html, "property", "og:site_name")) issues.push("missing og:site_name");
    if (hasKeywords) issues.push("meta keywords tag present");
    if (robotsMatches.length > 1) {
      issues.push(`duplicate robots/googlebot meta tags (${robotsMatches.length})`);
    }

    checkWww(html, issues);
    if (route === "/") checkHomepage(html, issues);

    if (issues.length > 0) failures.push({ route, issues });
  }

  checkSitemapAndRobots(failures);
  checkPlaceholderPosts(failures);

  console.log(`Checked ${htmlFiles.length} built HTML pages + sitemap.xml + robots.txt.`);
  if (failures.length > 0) {
    console.error(`\nSEO check failed on ${failures.length} page(s):`);
    for (const f of failures) {
      console.error(`- ${f.route}: ${f.issues.join("; ")}`);
    }
    process.exit(1);
  }

  console.log(
    "All checked pages passed SEO checks (title <= 60 and not truncated, description 120..160, canonical on apex host, og:image, og:site_name, no keywords, single robots, no www host, homepage brand + JSON-LD)."
  );
}

main();
