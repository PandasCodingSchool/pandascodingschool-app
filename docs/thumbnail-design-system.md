# Panda Coding School — Thumbnail Design System (`Panda Pixel Engineering`)

This document is the **permanent creative and technical standard** for all blog, tutorial, system design, comparison, and tool thumbnails on [pandascodingschool.com](https://pandascodingschool.com/).

Whenever a new technical article, tutorial, system design lesson, comparison, or educational guide is authored, apply this specification alongside [docs/thumbnail-generation-prompt.md](./thumbnail-generation-prompt.md) and [docs/thumbnail-concepts.md](./thumbnail-concepts.md).

---

## 1. Core Art Direction

Every thumbnail belongs to one cohesive **Panda Pixel Engineering** illustration universe: handcrafted, retro-inspired pixel art depicting real software engineering concepts through a recurring panda engineer.

**Tone:** Friendly, technically accurate, educational, playful, professional, recognizable, and handcrafted.

**Visual characteristics:**
- Crisp stepped pixel edges and chunky charcoal outlines
- Strong, readable silhouettes with clean pixel clusters
- Limited, disciplined color palette with deliberate pixel highlights
- Small block-shaped mechanical/engineering details and compact contact shadows
- Slightly elevated three-quarter or isometric engineering diorama perspective
- Strong separation between foreground subjects and warm paper background
- Readable at small card sizes (~`320 × 180` px) without visual clutter

---

## 2. Strict Color System (Golden Bamboo)

| Role | Token / Name | Hex |
| --- | --- | --- |
| Primary Background | Warm stationery paper | `#F5F4EF` |
| Primary Background Accent | Warm ivory | `#FFF9ED` |
| Mascot Fur | Panda white | `#FFFDF5` |
| Typography / Deep Ink | Primary charcoal | `#1A1916` |
| Outlines | Dark outline | `#17150E` |
| Brand Primary | Golden Bamboo | `#FFC94F` |
| Light Accent | Golden highlight | `#FFE28A` |
| Warm Dark Accent | Golden shadow | `#D99A22` |
| Ground / Shadow Accent | Warm shadow | `#D7BB87` |
| Secondary Accent | Engineering blue | `#3975E8` |
| Secondary Dark | Dark engineering blue | `#2455B8` |
| Secondary Light | Light blue | `#81B5FF` |
| Structural Neutral | Soft neutral gray | `#D9D6CC` |

### Technology-Specific Accents (Restrained, Max ~10% of Frame)
- **Docker:** Engineering blue (`#3975E8`)
- **Kubernetes:** Royal blue (`#2455B8`)
- **Terraform / OpenTofu:** Muted violet (`#7C68B8` / `#625499`)
- **Apache Kafka:** Charcoal (`#1A1916`) + golden envelopes (`#FFC94F`)
- **Linux:** Charcoal + Golden Bamboo yellow
- **Redis / Caching:** Restrained red (`#C94A4A`)
- **PostgreSQL / SQL:** Medium blue
- **Prometheus:** Restrained orange
- **Grafana:** Amber (`#D99A22`)
- **AI / Agents:** Restrained violet or engineering blue

### Visual Balance Target
- **50%** warm background & negative space
- **25%** charcoal & ivory
- **15%** Golden Bamboo highlights
- **10%** technology-specific accents

### Forbidden Styles
- Neon green backgrounds, heavy purple gradients, cyberpunk lighting, generic futuristic holograms, dark financial dashboards, rainbow palettes, oversaturated fills, heavy outer glow filters.

---

## 3. Permanent Panda Mascot

All technical thumbnails feature the same original pixel-art panda engineer (prioritizing the golden-scarf engineering mascot matching the reference thumbnails, supported by [design-references/thumbnails/panda-logo-reference.png](../design-references/thumbnails/panda-logo-reference.png)).

- Small black-and-white panda with a rounded, slightly oversized head
- Two rounded black ears, black eye patches, large expressive dark eyes with tiny white pixel highlights, small black nose
- Ivory-white face & belly (`#FFFDF5`), short chunky black arms & legs
- **Signature Golden Bamboo neckerchief/scarf** (`#FFC94F`), optional subtle peach cheeks
- Optional topic-relevant accessories only: engineering helmet, round glasses, developer headset, or small tool belt

**Mandatory action rule:** The panda must always be actively interacting with the technical subject (operating controls, loading containers, connecting cables, repairing a server, routing packets, organizing blocks)—never standing idly next to a pasted logo.

---

## 4. Background Rules

- Warm ivory stationery paper (`#F5F4EF` / `#FFF9ED`) with an ultra-subtle evenly spaced square dotted grid
- At most 2–3 small golden pixel sparkles and soft warm ground contact shadows (`#D7BB87`)
- **Never include:** mountains, forests, skylines, full rooms/offices, photographic scenery, heavy gradients, frames, borders, or watermarks

---

## 5. Composition & Layout

- **Aspect ratio:** `16:9` landscape (`1600 × 900` master PNG)
- **Scale budget:** Main engineering object `45–60%`, panda `20–30%`, supporting objects in remaining foreground area
- **Safe margin:** Keep ears, paws, emblems, and key details inside an `8–10%` inset margin from all edges
- **Default reading flow:**
  - **Left:** Panda engineer performing an action
  - **Center:** Primary engineering object / concept
  - **Right:** Supporting infrastructure / output
  - *(Comparison topics place the panda centrally between two balanced systems)*
- **Object cap:** 1 mascot, 1 dominant concept, 2–4 supporting objects, max 3 sparkles

---

## 6. Typography Rules

**Zero text inside thumbnail illustrations.**
Do not include titles, headings, captions, letters, fake code, terminal text, URLs, `"VS"` text, or watermarks. Website components render titles separately, keeping cards crisp on desktop and mobile.

---

## 7. File Structure, Optimization & Open Graph

```text
design-references/thumbnails/      # Approved private source references (git-tracked, not in public/)
public/images/thumbnails/blog/     # Blog thumbnails (e.g. docker-ai-series.webp)
public/images/thumbnails/system-design/
public/images/thumbnails/tools/
public/images/thumbnails/news/
public/images/og/                  # Optional 1200x630 social crops (never stretched)
```

### Target Dimensions & Sizes
- **Master archive:** `1600 × 900` PNG (stored in `design-references/thumbnails/masters/` or kept outside card delivery)
- **Primary website card asset:** `1200 × 675` WebP (quality `82–90`, target `< 150 KB`)
- **Responsive variants (generated via `scripts/optimize-thumbnail.ts` as needed):** `800 × 450` WebP, `480 × 270` WebP
- **Open Graph:** Separate `1200 × 630` social sharing image (via existing `/opengraph-image` branded routes or a non-stretched `1200 × 630` crop; keep source thumbnails text-free)

---

## 8. Article Frontmatter & Website Integration

```yaml
thumbnail: "/images/thumbnails/blog/docker-ai-series.webp"
thumbnailAlt: "Pixel-art panda engineer in a golden scarf loading a yellow container onto a blue Docker whale"
thumbnailWidth: 1200
thumbnailHeight: 675
```

- Existing `image` / `imageAlt` fields remain backward compatible (used for `og:image` and JSON-LD fallback).
- Articles without a `thumbnail` automatically fall back to `AnimatedBlogThumbnail` with zero broken cards.
- `<ArticleThumbnail />` (`components/article-thumbnail.tsx`) renders verified raster `thumbnail` assets across homepage cards, `/blog`, related article grids, and article headers, preserving subtle hover motion.

---

## 9. Validation & Quality Gate

Run automated validation after adding or updating any thumbnail:

```bash
npm run thumbnails:check
```

Checks performed by `scripts/validate-thumbnails.ts`:
1. Referenced `thumbnail` path exists under `public/`
2. Valid raster format (`.webp` / `.png`) and non-zero file size
3. Exact `16:9` aspect ratio and minimum dimensions (`>= 480px` wide)
4. Descriptive `thumbnailAlt` present whenever `thumbnail` is set
5. No duplicate `thumbnail` assignments across distinct published articles
6. Warnings (non-blocking) for WebP files exceeding `150 KB` or published articles still using programmatic fallback

Before approving any generated asset manually, confirm:
- Matches Docker/Kubernetes/Kafka references, Golden Bamboo palette, dotted stationery grid, zero embedded text, readable at `320px` wide, no cropped ears/objects, works on light and dark cards.
