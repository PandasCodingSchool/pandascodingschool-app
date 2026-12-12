"""URL normalization and exact-duplicate removal."""

from __future__ import annotations

from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from .config import DedupeSettings
from .models import RawItem


def normalize_url(url: str, strip_params: list[str] | None = None) -> str:
    """Canonical form of a URL: https, no www, no tracking params, fragment or trailing slash."""
    strip = {p.lower() for p in (strip_params or [])}
    parts = urlparse(url.strip())
    host = parts.netloc.lower()
    if host.startswith("www."):
        host = host[4:]
    query = [
        (k, v)
        for k, v in parse_qsl(parts.query, keep_blank_values=True)
        if k.lower() not in strip and not k.lower().startswith("utm_")
    ]
    path = parts.path.rstrip("/") or ""
    scheme = "https" if parts.scheme in ("http", "https") else parts.scheme
    return urlunparse((scheme, host, path, "", urlencode(sorted(query)), ""))


def dedupe_items(items: list[RawItem], settings: DedupeSettings) -> list[RawItem]:
    """Merge items that point at the same URL.

    The highest-weight copy wins; community counts from the duplicates are carried over,
    so a Hacker News post pointing at an official blog adds its points to that blog item.
    """
    best: dict[str, RawItem] = {}
    for item in items:
        key = normalize_url(item.url, settings.strip_params)
        current = best.get(key)
        if current is None:
            best[key] = item.model_copy(update={"url": key})
            continue
        winner, other = (item, current) if (item.weight, item.official) > (current.weight, current.official) else (current, item)
        best[key] = winner.model_copy(
            update={
                "url": key,
                "points": max(winner.points, other.points),
                "comments": max(winner.comments, other.comments),
                "summary": winner.summary or other.summary,
                "published": min(winner.published, other.published),
            }
        )
    return sorted(best.values(), key=lambda i: (-i.weight, i.published, i.url))
