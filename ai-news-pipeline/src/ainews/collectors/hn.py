"""Hacker News collector (Algolia search API)."""

from __future__ import annotations

from datetime import datetime, timezone

from ..models import RawItem
from ..text import strip_html
from .base import Collector, CollectorError


class HackerNewsCollector(Collector):
    kind = "hn"

    def collect(self, since: datetime) -> list[RawItem]:
        params = {
            "query": self.source.query or "AI",
            "tags": "story",
            "numericFilters": f"created_at_i>{int(since.timestamp())},points>={self.source.min_points}",
            "hitsPerPage": 50,
        }
        data = self.fetcher.get(self.source.url, params=params).json()
        hits = data.get("hits")
        if not isinstance(hits, list):
            raise CollectorError("unexpected Hacker News response")
        items: list[RawItem] = []
        for hit in hits:
            title = strip_html(hit.get("title"))
            if not title or not hit.get("created_at_i"):
                continue
            url = hit.get("url") or f"https://news.ycombinator.com/item?id={hit.get('objectID')}"
            items.append(
                self.make_item(
                    title=title,
                    url=url,
                    published=datetime.fromtimestamp(hit["created_at_i"], tz=timezone.utc),
                    summary=strip_html(hit.get("story_text")),
                    points=int(hit.get("points") or 0),
                    comments=int(hit.get("num_comments") or 0),
                )
            )
        if self.source.max_items:
            items = items[: self.source.max_items]
        return items
