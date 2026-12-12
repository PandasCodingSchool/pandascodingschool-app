"""Internal 'Related' links: match a story's tags to existing site pages."""

from __future__ import annotations

from collections.abc import Iterable

MAX_RELATED = 3
DEFAULT_IGNORE_TAGS = frozenset({"llm", "ai-news"})


def find_related(
    tags: list[str],
    pages: list[dict],
    exclude_urls: set[str] | None = None,
    *,
    min_shared: int = 2,
    ignore_tags: Iterable[str] | None = None,
) -> list[dict[str, str]]:
    """Pages sharing at least `min_shared` non-ignored tags, best overlap first."""
    ignored = DEFAULT_IGNORE_TAGS if ignore_tags is None else set(ignore_tags)
    wanted = set(tags) - ignored
    skip = exclude_urls or set()
    scored = []
    for page in pages:
        overlap = len(wanted & (set(page.get("tags") or []) - ignored))
        if overlap >= min_shared and page["url"] not in skip:
            scored.append((-overlap, page["title"], page["url"]))
    scored.sort()
    return [{"title": title, "url": url} for _, title, url in scored[:MAX_RELATED]]
