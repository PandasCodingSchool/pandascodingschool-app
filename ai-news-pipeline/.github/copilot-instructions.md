# Copilot instructions for AI News Pipeline

## What this project is
A local Python command-line tool that collects daily AI news from RSS feeds and public APIs, ranks it, extracts source text, and fills a fixed markdown template. The owner reviews the output and publishes it manually to a Next.js site. Read `docs/SPEC.md` before writing code and follow it. Build tasks are in `docs/TASKS.md`.

## Hard rules
- Python 3.11+. Use `pathlib`, type hints, and short docstrings.
- Allowed libraries: feedparser, httpx, trafilatura, jinja2, pyyaml, jsonschema, rapidfuzz, pydantic, pytest. Ask before adding any other dependency.
- No web servers, databases, or hosting code. This runs locally from the command line.
- Never auto-publish or push to the website repo. Output goes only to `output/<date>/`.
- Never copy article text into posts. Posts hold original short summaries, extracted facts, and links.
- Prefer feeds and public APIs over scraping. Check robots.txt before fetching any page, rate-limit to 1 request per second per host, and send a descriptive User-Agent.
- Never hard-code secrets. Read the LLM key only from the environment variable `AINEWS_LLM_API_KEY` and never log it.
- A failing source or page must log an error and let the run continue.
- Anything fixable by configuration belongs in `config/*.yaml`, not in code.

## Design rules
- The pipeline must work fully without an LLM. Every LLM-filled slot has a non-LLM fallback.
- The LLM may only use the extracted source text. It must not add outside knowledge or numbers. After any LLM output, check that every number appears in the source text and flag the post if not.
- "Our Take" is human-only. Never generate it. Render a visible TODO marker when empty.
- The template is `templates/news.md.j2`. Do not change its structure or front-matter keys without updating `schemas/news-item.schema.json` and the tests.
- Output must be deterministic when the LLM is off.

## Code style
- Small functions, one responsibility per module (see the module table in the spec).
- Raise clear, specific errors; no bare `except`.
- Network calls: 10 s connect timeout, 30 s read timeout, up to 2 retries with backoff.
- Use `logging`, not `print`, except for CLI table output.

## Testing
- Use pytest. Mock all network access. Keep saved fixtures in `tests/fixtures/`.
- Add or update tests with every change. Cover scoring, dedupe, facts, and render.
- Use a golden-file test for template rendering.

## When unsure
Stop and ask instead of guessing, especially about site paths, the content loader format, or legal questions about a source.
