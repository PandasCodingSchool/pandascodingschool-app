"""Wire all steps together: collect, rank, extract, enrich, render, write."""

from __future__ import annotations

import json
import logging
import shutil
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from pathlib import Path

from .classify import classify_type, suggest_tags
from .cluster import check_cluster_health, cluster_items
from .collectors import collect_all
from .config import ROOT, Settings, SourceConfig
from .dedupe import dedupe_items
from .digest import build_digest, format_manual_entry
from .extract import Extraction, extract_story, extract_url
from .facts import build_table_rows, extract_facts, key_facts
from .fetch import FetchError, Fetcher
from .llm import LLMClient, LLMError, enrich_record
from .models import NewsRecord, RawItem, Story
from .related import find_related
from .render import RenderError, has_todo, render_record
from .score import is_incident, rank_stories, score_story
from .seo import build_answer, build_description, build_seo_titles
from .social import write_social_bundle
from .text import first_sentences, slugify, truncate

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
    filtered: list[Story] = field(default_factory=list)
    cluster_health: dict = field(default_factory=dict)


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
    extraction: Extraction | None = None,
) -> Post:
    extraction = extraction or extract_story(story, fetcher, settings.posts)
    text = extraction.text
    primary = story.primary

    facts = extract_facts(text)
    item_type = classify_type(story.title, text, settings.classification, lane=story.lane)
    tags = suggest_tags(story.title, text, settings.classification, lane=story.lane)
    refs = story.source_refs()

    title = " ".join(story.title.split())
    if len(title) < MIN_TITLE_CHARS:
        raise RenderError(f"title too short: {title!r}")
    flags: dict = {"extraction_failed": extraction.failed}
    if story.lane == "incident":
        flags["incident"] = True
    if story.breaking:
        flags["breaking"] = True
    if story.launch:
        flags["launch"] = True
        flags["launch_reasons"] = list(story.launch_reasons)
    if story.manual:
        flags["manual"] = True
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
        flags=flags,
    ).to_dict()

    if llm_client is not None and text:
        try:
            enrich_record(record, text, llm_client, settings.llm)
        except LLMError as exc:
            log.warning("%s: LLM step skipped: %s", slug, exc)

    facts_text = " ".join(
        list(record.get("key_facts") or [])
        + [f"{r.get('label', '')}: {r.get('value', '')}" for r in (record.get("table_rows") or [])]
    )
    answer, answer_is_todo = build_answer(
        record,
        min_chars=settings.seo.answer_min_chars,
        max_chars=settings.seo.answer_max_chars,
    )
    seo_title, alt_titles = build_seo_titles(
        record["title"],
        record["item_type"],
        facts_text,
        settings.seo,
    )
    record["answer"] = answer
    record["seoTitle"] = seo_title
    record["description"] = build_description(
        record,
        min_chars=settings.seo.description_min_chars,
        max_chars=settings.seo.description_max_chars,
    )
    record["flags"]["needs_edit"] = answer_is_todo
    record["flags"]["alt_titles"] = alt_titles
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


def _make_manual_story(
    url: str,
    title: str,
    lane: str,
    settings: Settings,
    now: datetime,
) -> Story:
    from urllib.parse import urlparse

    host = urlparse(url).netloc.lower()
    source_name = host[4:] if host.startswith("www.") else (host or "manual")
    item = RawItem(
        title=title,
        url=url,
        source=source_name,
        kind="rss",
        lane=lane,  # type: ignore[arg-type]
        weight=1.0,
        official=True,
        published=now,
    )
    story = Story(
        title=title,
        slug=slugify(title, settings.posts.slug_max_words),
        items=[item],
        kept=True,
        lane=lane,  # type: ignore[arg-type]
        manual=True,
    )
    story.score, story.breakdown = score_story(story, settings, now, lane=lane)
    return story


def _write_post_files(out_dir: Path, post: Post) -> Path:
    slug = post.record["slug"]
    topic_dir = out_dir / slug
    topic_dir.mkdir(parents=True, exist_ok=True)
    (topic_dir / "post.md").write_text(post.markdown, encoding="utf-8")
    work = {
        "record": post.record,
        "score_breakdown": post.story.breakdown,
        "extracted_text": post.extraction.text,
        "extraction_errors": post.extraction.errors,
        "facts_debug": post.facts_debug,
    }
    (topic_dir / "work.json").write_text(
        json.dumps(work, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    alt_titles = (post.record.get("flags") or {}).get("alt_titles") or []
    if alt_titles:
        (topic_dir / f"{slug}.titles.txt").write_text(
            "\n".join(alt_titles) + "\n", encoding="utf-8"
        )
    return topic_dir


def add_url(
    url: str,
    settings: Settings,
    *,
    fetcher: Fetcher,
    now: datetime,
    run_date: date,
    lane: str = "news",
    title: str | None = None,
    site_pages: list[dict] | None = None,
    llm_client: LLMClient | None = None,
    output_root: Path | None = None,
    social_images: bool = False,
) -> tuple[Post, Path]:
    """Fetch one URL manually and write its post + work JSON without clearing today's folder."""
    extracted_title, extraction = extract_url(url, fetcher, settings.posts)
    final_title = " ".join((title or extracted_title or "").split())
    if len(final_title) < MIN_TITLE_CHARS:
        raise RenderError(f"could not determine a usable title for {url}; pass --title")

    story = _make_manual_story(url, final_title, lane, settings, now)
    root = output_root or (ROOT / settings.run.output_dir)
    out_dir = root / run_date.isoformat()
    out_dir.mkdir(parents=True, exist_ok=True)

    used = {p.name for p in out_dir.iterdir() if p.is_dir() and (p / "post.md").is_file()}
    if (out_dir / "posts").is_dir():
        used |= {p.stem for p in (out_dir / "posts").glob("*.md")}
    slug = _unique_slug(story.slug, used)
    post = build_post(story, settings, fetcher, site_pages or [], llm_client, slug, extraction=extraction)
    topic_dir = _write_post_files(out_dir, post)
    if settings.social.enabled:
        try:
            write_social_bundle(post.record, settings, topic_dir, images=social_images)
        except Exception as exc:  # noqa: BLE001
            log.error("social %s: %s", slug, exc)

    digest_path = out_dir / "digest.md"
    entry = format_manual_entry(post)
    if digest_path.is_file():
        existing = digest_path.read_text(encoding="utf-8").rstrip()
        if "## Manually added" in existing:
            updated = existing + "\n\n" + entry + "\n"
        else:
            updated = existing + "\n\n## Manually added\n\n" + entry + "\n"
    else:
        updated = f"# AI News Digest, {run_date.isoformat()}\n\n## Manually added\n\n{entry}\n"
    digest_path.write_text(updated, encoding="utf-8")
    return post, out_dir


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
    pins: list[str] | None = None,
    social_images: bool = False,
) -> RunResult:
    """Run the whole pipeline once. Writes output/<date>/ unless `dry_run`."""
    capture = _LogCapture()
    logging.getLogger("ainews").addHandler(capture)
    try:
        since = now - timedelta(hours=settings.run.lookback_hours)
        items, errors = collect_all(sources, fetcher, since)
        items = dedupe_items(items, settings.dedupe)
        stories = cluster_items(
            items,
            settings.dedupe.title_similarity_threshold,
            settings.posts.slug_max_words,
            rare_token_max_titles=settings.dedupe.rare_token_max_titles,
            cluster_window_hours=settings.dedupe.cluster_window_hours,
            max_cluster_size=settings.dedupe.max_cluster_size,
            vendors=settings.watchlist.vendors,
            products=settings.watchlist.products,
        )
        stories, cluster_health = check_cluster_health(
            stories,
            max_domains=settings.breaking.max_domains,
            slug_max_words=settings.posts.slug_max_words,
        )
        ranked = rank_stories(stories, settings, now, limit)

        pinned_extractions: dict[int, Extraction] = {}
        for pin_url in pins or []:
            try:
                ext_title, extraction = extract_url(pin_url, fetcher, settings.posts)
                final_title = " ".join((ext_title or "").split())
                if len(final_title) < MIN_TITLE_CHARS:
                    raise RenderError(f"could not determine a usable title for {pin_url}")
                story = _make_manual_story(pin_url, final_title, "news", settings, now)
                if is_incident(story, settings):
                    story.lane = "incident"
                    story.score, story.breakdown = score_story(story, settings, now, lane="incident")
                pinned_extractions[id(story)] = extraction
                ranked.append(story)
            except (FetchError, RenderError, ValueError) as exc:
                message = f"pin {pin_url}: {exc}"
                log.error(message)
                errors.append(message)

        log.info("%d items -> %d stories -> %d kept", len(items), len(ranked), sum(s.kept for s in ranked))

        posts: list[Post] = []
        used: set[str] = set()
        for story in (s for s in ranked if s.kept):
            slug = _unique_slug(story.slug, used)
            try:
                posts.append(
                    build_post(
                        story,
                        settings,
                        fetcher,
                        site_pages or [],
                        llm_client,
                        slug,
                        extraction=pinned_extractions.get(id(story)),
                    )
                )
            except (RenderError, ValueError) as exc:
                message = f"{story.title}: {exc}"
                log.error(message)
                errors.append(message)
                story.kept = False

        filtered = [s for s in stories if s.filtered_reason]
        result = RunResult(None, ranked, posts, errors, filtered=filtered, cluster_health=cluster_health)
        if not dry_run:
            result.out_dir = _write_output(
                result,
                settings,
                run_date,
                now,
                capture,
                output_root,
                social_images=social_images,
            )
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
    *,
    social_images: bool = False,
) -> Path:
    root = output_root or (ROOT / settings.run.output_dir)
    out_dir = root / run_date.isoformat()
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True)

    for post in result.posts:
        topic_dir = _write_post_files(out_dir, post)
        if settings.social.enabled:
            slug = post.record["slug"]
            try:
                write_social_bundle(
                    post.record,
                    settings,
                    topic_dir,
                    images=social_images,
                )
            except Exception as exc:  # noqa: BLE001 — never lose the article if social fails
                message = f"social {slug}: {exc}"
                log.error(message)
                result.errors.append(message)

    (out_dir / "digest.md").write_text(build_digest(result, run_date, now, settings), encoding="utf-8")
    log.info("wrote %s", out_dir)
    (out_dir / "run.log").write_text("\n".join(capture.lines) + "\n", encoding="utf-8")
    return out_dir
