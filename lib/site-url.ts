/**
 * Single source of truth for the canonical site origin.
 *
 * - Apex host only (no "www"), https, no trailing slash.
 * - This file must stay dependency-free (no "@/..." imports) because it is
 *   imported by next.config.ts and by standalone scripts (scripts/*.ts).
 * - Every canonical, og:url, sitemap, robots and JSON-LD URL is built from here.
 */
export const SITE_HOST = "pandascodingschool.com";
export const SITE_URL = `https://${SITE_HOST}`;

/** Non-canonical host that must permanently redirect to SITE_URL. */
export const WWW_HOST = `www.${SITE_HOST}`;
