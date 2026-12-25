"""Data classes passed between pipeline steps."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal
from urllib.parse import urlparse

from pydantic import BaseModel, Field

SOCIAL_KINDS = {"hn", "reddit"}


class RawItem(BaseModel):
    """One entry as collected from a feed or API."""

    title: str
    url: str
    source: str
    kind: str = "rss"
    lane: Literal["news", "incident"] = "news"
    scope: Literal["focused", "general"] = "focused"
    status_page: bool = False
    weight: float = 0.5
    official: bool = False
    published: datetime
    summary: str = ""
    points: int = 0
    comments: int = 0

    @property
    def domain(self) -> str:
        host = urlparse(self.url).netloc.lower()
        return host[4:] if host.startswith("www.") else host

    @property
    def display_source(self) -> str:
        """Name shown to readers. Social posts are credited to the linked site."""
        return self.domain if self.kind in SOCIAL_KINDS else self.source


class SourceRef(BaseModel):
    name: str
    url: str
    published: str | None = None


class Story(BaseModel):
    """One news story: a cluster of items that cover the same thing."""

    title: str
    slug: str
    items: list[RawItem]
    score: float = 0.0
    breakdown: dict[str, float] = Field(default_factory=dict)
    kept: bool = False
    lane: Literal["news", "incident"] = "news"
    breaking: bool = False
    launch: bool = False
    launch_reasons: list[str] = Field(default_factory=list)
    cluster_reason: str = ""
    member_links: dict[str, str] = Field(default_factory=dict)
    filtered_reason: str | None = None
    not_kept_reason: str = ""
    manual: bool = False

    def ordered_items(self) -> list[RawItem]:
        """Official, high-weight, earliest items first."""
        return sorted(self.items, key=lambda i: (not i.official, -i.weight, i.published, i.url))

    @property
    def primary(self) -> RawItem:
        return self.ordered_items()[0]

    @property
    def newest(self) -> datetime:
        return max(i.published for i in self.items)

    @property
    def domains(self) -> set[str]:
        return {i.domain for i in self.items}

    def source_refs(self) -> list[SourceRef]:
        seen: set[str] = set()
        refs: list[SourceRef] = []
        for item in self.ordered_items():
            if item.url in seen:
                continue
            seen.add(item.url)
            refs.append(
                SourceRef(
                    name=item.display_source,
                    url=item.url,
                    published=item.published.date().isoformat(),
                )
            )
        return refs


class NewsRecord(BaseModel):
    """Structured record that fills templates/news.md.j2 (see schemas/news-item.schema.json)."""

    title: str
    slug: str
    date: str
    item_type: str = "other"
    score: float = 0.0
    tags: list[str] = Field(default_factory=list)
    sources: list[SourceRef] = Field(default_factory=list)
    source_lead: str = ""
    summary_short: str = ""
    key_facts: list[str] = Field(default_factory=list)
    table_rows: list[dict[str, str]] = Field(default_factory=list)
    related: list[dict[str, str]] = Field(default_factory=list)
    description: str | None = None
    excerpt: str | None = None
    seoTitle: str | None = None
    answer: str | None = None
    tldr: str | None = None
    what_happened: str | None = None
    why_it_matters: str | None = None
    our_take: str | None = None
    flags: dict[str, Any] = Field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        data = self.model_dump(mode="json")
        for ref in data["sources"]:
            if ref.get("published") is None:
                ref.pop("published", None)
        return data
