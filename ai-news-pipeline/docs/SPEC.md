# Specification: AI News Pipeline

Version 1.0 · Owner: Panda Coding School · Target site: https://pandascodingschool.com (Next.js)

## 1. Goal

Every day, collect AI news from trusted sources, pick the items that matter, and produce uniform markdown posts that the site owner can review and publish. The owner cannot write news daily, so the tool does the collecting, ranking, text extraction and formatting. A human reviews and publishes.

## 2. Scope

**In scope**
- Fetch items from RSS/Atom feeds and a few JSON APIs.
- Deduplicate and rank items.
- Extract clean article text from each top item's page.
- Pull key facts out of the text with pattern matching.
- Fill the markdown template with the data.
- Optionally use an LLM to fill the TODO-capable slots.
- Write results to a local `output/<date>/` folder.

**Out of scope (do not build)**
- Hosting, web servers, databases, or user accounts.
- Auto-publishing or pushing to the website repo.
- Scraping sites that forbid it, or bypassing paywalls or logins.
- Copying article text into posts verbatim.

## 3. Users and run mode

One user, running locally on their own computer (Windows, Mac or Linux) from the command line, once a day, by hand or via a local scheduler (Task Scheduler, cron, launchd). Runtime budget: under 5 minutes without an LLM.

## 4. Functional requirements

### FR1 Collect
- Read `config/sources.yaml`. Supported source types: `rss`, `hn` (Hacker News Algolia API, `mode: search | front_page`), `arxiv` (RSS), `reddit` (public JSON, optional). Each source specifies `lane: news | incident` (default `news`).
- Keep only items published within `lookback_hours` (default 36).
- Each collected item has: title, url, source name, source weight, lane, published time (UTC), raw summary, and community score if available.
- A failing source must not stop the run. Log the error and continue.
- Send a descriptive `User-Agent`, honor `robots.txt` for non-feed page fetches, wait at least 1 second between requests to the same host, and honour HTTP 429 `Retry-After` (capped at 30 s) for one extra retry.

### FR2 Deduplicate and cluster
- Normalize URLs (strip tracking params, fragments, trailing slashes) and drop exact duplicates.
- Cluster near-duplicate titles deterministically with union-find using either (a) token-set similarity (threshold in settings) or (b) shared distinctive tokens (`len >= 5`, not stopword/vendor, appearing in at most `dedupe.rare_token_max_titles` titles) within `dedupe.cluster_window_hours`, guarded against merging different watchlist vendors/products. Repeated status-page notices from the same provider matching the same normalized pattern also collapse into one story. One cluster is one story; all member URLs become that story's `sources`.

### FR3 Score
Score each story from 0 to 100 using weights in `config/settings.yaml`:
- Source weight (official lab or company blog scores highest).
- Recency (newer is higher).
- Cross-coverage (number of independent sources in the cluster).
- Community signal (Hacker News points and comments, normalized).
- Keyword boost and penalty lists.

Rules:
- Items below `min_score` are dropped (unless flagged `breaking`).
- Keep at most `max_posts_per_day` news stories (default 5).
- If fewer stories qualify, output fewer. Never pad.
- **Launch detection (`watchlist` + `launch`):** Stories from official sources with a launch term, or matching a watchlist vendor/product + launch term (supporting trailing `*` prefix wildcards), are flagged `launch`, receive `launch.bonus`, are floored at `launch.min_score_floor`, bypass `min_score`, and are ranked first.
- **Audience relevance gate (`audience`):** Stories exclusively from `scope: general` sources must match an `audience.relevance_terms` entry and must not match an `audience.exclude_terms` entry without a watchlist entity; dropped stories are listed under `Filtered as off-topic` in `digest.md`.
- **Incident lane (`incidents.enabled`):** Stories matching an incident keyword + tech relevance term, or status-page items matching `incidents.active_terms` and not `incidents.exclude_terms` (unless `incidents.include_maintenance: true`), are routed to the `incident` lane, scored with `incidents.weights`, capped separately by `incidents.max_posts_per_day`, and classified as `type: incident`.
- **Breaking-news detection (`breaking.enabled`):** Stories with at least `breaking.min_domains` distinct domains publishing within `breaking.window_hours` are flagged `breaking`, gain `breaking.bonus` points (capped at 100), and bypass `min_score`.
- **Weak-day warning:** When the best news score is below `run.weak_day_threshold`, warn in the CLI and at the top of `digest.md` with the top 5 runner-ups.

### FR4 Extract
- For each kept story, fetch the primary source page and extract clean main text using trafilatura.
- Store `source_lead` (first two paragraphs, max 600 characters) and the full cleaned text in a working file (not in the final post).
- If extraction fails, fall back to the feed summary and flag `extraction_failed: true`.

### FR5 Facts and classification (no LLM)
- Extract `key_facts` with regex rules: prices ($ amounts with units), parameter counts (e.g. 1.1T, 70B), context windows, version numbers, percentages with benchmark names, release dates.
- Every fact must be traceable to a sentence in the extracted text. Store the supporting sentence in a debug file.
- Classify `item_type` by keywords: release, research, funding, policy, tool, other.
- Generate `tags` from a keyword-to-tag map in settings.
- Build `table_rows` (Released, License, Available on, Price) only when the matching fact was found.

### FR6 Render
- Fill `templates/news.md.j2` using Jinja2 with `StrictUndefined` off for optional slots and on for required ones.
- Required fields (run fails for that item if missing): title, slug, date, sources, summary_short.
- Fallbacks: `description` and `excerpt` fall back to `summary_short` (trimmed to 155 and 120 characters). `tldr` falls back to `summary_short`. `what_happened` falls back to `source_lead`.
- `why_it_matters` and `our_take` render as visible `TODO` markers when empty.
- `related` is filled by matching tags against `config/site_index.yaml` (a list of the site's existing pages, maintained by hand).

### FR7 Optional LLM step (off by default)
- Enabled by `llm.enabled: true`. Providers: `ollama` (local) and `openai_compatible` (any hosted endpoint). The model is a setting, not hard-coded.
- Allowed uses only: filter off-topic items, write `summary_short`, `tldr`, `what_happened`, `why_it_matters`.
- The prompt must include only the extracted source text and must instruct the model to use no outside knowledge and no invented numbers.
- After the LLM responds, run the number check (FR8).
- If the LLM is disabled or fails, the pipeline still completes using fallbacks.

### FR8 Validate
Per post, before writing to `posts/`:
- Front matter parses as YAML and matches `schemas/news-item.schema.json`.
- Slug is unique within the output folder and lowercase-kebab.
- Every URL in `sources` returned a successful response during collection.
- Every number in LLM-written text appears in the extracted source text. If not, mark the post `needs_review` and list the numbers.
- Report posts that still contain `TODO` markers in the digest, so they are not published unfinished.

### FR9 Output
For each run, create `output/YYYY-MM-DD/`:
- `digest.md`: all ranked stories (kept and dropped) with score breakdown, link, one-line summary, and flags.
- `posts/<slug>.md`: one filled template per kept story.
- `work/<slug>.json`: the structured record and the full extracted text.
- `social/<slug>/` (when `social.enabled: true`): `slides.json`, `caption.txt`, `carousel.html` (rendered from `templates/social/carousel.html.j2` with Jinja2 autoescape and `StrictUndefined`), and optional `slide-1..3.png` via Playwright. Failures in social generation log an error and never drop the markdown post.
- **Visual Theme Alignment (`config/settings.yaml` & `carousel.html.j2`):** Matches the Panda Coding School website theme — warm stationery light slides (`#F5F4EF` with subtle dot matrix, `#FFFFFF` cards, `#DEDBD2` hairline borders, `#1A1916` espresso ink, `#8A5A00` kicker text), night-shift dark cover/closing slides (`#131317`, `#ECEAE6` text), and golden bamboo primary accents (`#FFC94F` fill with `#17150E` text). Vertical reels built by `ainews.reel` inherit these exact tokens.
- `run.log`: sources fetched, errors, timings.

### FR10 CLI
```
python -m ainews run [--date YYYY-MM-DD] [--no-llm] [--no-images] [--limit N] [--dry-run] [--pin URL ...]
python -m ainews add URL [--type news|incident] [--title TEXT] [--date YYYY-MM-DD]
python -m ainews collect [--grep TEXT]      # steps 1-2 only, print items
python -m ainews rank [--grep TEXT]         # steps 1-3, print news and incident lane tables
python -m ainews explain TEXT [--fixture F] # explain clustering, score parts, and keep decision
python -m ainews clusters [--fixture F]     # print cluster health and top 10 largest clusters
python -m ainews render FILE  # render one JSON record to markdown
python -m ainews validate DIR # validate generated posts
python -m ainews social DIR [--no-images]   # re-render carousel.html + PNGs from slides.json & check caption
```

## 5. Non-functional requirements

- Python 3.11+. Libraries: feedparser, httpx, trafilatura, jinja2, pyyaml, jsonschema, rapidfuzz, pydantic. No heavy frameworks.
- Cross-platform paths (use `pathlib`).
- Idempotent: running twice on the same day overwrites that day's folder cleanly.
- Deterministic without the LLM: same inputs give the same output.
- Network calls have timeouts (10 s connect, 30 s read) and up to 2 retries with backoff.
- Secrets only from environment variables (`AINEWS_LLM_API_KEY`). Never written to disk or logs.
- Tests with pytest. Network is mocked in tests; ship saved sample feeds in `tests/fixtures/`.
- Type hints on all public functions. Docstrings short.

## 6. Architecture

```
sources.yaml ─┐
              ▼
        collectors/ (rss, hn, arxiv, reddit)
              ▼
        dedupe.py → cluster.py
              ▼
        score.py  ── settings.yaml
              ▼
        extract.py (trafilatura)
              ▼
        facts.py (regex) + classify.py
              ▼
        llm.py (optional) ── number check
              ▼
        render.py (Jinja2) ── templates/news.md.j2
              ▼
        validate.py ── schemas/news-item.schema.json
              ▼
        output/YYYY-MM-DD/{digest.md, posts/, work/, run.log}
```

Planned module layout under `src/ainews/`:

| File | Responsibility |
|---|---|
| `__main__.py`, `cli.py` | Command-line entry points |
| `config.py` | Load and validate YAML settings (pydantic) |
| `models.py` | `RawItem`, `Story`, `NewsRecord` data classes |
| `collectors/*.py` | One collector per source type, same interface |
| `dedupe.py`, `cluster.py` | URL normalization and title clustering |
| `score.py` | Scoring formula and breakdown |
| `extract.py` | Fetch page, clean text, robots.txt check |
| `facts.py`, `classify.py` | Regex facts, item type, tags |
| `llm.py` | Provider adapters and prompts (optional) |
| `render.py` | Template rendering and fallbacks |
| `validate.py` | Schema, slug, number checks |
| `pipeline.py` | Wires the steps together |

## 7. Data model

The record format is defined in `schemas/news-item.schema.json`, with an example in `samples/news-item-example.json`. Slot ownership:

| Slot | Filled by |
|---|---|
| title, date, sources, tags, score, item_type, key_facts, table_rows, related | Code |
| summary_short, tldr, what_happened, why_it_matters | Code fallback, optional LLM |
| our_take | Human only |

## 8. Scoring (default weights)

```
score = 100 * ( 0.30*source + 0.20*recency + 0.20*coverage
              + 0.15*community + 0.15*keywords )
```
Each component is normalized to 0..1. Recency uses configurable half-life decay (`0.5 ** (age / half_life_hours)`) or `linear` decay over `lookback_hours`. Coverage is `min(1, (independent_sources - 1) / 3)`. All weights, developer/consumer adjustments (`audience.developer_terms`, `audience.consumer_terms`), launch bonus (`launch.bonus`), breaking detection (`breaking.min_domains`, `breaking.max_domains`), and anchor clustering limits (`dedupe.max_cluster_size`) live in `settings.yaml`. Clustering uses deterministic anchor matching (no transitive union-find snowballing), never mixes lanes/status-page items with news items, and splits any cluster exceeding `breaking.max_domains` with a `cluster_warning`. Lane, `item_type`, and incident status are determined from the anchor item only; kept and not-kept lists are sorted by descending score within each lane.

## 9. Legal and ethics

- Prefer feeds and public APIs. Check `robots.txt` before fetching any page.
- Never reproduce article text. Posts contain original short summaries, extracted facts, and links to sources.
- Always attribute and link to every source.
- Facts like numbers and dates are not copyrightable; prose is. Do not paraphrase paragraph by paragraph.

## 10. Acceptance criteria

1. `python -m ainews run --no-llm` completes in under 5 minutes and creates `output/<today>/` with a digest and at least one post when news exists.
2. Every post passes `python -m ainews validate`.
3. A source that errors does not stop the run.
4. Re-running the same day gives identical output when the LLM is off.
5. Posts built from `samples/news-item-example.json` match the template exactly, with `TODO` markers for empty human slots.
6. With the LLM on, a number not present in the source text causes the post to be flagged.
7. Unit tests pass; coverage for scoring, dedupe, facts and render is above 80%.

## 11. Open questions for the owner

- Where should news live on the site: `/news` (recommended) or inside `/blog`?
- Path of the content folder in the Next.js repo, and does its loader accept the new front-matter fields (`type`, `importance`, `sources`)?
- Preferred LLM route if any: Ollama (local), or a hosted API.
- Final source list and the daily post cap.
