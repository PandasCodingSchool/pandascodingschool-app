"""Fetch a story's source page and pull out clean article text."""

from __future__ import annotations

import logging
from dataclasses import dataclass, field

import trafilatura

from .config import PostsSettings
from .fetch import Fetcher, FetchError
from .models import Story
from .text import truncate

log = logging.getLogger("ainews.extract")

MIN_TEXT_CHARS = 300
MAX_TEXT_CHARS = 60_000
MAX_PAGES_TRIED = 3
MIN_LEAD_PARAGRAPH = 40
SENTENCE_END = ('.', '!', '?', '"', '”', "'", ')')  # headlines usually lack closing punctuation


@dataclass
class Extraction:
    text: str = ""
    lead: str = ""
    failed: bool = True
    url: str | None = None
    errors: list[str] = field(default_factory=list)


def make_lead(text: str, max_chars: int) -> str:
    """First two real paragraphs (headings and one-liners skipped), capped in length."""
    paragraphs = [
        p.strip()
        for p in text.splitlines()
        if len(p.strip()) >= MIN_LEAD_PARAGRAPH and p.strip()[-1] in SENTENCE_END
    ]
    return truncate("\n\n".join(paragraphs[:2]), max_chars) if paragraphs else truncate(text, max_chars)


def extract_story(story: Story, fetcher: Fetcher, posts: PostsSettings) -> Extraction:
    """Try the story's best sources in order; fall back to the feed summary on failure."""
    errors: list[str] = []
    for item in story.ordered_items()[:MAX_PAGES_TRIED]:
        try:
            resp = fetcher.get(item.url, respect_robots=True)
        except FetchError as exc:
            errors.append(str(exc))
            log.warning("extraction: %s", exc)
            continue
        text = trafilatura.extract(
            resp.text, url=item.url, include_comments=False, include_tables=False, favor_precision=True
        )
        if text and len(text) >= MIN_TEXT_CHARS:
            text = text[:MAX_TEXT_CHARS]
            return Extraction(
                text=text,
                lead=make_lead(text, posts.source_lead_max_chars),
                failed=False,
                url=item.url,
                errors=errors,
            )
        errors.append(f"no usable article text at {item.url}")

    fallback = next((i.summary for i in story.ordered_items() if i.summary), "")
    return Extraction(
        text=fallback,
        lead=truncate(fallback, posts.source_lead_max_chars),
        failed=True,
        url=None,
        errors=errors,
    )
