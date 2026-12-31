import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && idx + 1 < process.argv.length ? process.argv[idx + 1] : undefined;
}

const VALID_SECTIONS = new Set(["blog", "system-design", "tools", "news"]);

async function main(): Promise<void> {
  const input = getArg("--input");
  const section = getArg("--section") || "blog";
  const slug = getArg("--slug");
  const emitVariants = process.argv.includes("--variants");

  if (!input || !slug) {
    console.error(
      "Usage: npm run thumbnails:optimize -- --input <source.png> --section <blog|system-design|tools|news> --slug <article-slug> [--variants]"
    );
    process.exit(1);
  }

  if (!VALID_SECTIONS.has(section)) {
    console.error(`Invalid --section "${section}". Use one of: blog, system-design, tools, news.`);
    process.exit(1);
  }

  const root = process.cwd();
  const srcPath = path.isAbsolute(input) ? input : path.join(root, input);
  if (!fs.existsSync(srcPath)) {
    console.error(`Input file not found: ${srcPath}`);
    process.exit(1);
  }

  const masterDir = path.join(root, "design-references", "thumbnails", "masters");
  const outDir = path.join(root, "public", "images", "thumbnails", section);
  fs.mkdirSync(masterDir, { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });

  const masterPath = path.join(masterDir, `${slug}.png`);
  await sharp(srcPath)
    .resize(1600, 900, { fit: "cover", position: "centre", kernel: sharp.kernel.nearest })
    .png()
    .toFile(masterPath);

  const largePath = path.join(outDir, `${slug}.webp`);
  await sharp(masterPath)
    .resize(1200, 675, { kernel: sharp.kernel.lanczos3 })
    .webp({ quality: 86, effort: 6 })
    .toFile(largePath);

  console.log(`Master 1600x900 PNG: ${path.relative(root, masterPath)}`);
  console.log(
    `Primary 1200x675 WebP: ${path.relative(root, largePath)} (${(
      fs.statSync(largePath).size / 1024
    ).toFixed(1)} KB)`
  );

  if (emitVariants) {
    for (const [w, h] of [
      [800, 450],
      [480, 270],
    ] as const) {
      const variantPath = path.join(outDir, `${slug}-${w}x${h}.webp`);
      await sharp(masterPath)
        .resize(w, h, { kernel: sharp.kernel.lanczos3 })
        .webp({ quality: 85, effort: 6 })
        .toFile(variantPath);
      console.log(
        `Variant ${w}x${h} WebP: ${path.relative(root, variantPath)} (${(
          fs.statSync(variantPath).size / 1024
        ).toFixed(1)} KB)`
      );
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
