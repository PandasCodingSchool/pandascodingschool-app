"""Shared collector interface and helpers."""

from __future__ import annotations

import time
from abc import ABC, abstractmethod
from datetime import datetime, timezone

from ..config import SourceConfig
from ..fetch import Fetcher
from ..models import RawItem


class CollectorError(Exception):
    """A source returned something unusable."""


def struct_to_datetime(value: time.struct_time | None) -> datetime | None:
    """feedparser gives UTC struct_time values."""
    if not value:
        return None
    return datetime(*value[:6], tzinfo=timezone.utc)


class Collector(ABC):
    kind = ""

    def __init__(self, source: SourceConfig, fetcher: Fetcher) -> None:
        self.source = source
        self.fetcher = fetcher

    def make_item(self, **fields) -> RawItem:
        """Build an item pre-filled with this source's name, weight and flags."""
        return RawItem(
            source=self.source.name,
            kind=self.kind,
            lane=self.source.lane,
            scope=self.source.scope,
            status_page=self.source.status_page,
            weight=self.source.weight,
            official=self.source.official,
            **fields,
        )

    @abstractmethod
    def collect(self, since: datetime) -> list[RawItem]:
        """Return items published at or after `since`."""
