# AI News Pipeline

A local tool that collects the day's AI news from feeds and APIs, ranks it, extracts the source text, and fills a fixed markdown template so every post for pandascodingschool.com looks the same. You review the output and copy it into the website repo yourself. Nothing is hosted and nothing is published automatically.

## Quick start

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -e ".[dev]"

python -m pytest                   # 104 offline tests, no network needed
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
| `ainews run [--date D] [--limit N] [--no-llm] [--dry-run] [--pin URL]` | Full pipeline, writes `output/<date>/` (`--pin` is repeatable) |
| `ainews add URL [--type news\|incident] [--title TEXT] [--date D]` | Fetch one URL manually and add it to today's output without clearing existing files |
| `ainews collect` | Fetch and list deduplicated items |
| `ainews rank [--limit N]` | Show ranked tables for both the news and incident lanes |
| `ainews render FILE [-o OUT]` | Render one JSON record (or a `work/*.json`) to markdown |
| `ainews validate DIR [--strict]` | Check generated posts. Exit code 1 on failure |

Add `-v` for detailed logs and `--config-dir PATH` to use another config folder.

## What a run produces

```
output/2026-12-06/
├── digest.md          ranked stories, score parts (S R C M K), flags, errors
├── posts/<slug>.md    one filled template per kept story
├── work/<slug>.json   structured record, full extracted text, facts and the sentence each came from
└── run.log
```

Digest flags to watch:

- `breaking`: 3+ distinct domains published within `breaking.window_hours` (`+15` bonus, bypasses `min_score`).
- `incident`: routed to the incident lane (outages, disruptions, status pages); uses the incident template sections (`What Is Affected`, `Status and Cause`, `What Developers Should Do`).
- `manual`: added via `ainews add` or `ainews run --pin`.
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

Each part is 0 to 1: **S**ource weight, **R**ecency (fades to 0 over `lookback_hours`), **C**overage (independent sites reporting it), co**M**munity (Hacker News points and comments), **K**eywords (launch words up, "webinar" and "sponsored" down). Stories under `min_score` are dropped, and at most `max_posts_per_day` are kept. If fewer qualify, you get fewer posts. Tune everything in `config/settings.yaml`.

Recency depends on when you run, so scores shift slightly between runs of the same day.

## Configuration

- `config/sources.yaml`: feeds and APIs, each with a `lane` (`news` or `incident`), `weight`, and optional `mode: front_page` for Hacker News.
- `config/settings.yaml`: scoring weights, `incidents` lane settings, `breaking` detection settings, `run.weak_day_threshold`, keyword lists, daily caps, tags, and LLM switch.
- `config/site_index.yaml`: your existing pages, used to add "Related" links by tag.
- `templates/news.md.j2`: the post template. If you change its front-matter keys, update `schemas/news-item.schema.json`, `validate.py` and the golden test `tests/fixtures/expected-ergo.md`.

**Before the first real run:** open each feed URL in `sources.yaml` in a browser. Vendors move feeds, and the Anthropic and Meta entries are marked `VERIFY`. A dead feed only logs an error; the run continues. Put your real contact email in `run.user_agent`.

## Optional LLM step

Off by default. To turn it on, set `llm.enabled: true` in `settings.yaml`.

- **Local (free):** install [Ollama](https://ollama.com), run `ollama pull qwen2.5:14b`, keep `provider: ollama`.
- **Hosted:** set `provider: openai_compatible`, `base_url`, `model`, and export `AINEWS_LLM_API_KEY`.

The model only sees the extracted source text and fills TL;DR, What Happened, Why It Matters and the short summary. Any number it writes that is absent from the source is flagged `needs_review`. If the model is unreachable the run still completes with fallbacks. **Our Take** is never generated.

## Scheduling (optional)

Run it once a day when your computer is on.

- **Mac/Linux (cron):** `crontab -e`, then `30 7 * * * cd /path/to/ai-news-pipeline && .venv/bin/python -m ainews run`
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
