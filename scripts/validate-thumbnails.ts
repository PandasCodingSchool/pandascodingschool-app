import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import sharp from "sharp";

const ROOT = process.cwd();
const CONTENT_SECTIONS = [
  { dir: "blog", label: "Blog" },
  { dir: "system-design", label: "System Design" },
  { dir: "tools", label: "Tools" },
  { dir: "news", label: "News" },
] as const;

const TARGET_RATIO = 16 / 9;
const RATIO_TOLERANCE = 0.03;
const MAX_RECOMMENDED_WEBP_BYTES = 150 * 1024;
const ALLOWED_FORMATS = new Set(["webp", "png", "jpeg"]);

async function main(): Promise<void> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenThumbnails = new Map<string, string>();
  let configuredCount = 0;
  let publishedBlogSdCount = 0;
  let missingThumbCount = 0;

  for (const section of CONTENT_SECTIONS) {
    const dirPath = path.join(ROOT, "content", section.dir);
    if (!fs.existsSync(dirPath)) continue;

    const files = fs
      .readdirSync(dirPath)
      .filter((f) => f.endsWith(".mdx") || f.endsWith(".md"))
      .sort();

    for (const filename of files) {
      const filePath = path.join(dirPath, filename);
      const { data } = matter(fs.readFileSync(filePath, "utf-8"));
      const slug = filename.replace(/\.(mdx|md)$/, "");
      const docLabel = `${section.dir}/${slug}`;
      const isDraft = Boolean(data.draft) || data.status === "draft" || data.status === "coming-soon";

      if (!isDraft && (section.dir === "blog" || section.dir === "system-design")) {
        publishedBlogSdCount += 1;
        if (!data.thumbnail) missingThumbCount += 1;
      }

      if (!data.thumbnail) continue;
      configuredCount += 1;

      if (typeof data.thumbnail !== "string" || !data.thumbnail.startsWith("/")) {
        errors.push(`${docLabel}: thumbnail must be a root-relative path starting with "/"`);
        continue;
      }

      const prevOwner = seenThumbnails.get(data.thumbnail);
      if (prevOwner) {
        errors.push(`${docLabel}: duplicate thumbnail "${data.thumbnail}" already assigned to ${prevOwner}`);
      } else {
        seenThumbnails.set(data.thumbnail, docLabel);
      }

      if (typeof data.thumbnailAlt !== "string" || data.thumbnailAlt.trim().length < 12) {
        errors.push(`${docLabel}: missing or overly short thumbnailAlt (minimum 12 characters)`);
      }

      const assetPath = path.join(ROOT, "public", data.thumbnail.replace(/^\/+/, ""));
      if (!fs.existsSync(assetPath)) {
        errors.push(`${docLabel}: thumbnail file not found at public${data.thumbnail}`);
        continue;
      }

      const stat = fs.statSync(assetPath);
      if (stat.size === 0) {
        errors.push(`${docLabel}: thumbnail file is empty (${data.thumbnail})`);
        continue;
      }

      let meta: sharp.Metadata;
      try {
        meta = await sharp(assetPath).metadata();
      } catch (err) {
        errors.push(`${docLabel}: unreadable image "${data.thumbnail}" (${(err as Error).message})`);
        continue;
      }

      if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) {
        errors.push(`${docLabel}: unsupported format "${meta.format}" for ${data.thumbnail}`);
      }

      if (!meta.width || !meta.height) {
        errors.push(`${docLabel}: could not read dimensions for ${data.thumbnail}`);
        continue;
      }

      if (meta.width < 480) {
        errors.push(`${docLabel}: width ${meta.width}px is below 480px minimum (${data.thumbnail})`);
      }

      const ratio = meta.width / meta.height;
      if (Math.abs(ratio - TARGET_RATIO) > RATIO_TOLERANCE) {
        errors.push(
          `${docLabel}: expected 16:9 aspect ratio (${TARGET_RATIO.toFixed(2)}), got ${meta.width}x${meta.height} (${ratio.toFixed(2)})`
        );
      }

      if (typeof data.thumbnailWidth === "number" && data.thumbnailWidth !== meta.width) {
        errors.push(
          `${docLabel}: frontmatter thumbnailWidth (${data.thumbnailWidth}) does not match actual width (${meta.width})`
        );
      }
      if (typeof data.thumbnailHeight === "number" && data.thumbnailHeight !== meta.height) {
        errors.push(
          `${docLabel}: frontmatter thumbnailHeight (${data.thumbnailHeight}) does not match actual height (${meta.height})`
        );
      }

      if (meta.format === "webp" && stat.size > MAX_RECOMMENDED_WEBP_BYTES) {
        warnings.push(
          `${docLabel}: WebP thumbnail size ${(stat.size / 1024).toFixed(1)} KB exceeds 150 KB target`
        );
      }
    }
  }

  if (missingThumbCount > 0) {
    warnings.push(
      `${missingThumbCount}/${publishedBlogSdCount} published blog & system-design articles do not yet have dedicated 16:9 thumbnail metadata (using AnimatedBlogThumbnail fallback)`
    );
  }

  console.log(
    `Checked thumbnails across content/: ${configuredCount} configured thumbnail(s), ${warnings.length} warning(s), ${errors.length} error(s).`
  );
  for (const w of warnings) {
    console.warn(`WARN: ${w}`);
  }

  if (errors.length > 0) {
    for (const e of errors) {
      console.error(`FAIL: ${e}`);
    }
    process.exit(1);
  }

  console.log("PASS: All configured article thumbnails passed validation.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
