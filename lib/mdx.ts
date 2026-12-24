import { compileMDX } from "next-mdx-remote/rsc";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrettyCode from "rehype-pretty-code";
import remarkGfm from "remark-gfm";
import { mdxComponents } from "@/components/mdx-components";
import type { TocHeading } from "@/components/table-of-contents";

/**
 * Normalize `# H1` headings inside markdown/MDX bodies to `## H2` outside
 * fenced code blocks so every page renders exactly one `<h1>` (the page title).
 */
export function normalizeMarkdownHeadings(source: string): string {
  const lines = source.split("\n");
  let inFence = false;
  return lines
    .map((line) => {
      const trimmed = line.trimStart();
      if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
        inFence = !inFence;
        return line;
      }
      if (!inFence && /^#\s+/.test(trimmed)) {
        return line.replace(/^(\s*)#\s+/, "$1## ");
      }
      return line;
    })
    .join("\n");
}

function slugifyHeading(raw: string, counts: Map<string, number>): string {
  const plain = raw
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");

  const base = plain || "section";
  const count = counts.get(base) ?? 0;
  counts.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}

export function extractTocHeadings(source: string): TocHeading[] {
  const normalized = normalizeMarkdownHeadings(source);
  const lines = normalized.split("\n");
  const counts = new Map<string, number>();
  const headings: TocHeading[] = [];
  let inFence = false;

  for (const line of lines) {
    const trimmed = line.trimStart();
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = trimmed.match(/^(#{2,3})\s+(.+?)\s*#*$/);
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const text = match[2]
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_~]/g, "")
      .trim();
    if (!text) continue;
    headings.push({
      id: slugifyHeading(text, counts),
      text,
      level,
    });
  }

  return headings;
}

export function parseReadingMinutes(readingTime: string): number {
  const match = readingTime.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : 0;
}

export async function renderMDX(source: string) {
  const normalizedSource = normalizeMarkdownHeadings(source);
  const { content } = await compileMDX({
    source: normalizedSource,
    components: mdxComponents,
    options: {
      parseFrontmatter: false,
      mdxOptions: {
        remarkPlugins: [remarkGfm],
        rehypePlugins: [
          rehypeSlug,
          [
            rehypePrettyCode,
            {
              theme: "github-dark-dimmed",
              keepBackground: true,
            },
          ],
          [
            rehypeAutolinkHeadings,
            {
              behavior: "wrap",
              properties: {
                className: ["anchor"],
              },
            },
          ],
        ],
      },
    },
  });

  return content;
}

/**
 * Split an MDX document near a target fraction (default 1/3) at a section
 * heading (`# ` or `## `) outside fenced code blocks so inline CTAs sit cleanly
 * between sections.
 */
export function splitMdxAtMidpoint(
  source: string,
  fraction = 1 / 3
): [string, string | null] {
  const lines = source.split("\n");
  if (lines.length < 40) return [source, null];

  const candidateIndices: number[] = [];
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trimStart();
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      inFence = !inFence;
      continue;
    }
    if (
      !inFence &&
      /^#{1,2}\s+/.test(trimmed) &&
      i > 8 &&
      i < lines.length - 10
    ) {
      candidateIndices.push(i);
    }
  }

  if (candidateIndices.length === 0) return [source, null];

  const target = Math.floor(lines.length * fraction);
  let bestIdx = candidateIndices[0];
  let bestDist = Math.abs(bestIdx - target);
  for (const idx of candidateIndices) {
    const dist = Math.abs(idx - target);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = idx;
    }
  }

  return [
    lines.slice(0, bestIdx).join("\n"),
    lines.slice(bestIdx).join("\n"),
  ];
}
