"""Wire all steps together: collect, rank, extract, enrich, render, write."""

from __future__ import annotations

import json
import logging
import shutil
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from pathlib import Path

from .classify import classify_type, suggest_tags
from .cluster import cluster_items
from .collectors import collect_all
from .config import ROOT, Settings, SourceConfig
from .dedupe import dedupe_items
from .digest import build_digest
from .extract import Extraction, extract_story
from .facts import build_table_rows, extract_facts, key_facts
from .fetch import Fetcher
from .llm import LLMClient, LLMError, enrich_record
from .models import NewsRecord, Story
from .related import find_related
from .render import RenderError, has_todo, render_record
from .score import rank_stories
from .text import first_sentences, truncate

log = logging.getLogger("ainews")

MIN_TITLE_CHARS = 10
MAX_TITLE_CHARS = 140
SUMMARY_MAX = 280
SUMMARY_MIN = 20


@dataclass
class Post:
    story: Story
    record: dict
    markdown: str
    extraction: Extraction
    facts_debug: list[dict]
    flags: dict


@dataclass
class RunResult:
    out_dir: Path | None
    ranked: list[Story]
    posts: list[Post] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    log_lines: list[str] = field(default_factory=list)


class _LogCapture(logging.Handler):
    """Collects log lines so they can be saved to run.log."""

    def __init__(self) -> None:
        super().__init__(logging.INFO)
        self.lines: list[str] = []
        self.setFormatter(logging.Formatter("%(levelname)s %(name)s: %(message)s"))

    def emit(self, record: logging.LogRecord) -> None:
        self.lines.append(self.format(record))


def _summary_short(story: Story, extraction: Extraction) -> str:
    """Fallback one-line summary: the feed's own excerpt, else the page lead, else the title."""
    for source in (story.primary.summary, extraction.lead.split("\n\n")[0] if extraction.lead else ""):
        text = first_sentences(source, SUMMARY_MAX) if source else ""
        if len(text) >= SUMMARY_MIN:
            return text
    return truncate(f"{story.title}. See the linked sources for details.", SUMMARY_MAX)


def build_post(
    story: Story,
    settings: Settings,
    fetcher: Fetcher,
    site_pages: list[dict],
    llm_client: LLMClient | None,
    slug: str,
) -> Post:
    extraction = extract_story(story, fetcher, settings.posts)
    text = extraction.text
    primary = story.primary

    facts = extract_facts(text)
    item_type = classify_type(story.title, text, settings.classification)
    tags = suggest_tags(story.title, text, settings.classification)
    refs = story.source_refs()

    title = " ".join(story.title.split())
    if len(title) < MIN_TITLE_CHARS:
        raise RenderError(f"title too short: {title!r}")
    record = NewsRecord(
        title=truncate(title, MAX_TITLE_CHARS),
        slug=slug,
        date=primary.published.date().isoformat(),
        item_type=item_type,
        score=story.score,
        tags=tags,
        sources=refs,
        source_lead=extraction.lead,
        summary_short=_summary_short(story, extraction),
        key_facts=key_facts(facts),
        table_rows=build_table_rows(text, facts, primary.published, item_type),
        related=find_related(
            tags,
            site_pages,
            {r.url for r in refs},
            min_shared=settings.posts.related_min_shared_tags,
            ignore_tags=settings.posts.related_ignore_tags,
        ),
        flags={"extraction_failed": extraction.failed},
    ).to_dict()

    if llm_client is not None and text:
        try:
            enrich_record(record, text, llm_client, settings.llm)
        except LLMError as exc:
            log.warning("%s: LLM step skipped: %s", slug, exc)

    record["flags"]["rewrite_needed"] = not record.get("what_happened")
    markdown = render_record(record, settings.posts)
    facts_debug = [{"kind": f.kind, "text": f.text, "matched": f.raw, "sentence": f.sentence} for f in facts]
    return Post(story, record, markdown, extraction, facts_debug, record["flags"])


def _unique_slug(base: str, used: set[str]) -> str:
    slug, n = base or "story", 2
    while slug in used:
        slug = f"{base}-{n}"
        n += 1
    used.add(slug)
    return slug


def run(
    settings: Settings,
    sources: list[SourceConfig],
    *,
    fetcher: Fetcher,
    now: datetime,
    run_date: date,
    site_pages: list[dict] | None = None,
    llm_client: LLMClient | None = None,
    limit: int | None = None,
    dry_run: bool = False,
    output_root: Path | None = None,
) -> RunResult:
    """Run the whole pipeline once. Writes output/<date>/ unless `dry_run`."""
    capture = _LogCapture()
    logging.getLogger("ainews").addHandler(capture)
    try:
        since = now - timedelta(hours=settings.run.lookback_hours)
        items, errors = collect_all(sources, fetcher, since)
        items = dedupe_items(items, settings.dedupe)
        stories = cluster_items(items, settings.dedupe.title_similarity_threshold, settings.posts.slug_max_words)
        ranked = rank_stories(stories, settings, now, limit)
        log.info("%d items -> %d stories -> %d kept", len(items), len(ranked), sum(s.kept for s in ranked))

        posts: list[Post] = []
        used: set[str] = set()
        for story in (s for s in ranked if s.kept):
            slug = _unique_slug(story.slug, used)
            try:
                posts.append(build_post(story, settings, fetcher, site_pages or [], llm_client, slug))
            except (RenderError, ValueError) as exc:
                message = f"{story.title}: {exc}"
                log.error(message)
                errors.append(message)
                story.kept = False

        result = RunResult(None, ranked, posts, errors)
        if not dry_run:
            result.out_dir = _write_output(result, settings, run_date, now, capture, output_root)
        result.log_lines = capture.lines
        return result
    finally:
        logging.getLogger("ainews").removeHandler(capture)


def _write_output(
    result: RunResult,
    settings: Settings,
    run_date: date,
    now: datetime,
    capture: _LogCapture,
    output_root: Path | None,
) -> Path:
    root = output_root or (ROOT / settings.run.output_dir)
    out_dir = root / run_date.isoformat()
    if out_dir.exists():
        shutil.rmtree(out_dir)
    (out_dir / "posts").mkdir(parents=True)
    (out_dir / "work").mkdir()

    for post in result.posts:
        slug = post.record["slug"]
        (out_dir / "posts" / f"{slug}.md").write_text(post.markdown, encoding="utf-8")
        work = {
            "record": post.record,
            "score_breakdown": post.story.breakdown,
            "extracted_text": post.extraction.text,
            "extraction_errors": post.extraction.errors,
            "facts_debug": post.facts_debug,
        }
        (out_dir / "work" / f"{slug}.json").write_text(
            json.dumps(work, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )

    (out_dir / "digest.md").write_text(build_digest(result, run_date, now, settings), encoding="utf-8")
    log.info("wrote %s", out_dir)
    (out_dir / "run.log").write_text("\n".join(capture.lines) + "\n", encoding="utf-8")
    return out_dir
