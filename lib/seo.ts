import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";

const SUFFIX = ` | ${siteConfig.name}`;
const MAX_TITLE_LEN = 60;

/**
 * Keep rendered <title> <= 60 chars.
 * Uses `seoTitle` if provided; drops the site suffix via `{ absolute }` when needed.
 */
export function buildPageTitle(
  rawTitle: string,
  seoTitle?: string
): Metadata["title"] {
  const candidate = (seoTitle || rawTitle).trim();
  if (candidate.length + SUFFIX.length <= MAX_TITLE_LEN) {
    return candidate;
  }
  if (candidate.length <= MAX_TITLE_LEN) {
    return { absolute: candidate };
  }
  const clipped = candidate.slice(0, MAX_TITLE_LEN - 3).trimEnd();
  return { absolute: `${clipped}...` };
}

/**
 * Return the full <title> string for og:title / twitter:title matching.
 */
export function getRenderedTitle(rawTitle: string, seoTitle?: string): string {
  const candidate = (seoTitle || rawTitle).trim();
  if (candidate.length + SUFFIX.length <= MAX_TITLE_LEN) {
    return `${candidate}${SUFFIX}`;
  }
  if (candidate.length <= MAX_TITLE_LEN) {
    return candidate;
  }
  return `${candidate.slice(0, MAX_TITLE_LEN - 3).trimEnd()}...`;
}

/**
 * Normalize meta descriptions into the 140-155 character target window where possible.
 */
export function fitMetaDescription(
  raw: string,
  fallbackContext?: string
): string {
  const clean = raw.replace(/\s+/g, " ").trim();
  if (clean.length >= 140 && clean.length <= 155) return clean;
  if (clean.length > 155) {
    const slice = clean.slice(0, 152);
    const lastSpace = slice.lastIndexOf(" ");
    return `${(lastSpace > 120 ? slice.slice(0, lastSpace) : slice).trimEnd()}...`;
  }
  if (clean.length < 120 && fallbackContext) {
    const combined = `${clean.replace(/\.$/, "")}. ${fallbackContext.trim()}`;
    if (combined.length <= 155) return combined;
    return fitMetaDescription(combined);
  }
  return clean;
}

/**
 * Prefer raster frontmatter images (.png/.jpg/.webp) for og:image;
 * fall back to a PNG opengraph-image route when missing or SVG.
 */
export function resolveOgImage(
  frontmatterImage: string | undefined,
  fallbackOgPath: string
): string {
  if (
    frontmatterImage &&
    /\.(png|jpe?g|webp)$/i.test(frontmatterImage.split("?")[0])
  ) {
    return frontmatterImage.startsWith("http")
      ? frontmatterImage
      : `${siteConfig.url}${frontmatterImage}`;
  }
  return fallbackOgPath.startsWith("http")
    ? fallbackOgPath
    : `${siteConfig.url}${fallbackOgPath}`;
}
