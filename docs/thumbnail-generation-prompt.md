# Panda Coding School — Thumbnail Generation Prompt & Workflow

Use this prompt and 12-step pipeline whenever creating a thumbnail for a new or existing article on **Panda Coding School**. Follow all visual rules in [docs/thumbnail-design-system.md](./thumbnail-design-system.md) and topic metaphors in [docs/thumbnail-concepts.md](./thumbnail-concepts.md).

---

## 1. Master Image Generation Prompt Template

Replace every `{{VARIABLE}}` from a thorough read of the finished article:

```text
Create ONE premium, wide landscape 16:9 technical blog thumbnail for Panda Coding School.

Article topic: {{ARTICLE_TITLE}}
Core technical concept: {{CORE_CONCEPT}}
Visual metaphor: {{VISUAL_METAPHOR}}
Panda action: {{PANDA_ACTION}}
Main engineering object: {{PRIMARY_OBJECT}}
Supporting objects: {{SUPPORTING_OBJECTS}}
Technology accent color: {{ACCENT_COLOR}}

Use the attached approved Panda Coding School Docker, Kubernetes and Kafka thumbnails as visual style references, and the attached Panda Coding School logo as the brand identity reference.

Create a handcrafted retro pixel-art engineering diorama with crisp stepped pixel edges, chunky near-black outlines (#17150E), clean pixel clusters and a slightly elevated three-quarter isometric perspective.

Use warm ivory stationery paper (#F5F4EF / #FFF9ED), a very subtle beige dotted grid, golden bamboo yellow accents (#FFC94F / #FFE28A / #D99A22), deep charcoal outlines (#1A1916), warm contact shadows (#D7BB87) and restrained technology-specific colors (~10% accent).

Include the recurring original black-and-white panda engineer with round ears, expressive dark eyes with white pixel highlights, ivory fur (#FFFDF5), short black paws and a golden-yellow neckerchief.

The panda must be actively interacting with the main technical object.
Create a clear visual story that explains the article's engineering concept through recognizable physical objects and meaningful actions.

Use strong silhouettes, deliberate pixel highlights, simple geometric forms and balanced composition.
Make the illustration recognizable at 320 pixels wide.
Keep all important objects fully visible within the frame with generous breathing room and an 8-10% safe margin.

No text, no headings, no captions, no watermark, no article title, no fake code, no border, no collage, no photorealism, no generic 3D plastic rendering, no glossy gradients, no cyberpunk lighting, no cluttered background and no unnecessary objects.

Output a single finished 16:9 illustration.
```

---

## 2. Standard 12-Step Generation Workflow

1. **Read** the complete article or lesson.
2. **Identify** the single central technical concept.
3. **Select** the visual metaphor from [docs/thumbnail-concepts.md](./thumbnail-concepts.md) (or design a consistent physical engineering metaphor).
4. **Choose** the panda's meaningful action (and optional supporting accessory only if topic-relevant).
5. **Pick** the restrained technology accent color (`~10%` max).
6. **Load references** from `design-references/thumbnails/`:
   - `docker-reference.png`
   - `kubernetes-reference.png`
   - `kafka-reference.png`
   - `panda-logo-reference.png`
7. **Generate** a `1600 × 900` (16:9) illustration using an available image-generation model. If image generation is unavailable or references are missing, prepare the filled prompt and report the blocker—never substitute stock photos or unrelated graphics.
8. **Inspect** against the visual checklist in `docs/thumbnail-design-system.md` (especially: zero text, panda golden scarf, 8–10% safe margin, light/dark card contrast, clarity at `320px`).
9. **Regenerate** if lighting is neon/dark, text leaks into the art, objects clip edges, or mascot style drifts.
10. **Optimize** the master PNG into web variants:
    ```bash
    npm run thumbnails:optimize -- --input path/to/master.png --section blog --slug my-article-slug
    ```
    This outputs `1200×675`, `800×450`, and `480×270` WebP files in `public/images/thumbnails/<section>/` plus preserves or copies the `1600×900` master PNG.
11. **Update frontmatter** on the article:
    ```yaml
    thumbnail: "/images/thumbnails/blog/my-article-slug.webp"
    thumbnailAlt: "Descriptive alt text of the panda and engineering scene"
    thumbnailWidth: 1200
    thumbnailHeight: 675
    ```
12. **Verify** via `npm run thumbnails:check`, `npm run build`, `npm run seo:check`, and visually check homepage cards, `/blog`, related articles, article hero header, and OG previews.
