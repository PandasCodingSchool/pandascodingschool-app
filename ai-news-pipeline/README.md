# AI News Pipeline

A local tool that collects the day's AI news from feeds and APIs, ranks it, extracts the source text, and fills a fixed markdown template so every post for pandascodingschool.com looks the same. You review the output and copy it into the website repo yourself. Nothing is hosted and nothing is published automatically.

## Quick start

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -e ".[dev]"

python -m pytest                   # 148 offline tests, no network needed
python -m ainews rank              # see today's ranked stories (needs internet)
python -m ainews run               # write output/<today>/
```

No API key is needed. The LLM step is optional and off by default.

## Daily workflow

1. `python -m ainews run`
2. Open `output/<date>/digest.md`. It lists every ranked story, its score breakdown, and flags.
3. Open the files in `output/<date>/posts/`. Each is a complete post in your format.
4. Fill in the `_TODO:` markers, especially **Our Take**. Rewrite **What Happened** in your own words if the digest says `rewrite_needed`.
5. Run `python -m ainews validate output/<date>` (add `--strict` to fail on leftover TODOs).
6. Copy the finished files into your Next.js content folder and push.

## Commands

| Command | What it does |
|---|---|
| `ainews run [--date D] [--limit N] [--no-llm] [--no-images] [--dry-run] [--pin URL]` | Full pipeline, writes `output/<date>/` (`--pin` is repeatable) |
| `ainews add URL [--type news\|incident] [--title TEXT] [--date D]` | Fetch one URL manually and add it to today's output without clearing existing files |
| `ainews collect [--grep TEXT]` | Fetch and list deduplicated items |
| `ainews rank [--limit N] [--grep TEXT]` | Show ranked tables for both the news and incident lanes |
| `ainews explain TEXT [--fixture FILE]` | Explain anchor clustering rules, lane/type, score parts, launch/breaking/audience gate, and keep decision |
| `ainews clusters [--fixture FILE]` | Print cluster health and the 10 largest clusters with size, domain count, and titles |
| `ainews render FILE [-o OUT]` | Render one JSON record (or a `work/*.json`) to markdown |
| `ainews validate DIR [--strict]` | Check generated posts. Exit code 1 on failure |
| `ainews social FOLDER [--no-images]` | Re-render `carousel.html` and `slide-1..3.png` from `slides.json` and check `caption.txt` |

Add `-v` for detailed logs and `--config-dir PATH` to use another config folder.

## What a run produces

```
output/2026-12-06/
├── digest.md          ranked stories, score parts (S R C M K), flags, errors
├── run.log
└── <slug>/            one coupled folder per kept topic (post + work + Instagram slides)
    ├── post.md        filled markdown article template
    ├── work.json      structured record, extracted text, facts, score breakdown
    ├── slides.json    editable 6-slide deck data
    ├── caption.txt    ready-to-edit Instagram caption
    ├── carousel.html  alternating dark/light editorial preview
    └── slide-1..6.png 1080×1350 Instagram carousel PNGs
```

Digest flags to watch:

- `launch`: official or watchlist vendor/product launch (`+20` bonus, bypasses `min_score`, sorted in score order alongside other stories).
- `breaking`: 3+ distinct domains (up to `breaking.max_domains`) sharing a distinctive anchor title token within `breaking.window_hours` (`+15` bonus, bypasses `min_score`).
- `incident`: routed to the incident lane based on the anchor item only (outages, disruptions, status pages); uses the incident template sections (`What Is Affected`, `Status and Cause`, `What Developers Should Do`).
- `manual`: added via `ainews add` or `ainews run --pin`.
- `cluster_warning`: a cluster exceeded `breaking.max_domains` and was split; `digest.md` always reports a top-level **Cluster health** summary (`largest cluster size`, `clusters of size 3+`), per-story cluster size/domain count, and a `Why not kept` column.
- `rewrite_needed`: "What Happened" has no LLM summary yet and renders `_TODO: rewrite in your own words. Source text is in work/<slug>.json._`.
- `has_todo`: human slots (`TL;DR`, `What Happened`, `Why It Matters`, `Our Take`) are still empty.
- `validate` also warns if `>=12` consecutive words from `work/<slug>.json` (`extracted_text`) appear in the post, or if `description` equals `excerpt` or `TL;DR` (`--strict` exits 1).
- `needs_review`: the LLM wrote a number that is not in the source text.
- `extraction_failed`: the page could not be read; facts come from the feed summary only.

If the best news score is below `run.weak_day_threshold` (default `55`), `ainews run` prints a warning and puts a weak-day banner with the top 5 runner-ups at the top of `digest.md`.

## How scoring works

```
score = 100 × (0.30·source + 0.20·recency + 0.20·coverage + 0.15·community + 0.15·keywords)
```

Each part is 0 to 1: **S**ource weight, **R**ecency (half-life decay `0.5 ** (age / 24h)` by default, or `linear`), **C**overage (independent sites reporting it), co**M**munity (Hacker News points and comments), **K**eywords (launch/developer words up with `*` prefix wildcard support, "webinar"/"sponsored" down, plus `audience.bonus` for developer/student relevance). On top of the base score, developer-focused stories receive `+10` points when a term from `audience.developer_terms` appears in the title (`+5` in the lead), while consumer-only stories matching `audience.consumer_terms` receive `-8` points. Anchor clustering (`dedupe.max_cluster_size`, never crossing lanes) prevents snowballing. Stories from `scope: general` feeds pass through the `audience` relevance gate (which also accepts watchlist vendors/products and `ai`/`artificial intelligence`/`llm`, and lets watchlist vendors override `exclude_terms` only with a developer term in the title). Stories under `min_score` are dropped unless flagged `launch` or `breaking`, and at most `max_posts_per_day` are kept in descending score order. Tune everything in `config/settings.yaml`.

Recency depends on when you run, so scores shift slightly between runs of the same day.

## Configuration

- `config/sources.yaml`: feeds and APIs, each with a `lane` (`news` or `incident`), `weight`, and optional `mode: front_page` for Hacker News.
- `config/settings.yaml`: scoring weights, `incidents` lane settings, `breaking` detection settings, `run.weak_day_threshold`, keyword lists, daily caps, tags, and LLM switch.
- `config/site_index.yaml`: your existing pages, used to add "Related" links by tag.
- `templates/news.md.j2`: the post template. If you change its front-matter keys, update `schemas/news-item.schema.json`, `validate.py` and the golden test `tests/fixtures/expected-ergo.md`.
- **Answer-first intro (`answer`) and `seoTitle`:**
  - `answer`: quoted YAML plain-text string (120–300 chars, no markdown, no links) built deterministically from the 2–4 most concrete extracted facts (numbers, dates, prices, limits, sizes, countries). If fewer than 2 concrete facts exist, it falls back to `TODO: write a 2-sentence answer from the facts below` and flags the post with `needs_edit`.
  - `seoTitle`: search-phrase title strictly `<= seo.title_max` (default `60`) that never ends with `"..."`, built from the entity name + a fact-supported intent word from `seo.intent_words` in `config/settings.yaml`. Three alternative titles are written to `work/<slug>.titles.txt`.
  - Editing intent words: edit `seo.intent_words` under `config/settings.yaml` (keys: `release`, `tool`, `research`, `incident`). An intent word is only chosen when extracted facts actually support it (e.g. `pricing` requires a price fact, `usage limits` requires a limit/quota fact).
  - Validator rules (`python -m ainews validate`):
    1. `answer` must exist, be 120–300 chars, and warn if it is a TODO (fail when `publish_ready=True`).
    2. Every number (prices, percentages, years, parameter counts like `95B`) in `answer`, `description`, and `seoTitle` must appear in the post's facts or body.
    3. `seoTitle` must be `<= seo.title_max`, never end with `"..."`, and contain the entity name.
    4. `description` must be 140–155 chars.
    5. Warns if the first body paragraph repeats `answer` verbatim.

**Before the first real run:** open each feed URL in `sources.yaml` in a browser. Vendors move feeds, and the Anthropic and Meta entries are marked `VERIFY`. A dead feed only logs an error; the run continues. Put your real contact email in `run.user_agent`.

## Optional LLM step

Off by default. To turn it on, set `llm.enabled: true` in `settings.yaml`.

- **Local (free):** install [Ollama](https://ollama.com), run `ollama pull qwen2.5:14b`, keep `provider: ollama`.
- **Hosted:** set `provider: openai_compatible`, `base_url`, `model`, and export `AINEWS_LLM_API_KEY`.

The model only sees the extracted source text and fills TL;DR, What Happened, Why It Matters and the short summary. Any number it writes that is absent from the source is flagged `needs_review`. If the model is unreachable the run still completes with fallbacks. **Our Take** is never generated.

## Instagram carousel

When `social.enabled: true` (the default), every kept post writes its article and 6-slide alternating dark/light Instagram carousel (`1080×1350`) together into `output/<date>/<slug>/`:

- `post.md` & `work.json`: the site article and extracted source/facts pack.
- `slides.json`: plain editable JSON (`layout_version: 2`) for the 6-slide editorial deck (dark `#121417` cover & closing takeaway + crisp `#F7F9FA` metric shock, 2×2 key-fact cards, old-vs-new contrast, and 4-card Builder Playbook).
- `caption.txt`: ready-to-edit Instagram caption with title, summary, up to 3 fact bullets, a `TODO` line for your take, CTA, article link, and deduplicated hashtags.
- `carousel.html`: standalone HTML preview styled with the Panda Coding School editorial palette and optional logo watermark.
- `slide-1.png` .. `slide-6.png`: rendered slide images.

PNG rendering uses **Playwright** as an optional dependency:

```bash
pip install -e ".[social]"
playwright install chromium
```

If Playwright is not installed (or `--no-images` is passed), `ainews run` still writes `slides.json`, `caption.txt`, and `carousel.html` without failing. After hand-editing `slides.json` or `caption.txt`, re-render and check caption limits with:

```bash
python -m ainews social output/<date>/social/<slug>
```

Edit colors, fonts, dimensions, handle, CTA, logo path, and hashtag limits under `social:` in `config/settings.yaml`.

## Scheduling (optional)

Run it once a day when your computer is on.

- **Mac/Linux (cron):** `crontab -e`, then `30 7 * * * /path/to/ai-news-pipeline/scripts/daily_run.sh >> /path/to/ai-news-pipeline/output/cron.log 2>&1`
- **Windows:** Task Scheduler, action `C:\path\.venv\Scripts\python.exe`, arguments `-m ainews run`, start in the project folder.
- **macOS launchd:** a plist with the same command works too.

`ainews run` exits with code 1 if no sources could be reached, so a scheduler can notice.

## Project layout

```
src/ainews/
  config.py      load and validate YAML        fetch.py     HTTP, retries, robots.txt, rate limit
  collectors/    rss, arxiv, hn, reddit        dedupe.py    URL normalization
  cluster.py     group same-story titles       score.py     ranking formula
  extract.py     page text (trafilatura)       facts.py     regex facts and table rows
  classify.py    item type and tags            related.py   internal links
  llm.py         optional model step           render.py    Jinja2 template
  validate.py    post and number checks        pipeline.py  wires it together
  digest.py      the daily digest              cli.py       commands
tests/           offline tests with saved fixtures
```

## Responsible use

The tool prefers feeds and APIs, checks `robots.txt` before reading any page, waits at least a second between requests to one site, and identifies itself. Posts contain short summaries, extracted facts and links to every source. Do not paste article text into posts, and check a site's terms before adding it to `sources.yaml`.
