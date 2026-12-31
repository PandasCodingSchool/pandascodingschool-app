<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Permanent Thumbnail Design Standard (Panda Pixel Engineering)

Whenever creating or updating a blog article, technical tutorial, system design lesson, comparison, or tool review:

- Follow the permanent **Panda Pixel Engineering** illustration, Golden Bamboo color, mascot, background, composition, no-text, and optimization rules in:
  - `docs/thumbnail-design-system.md`
  - `docs/thumbnail-generation-prompt.md`
  - `docs/thumbnail-concepts.md`
- Load the approved private references from `design-references/thumbnails/` before generating new thumbnail art; do not expose `design-references/` publicly.
- Save web-optimized 16:9 thumbnails under `public/images/thumbnails/<section>/<slug>.webp` (`1200x675` WebP, `<150 KB`) and set frontmatter `thumbnail`, `thumbnailAlt`, `thumbnailWidth: 1200`, and `thumbnailHeight: 675`.
- Never embed titles, captions, or fake code inside thumbnail illustrations, and never modify author metadata rules automatically.
- Run `npm run thumbnails:check` after adding or changing thumbnail assets or metadata.

