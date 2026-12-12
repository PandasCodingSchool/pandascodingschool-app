# Build Tasks for Copilot

> **Status: all eleven tasks are already implemented** in `src/ainews/` with a passing offline test suite. Keep this file as the record of how the project was built. Reuse the prompts to extend or change a module: attach the matching spec section with `#file:docs/SPEC.md`, name the module, and ask Copilot to update its tests too.

Do these in order. Finish and test each one before starting the next. Paste the prompt under each task into Copilot Chat. Copilot reads `.github/copilot-instructions.md` automatically.

Tip: attach `docs/SPEC.md` and the files named in each task with `#file:` so Copilot has the context.

---

## Task 1: Project skeleton and config

**Prompt**
> Using #file:docs/SPEC.md, create the Python package skeleton in `src/ainews/` with `__init__.py`, `__main__.py`, `cli.py` (argparse with the commands in section FR10, stubs that print "not implemented"), `config.py` and `models.py`. In `config.py`, load `config/sources.yaml` and `config/settings.yaml` into pydantic models with validation and clear errors. In `models.py`, define `RawItem`, `Story` and `NewsRecord` per section 7. Add `pyproject.toml` or keep `requirements.txt`, and a `tests/test_config.py` that loads the real config files.

**Done when:** `python -m ainews --help` lists all commands and `pytest` passes.

---

## Task 2: Collectors

**Prompt**
> Implement `src/ainews/collectors/` with a base class and collectors for `rss`, `hn` (Hacker News Algolia API) and `arxiv`, following FR1 in #file:docs/SPEC.md and the sources in #file:config/sources.yaml. Use httpx with timeouts, retries and a descriptive User-Agent. A failing source must log an error and not stop the run. Filter by `lookback_hours`. Add `python -m ainews collect` that prints a table of items. Save sample RSS and JSON responses in `tests/fixtures/` and write tests that mock the network.

**Done when:** `collect` prints items from at least 5 sources, and tests pass offline.

---

## Task 3: Dedupe and clustering

**Prompt**
> Implement `dedupe.py` and `cluster.py` per FR2. Normalize URLs (strip utm_* and other tracking params, fragments, trailing slashes). Cluster near-duplicate titles with rapidfuzz token_set_ratio using the threshold in settings. Return `Story` objects whose `sources` list holds every member URL. Write tests with titles like "Amazon launches Ergo" and "Amazon releases Ergo, its first open-weight model" that must cluster together, and unrelated titles that must not.

**Done when:** tests prove clustering and URL normalization.

---

## Task 4: Scoring

**Prompt**
> Implement `score.py` per FR3 and section 8 of #file:docs/SPEC.md using weights from #file:config/settings.yaml. Return both the final score and a per-component breakdown. Apply `min_score` and `max_posts_per_day`. Add `python -m ainews rank` that prints a table with each component. Write tests for each component and for the final cutoff behavior, including the case where fewer stories qualify than the cap.

**Done when:** `rank` shows a sensible ordered table and tests pass.

---

## Task 5: Text extraction

**Prompt**
> Implement `extract.py` per FR4. Fetch the primary source page, check robots.txt first, rate-limit to one request per second per host, and extract main text with trafilatura. Produce `source_lead` (first two paragraphs, max 600 chars). On failure, fall back to the feed summary and set `extraction_failed`. Save the full text to `output/<date>/work/<slug>.json`. Test with saved HTML fixtures, no live network.

**Done when:** extraction works on 3 saved pages and failure fallback is tested.

---

## Task 6: Facts, classification and tags

**Prompt**
> Implement `facts.py` and `classify.py` per FR5. Use regex rules to extract prices, parameter counts, context windows, version numbers, benchmark percentages and release dates from the extracted text. Keep the supporting sentence for each fact. Classify `item_type` and tags from keyword maps in settings. Build `table_rows` only when the fact exists. Use the Amazon Ergo text in `tests/fixtures/ergo.txt` as a test: it must find "1.1 trillion", "55 billion", "1 million-token", "$1" and "$3".

**Done when:** the Ergo fixture yields the expected facts and nothing invented.

---

## Task 7: Render with the template

**Prompt**
> Implement `render.py` per FR6 using #file:templates/news.md.j2 and the sample #file:samples/news-item-example.json. Apply the fallbacks described in the spec, trim `description` to 155 and `excerpt` to 120 characters, and leave visible TODO markers for empty `why_it_matters` and `our_take`. Add `python -m ainews render FILE`. Write a golden-file test that renders the sample and compares to `tests/fixtures/expected-ergo.md`.

**Done when:** the golden test passes and the output front matter is valid YAML.

---

## Task 8: Validation

**Prompt**
> Implement `validate.py` per FR8 using #file:schemas/news-item.schema.json. Check front matter against the schema, slug format and uniqueness, source URL status, and unresolved TODO markers. Add `python -m ainews validate DIR` that prints a pass/fail report per file and exits non-zero on failure. Add the LLM number check as a reusable function: every number in a text must appear in the source text. Test both passing and failing posts.

**Done when:** a post with a bad slug, a missing field, or an invented number fails with a clear message.

---

## Task 9: Pipeline and output folder

**Prompt**
> Implement `pipeline.py` and wire `python -m ainews run` with `--date`, `--no-llm`, `--limit` and `--dry-run`, following FR9. Create `output/YYYY-MM-DD/` with `digest.md`, `posts/`, `work/` and `run.log`. The digest lists every ranked story with score breakdown, link, one-line summary and flags (needs_review, has_todo, extraction_failed). Make the run idempotent. Add an end-to-end test using mocked sources.

**Done when:** a full offline run produces the expected folder and re-running overwrites cleanly.

---

## Task 10: Optional LLM step

**Prompt**
> Implement `llm.py` per FR7. Provide two adapters behind one interface: `ollama` (http://localhost:11434) and `openai_compatible` (base URL and model from settings, key from env `AINEWS_LLM_API_KEY`). Build prompts that give only the extracted source text and forbid outside knowledge and invented numbers. Fill `summary_short`, `tldr`, `what_happened` and `why_it_matters`. Run the number check from Task 8 and flag failures. If the LLM is disabled or errors, the pipeline must still finish with fallbacks. Test with a fake adapter.

**Done when:** `--no-llm` and LLM-on runs both complete, and an invented number gets flagged.

---

## Task 11: Related links and polish

**Prompt**
> Add `config/site_index.yaml` (list of the site's pages with title, url and tags) and use it to fill `related` by tag overlap. Improve the README with real setup and run instructions, add a `Makefile` or simple scripts for `run`, `test` and `lint`, and add a short section on scheduling with Windows Task Scheduler, cron and launchd.

**Done when:** posts include correct related links and a new user can run it from the README alone.

---

## After the build

1. Run for a week in data-only mode and read the digest daily.
2. Tune weights in `settings.yaml` until the top stories match what you would have picked.
3. Only then consider turning the LLM on.
4. Confirm your Next.js content loader accepts the news front-matter fields before publishing the first post.
