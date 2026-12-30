"""Source collectors and the `collect_all` runner."""

from __future__ import annotations

import logging
from datetime import datetime

from ..config import SourceConfig
from ..fetch import Fetcher, FetchError
from ..models import RawItem
from .base import Collector, CollectorError
from .hn import HackerNewsCollector
from .reddit import RedditCollector
from .rss import ArxivCollector, RssCollector
from .trends import TrendsCollector

log = logging.getLogger("ainews.collect")

COLLECTORS: dict[str, type[Collector]] = {
    "rss": RssCollector,
    "arxiv": ArxivCollector,
    "hn": HackerNewsCollector,
    "reddit": RedditCollector,
    "trends": TrendsCollector,
}


def collect_all(
    sources: list[SourceConfig], fetcher: Fetcher, since: datetime
) -> tuple[list[RawItem], list[str]]:
    """Collect from every enabled source. One failing source never stops the run."""
    items: list[RawItem] = []
    errors: list[str] = []
    for source in sources:
        if not source.enabled:
            continue
        collector = COLLECTORS[source.type](source, fetcher)
        try:
            found = collector.collect(since)
        except (FetchError, CollectorError, ValueError) as exc:
            message = f"{source.name}: {exc}"
            log.error(message)
            errors.append(message)
            continue
        log.info("%s: %d items", source.name, len(found))
        items.extend(found)
    return items, errors


__all__ = ["collect_all", "COLLECTORS", "CollectorError"]
