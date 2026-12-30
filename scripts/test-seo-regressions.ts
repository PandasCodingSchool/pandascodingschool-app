import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const ROOT = process.cwd();
const BLOG_DIR = path.join(ROOT, "content", "blog");
const NEWS_DIR = path.join(ROOT, "content", "news");
const TOOLS_DIR = path.join(ROOT, "content", "tools");
const SD_DIR = path.join(ROOT, "content", "system-design");
const CHALLENGES_DIR = path.join(ROOT, "content", "challenges");
const ARCH_DIR = path.join(ROOT, "data", "architectures");
const APP_OUT = path.join(ROOT, ".next", "server", "app");

function stripScripts(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"');
}

function getPublishedBlogSlugs(): Set<string> {
  const out = new Set<string>();
  for (const f of fs.readdirSync(BLOG_DIR).filter((x) => x.endsWith(".mdx"))) {
    const slug = f.replace(/\.mdx$/, "");
    const { data, content } = matter(fs.readFileSync(path.join(BLOG_DIR, f), "utf-8"));
    const words = content.replace(/```[\s\S]*?```/g, " ").trim().split(/\s+/).filter(Boolean).length;
    if (!data.draft && data.status !== "coming-soon" && words >= 150) {
      out.add(slug);
    }
  }
  return out;
}

function getPublishedNews(): { slug: string; content: string; faqs?: { question: string; answer: string }[] }[] {
  const items: { slug: string; content: string; faqs?: { question: string; answer: string }[] }[] = [];
  for (const f of fs.readdirSync(NEWS_DIR).filter((x) => x.endsWith(".md"))) {
    const slug = f.replace(/\.md$/, "");
    const { data, content } = matter(fs.readFileSync(path.join(NEWS_DIR, f), "utf-8"));
    if (!data.draft) {
      items.push({ slug, content, faqs: Array.isArray(data.faqs) ? data.faqs : undefined });
    }
  }
  return items;
}

function getPublishedTools(): { slug: string; content: string; categorySlug: string }[] {
  const items: { slug: string; content: string; categorySlug: string }[] = [];
  for (const f of fs.readdirSync(TOOLS_DIR).filter((x) => x.endsWith(".mdx"))) {
    const slug = f.replace(/\.mdx$/, "");
    const { data, content } = matter(fs.readFileSync(path.join(TOOLS_DIR, f), "utf-8"));
    if (data.status !== "draft") {
      const cat = String(data.category || "AI Tools").toLowerCase().replace(/\s+/g, "-");
      items.push({ slug, content, categorySlug: cat });
    }
  }
  return items;
}

// 1. Verify draft guards exist in lib/content.ts for blog, news, and tools
const contentTs = fs.readFileSync(path.join(ROOT, "lib", "content.ts"), "utf-8");
assert.match(contentTs, /export function getNewsPost[\s\S]*?if \(data\.draft\) return null/, "getNewsPost must reject draft news posts");
assert.match(contentTs, /export function getBlogPost[\s\S]*?if \(data\.draft\) return null/, "getBlogPost must reject draft blog posts");
assert.match(contentTs, /export function getTool[\s\S]*?if \(data\.status === "draft" \|\| data\.draft\) return null/, "getTool must reject draft tool posts");

// 2. Internal markdown link integrity across published content
const validBlogSlugs = getPublishedBlogSlugs();
const publishedNews = getPublishedNews();
const validNewsSlugs = new Set(publishedNews.map((n) => n.slug));
const publishedTools = getPublishedTools();
const validToolSlugs = new Set(publishedTools.map((t) => t.slug));
const validSdSlugs = new Set(
  fs.readdirSync(SD_DIR).filter((x) => x.endsWith(".mdx")).map((x) => x.replace(/\.mdx$/, ""))
);
const validChallengeSlugs = new Set(
  fs.readdirSync(CHALLENGES_DIR).filter((x) => x.endsWith(".mdx")).map((x) => x.replace(/\.mdx$/, ""))
);
const validArchSlugs = new Set(
  fs.readdirSync(ARCH_DIR).filter((x) => x.endsWith(".json")).map((x) => x.replace(/\.json$/, ""))
);

const staticRoutes = new Set([
  "/",
  "/blog",
  "/news",
  "/tools",
  "/tools/cursor-vs-windsurf",
  "/system-design",
  "/challenges",
  "/devops/architecture-explorer",
  "/about",
  "/newsletter",
  "/privacy",
  "/resources",
]);

function checkInternalLinks(sourceLabel: string, markdown: string): void {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, "");
  const matches = withoutCode.matchAll(/\[[^\]]+\]\((\/[a-zA-Z0-9\-_/]+)(?:#[^)]*)?\)/g);
  for (const m of matches) {
    const href = m[1];
    if (staticRoutes.has(href)) continue;
    if (href.startsWith("/blog/") && validBlogSlugs.has(href.slice(6))) continue;
    if (href.startsWith("/news/") && validNewsSlugs.has(href.slice(6))) continue;
    if (href.startsWith("/tools/") && validToolSlugs.has(href.slice(7))) continue;
    if (href.startsWith("/system-design/") && validSdSlugs.has(href.slice(15))) continue;
    if (href.startsWith("/challenges/") && validChallengeSlugs.has(href.slice(12))) continue;
    if (href.startsWith("/devops/architecture-explorer/") && validArchSlugs.has(href.slice(30))) continue;
    throw new Error(`Broken or unpublished internal link in ${sourceLabel}: ${href}`);
  }
}

for (const slug of validBlogSlugs) {
  const raw = fs.readFileSync(path.join(BLOG_DIR, `${slug}.mdx`), "utf-8");
  checkInternalLinks(`blog/${slug}`, matter(raw).content);
}
for (const item of publishedNews) checkInternalLinks(`news/${item.slug}`, item.content);
for (const item of publishedTools) checkInternalLinks(`tools/${item.slug}`, item.content);
for (const slug of validSdSlugs) {
  const raw = fs.readFileSync(path.join(SD_DIR, `${slug}.mdx`), "utf-8");
  checkInternalLinks(`system-design/${slug}`, matter(raw).content);
}

// 3. Built output assertions
assert.ok(fs.existsSync(APP_OUT), "Missing .next/server/app — run pnpm run build first");

const sitemapXml = fs.readFileSync(path.join(APP_OUT, "sitemap.xml.body"), "utf-8");
for (const requiredPath of [
  "/devops/architecture-explorer",
  "/devops/architecture-explorer/kubernetes-cluster",
  "/devops/architecture-explorer/docker-engine",
  "/tools/category/ai-coding",
]) {
  assert.ok(sitemapXml.includes(`<loc>https://pandascodingschool.com${requiredPath}</loc>`), `sitemap.xml missing ${requiredPath}`);
}

for (const slug of ["kubernetes-cluster", "docker-engine"]) {
  const html = fs.readFileSync(path.join(APP_OUT, "devops", "architecture-explorer", `${slug}.html`), "utf-8");
  assert.match(html, /<h1[\s>]/i, `${slug} must render SSR <h1>`);
  assert.match(html, /"LearningResource"/, `${slug} must include LearningResource JSON-LD`);
  assert.match(html, /"BreadcrumbList"/, `${slug} must include BreadcrumbList JSON-LD`);
  assert.match(html, /"FAQPage"/, `${slug} must include FAQPage JSON-LD`);
  assert.match(html, /Static Architecture Summary/, `${slug} must include SSR static summary`);
}

for (const post of publishedNews) {
  if (!post.faqs || post.faqs.length === 0) continue;
  const html = fs.readFileSync(path.join(APP_OUT, "news", `${post.slug}.html`), "utf-8");
  assert.match(html, /"FAQPage"/, `news/${post.slug} missing FAQPage JSON-LD`);
  const visible = stripScripts(html);
  const qPrefix = post.faqs[0].question.slice(0, 24);
  assert.ok(
    visible.includes(qPrefix),
    `news/${post.slug} emits FAQPage JSON-LD but question "${qPrefix}..." is not visible in DOM HTML`
  );
}

// Thin tool categories must be noindex & excluded from sitemap
const catCounts = new Map<string, number>();
for (const t of publishedTools) catCounts.set(t.categorySlug, (catCounts.get(t.categorySlug) ?? 0) + 1);
for (const [cat, count] of catCounts) {
  const html = fs.readFileSync(path.join(APP_OUT, "tools", "category", `${cat}.html`), "utf-8");
  if (count < 2) {
    assert.match(html, /noindex/i, `/tools/category/${cat} (${count} tool) should be noindex`);
    assert.ok(!sitemapXml.includes(`/tools/category/${cat}`), `/tools/category/${cat} should not be in sitemap`);
  } else {
    assert.doesNotMatch(html, /noindex/i, `/tools/category/${cat} (${count} tools) should be indexable`);
  }
}

console.log(
  `PASS: Draft guards, internal links (${validBlogSlugs.size} blogs, ${publishedNews.length} news, ${publishedTools.length} tools, ${validSdSlugs.size} lessons), Explorer SSR + JSON-LD, News visible FAQs, and thin-category noindex verified.`
);
