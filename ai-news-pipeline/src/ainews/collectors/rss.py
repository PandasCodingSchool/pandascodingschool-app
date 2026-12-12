"""RSS/Atom collector (also used for arXiv feeds)."""

from __future__ import annotations

import logging
from datetime import datetime

import feedparser

from ..models import RawItem
from ..text import strip_html
from .base import Collector, CollectorError, struct_to_datetime

log = logging.getLogger("ainews.collect")


class RssCollector(Collector):
    kind = "rss"

    def clean_summary(self, raw: str) -> str:
        return strip_html(raw)

    def collect(self, since: datetime) -> list[RawItem]:
        resp = self.fetcher.get(self.source.url)
        feed = feedparser.parse(resp.content)
        if feed.bozo and not feed.entries:
            raise CollectorError(f"unparseable feed: {feed.get('bozo_exception')}")
        items: list[RawItem] = []
        for entry in feed.entries:
            title = strip_html(entry.get("title"))
            link = (entry.get("link") or "").strip()
            published = struct_to_datetime(entry.get("published_parsed") or entry.get("updated_parsed"))
            if not title or not link or published is None:
                log.debug("%s: skipping entry without title, link or date", self.source.name)
                continue
            if published < since:
                continue
            summary = self.clean_summary(entry.get("summary") or entry.get("description") or "")
            items.append(self.make_item(title=title, url=link, published=published, summary=summary))
        items.sort(key=lambda i: i.published, reverse=True)
        if self.source.max_items:
            items = items[: self.source.max_items]
        return items


class ArxivCollector(RssCollector):
    kind = "arxiv"

    def clean_summary(self, raw: str) -> str:
        text = strip_html(raw)
        # arXiv feeds read "arXiv:ID Announce Type: new Abstract: ..."
        _, sep, rest = text.partition("Abstract:")
        return rest.strip() if sep else text
