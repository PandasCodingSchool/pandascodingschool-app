"""Collect trending topics from Google Trends RSS and GitHub Trending."""

from __future__ import annotations

import logging
import re
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html import unescape

import feedparser

from ..models import RawItem
from .base import Collector, CollectorError

log = logging.getLogger("ainews.collect.trends")

_GH_REPO_RE = re.compile(
    r'<article[^>]*class="[^"]*Box-row[^"]*"[^>]*>(.*?)</article>',
    re.DOTALL | re.IGNORECASE,
)
_GH_HREF_RE = re.compile(r'<h2[^>]*>.*?href="(/[^"]+)"', re.DOTALL | re.IGNORECASE)
_GH_DESC_RE = re.compile(r"<p[^>]*>(.*?)</p>", re.DOTALL | re.IGNORECASE)
_GH_STARS_RE = re.compile(r"([\d,]+)\s+stars\s+today", re.IGNORECASE)
_TAG_STRIP_RE = re.compile(r"<[^>]+>")


def _parse_traffic(raw: str | None) -> int:
    if not raw:
        return 0
    digits = re.sub(r"[^\d]", "", str(raw))
    return int(digits) if digits else 0


def _parse_entry_time(entry: dict) -> datetime | None:
    for key in ("published_parsed", "updated_parsed"):
        val = entry.get(key)
        if val:
            return datetime(*val[:6], tzinfo=timezone.utc)
    for key in ("published", "updated"):
        raw = entry.get(key)
        if raw:
            try:
                dt = parsedate_to_datetime(raw)
                return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
            except (TypeError, ValueError):
                pass
    return None


class TrendsCollector(Collector):
    """Collect trending items from Google Trends RSS, GitHub Search API JSON, or GitHub Trending HTML."""

    def collect(self, since: datetime) -> list[RawItem]:
        text = self.fetcher.get(self.source.url).text
        stripped = text.lstrip()

        # GitHub Trending HTML page
        if "<article" in text and "Box-row" in text:
            return self._parse_github_html(text)

        # JSON API (e.g. GitHub search API)
        if stripped.startswith("{"):
            import json

            try:
                payload = json.loads(text)
            except ValueError as exc:
                raise CollectorError(f"invalid JSON from {self.source.url}: {exc}") from exc
            return self._parse_github_json(payload)

        # Google Trends / Atom / RSS XML
        feed = feedparser.parse(text)
        if feed.bozo and not feed.entries:
            raise CollectorError(f"unparseable trends feed {self.source.url}: {feed.bozo_exception}")

        now = datetime.now(timezone.utc)
        items: list[RawItem] = []
        for entry in feed.entries:
            title = (entry.get("title") or "").strip()
            url = (entry.get("ht_news_item_url") or entry.get("link") or "").strip()
            if not title or not url:
                continue
            published = _parse_entry_time(entry) or now
            if published < since:
                continue
            traffic = _parse_traffic(entry.get("ht_approx_traffic"))
            summary = _TAG_STRIP_RE.sub(" ", entry.get("ht_news_item_title") or entry.get("summary") or "")
            items.append(
                RawItem(
                    title=title,
                    url=url,
                    source=self.source.name,
                    kind="trends",
                    lane=self.source.lane,
                    scope=self.source.scope,
                    status_page=self.source.status_page,
                    weight=self.source.weight,
                    official=self.source.official,
                    published=published,
                    summary=" ".join(unescape(summary).split()),
                    points=traffic,
                )
            )
            if self.source.max_items and len(items) >= self.source.max_items:
                break
        return items

    def _parse_github_html(self, html: str) -> list[RawItem]:
        now = datetime.now(timezone.utc)
        items: list[RawItem] = []
        for block in _GH_REPO_RE.findall(html):
            href_m = _GH_HREF_RE.search(block)
            if not href_m:
                continue
            repo = href_m.group(1).strip("/")
            desc_m = _GH_DESC_RE.search(block)
            desc = " ".join(unescape(_TAG_STRIP_RE.sub(" ", desc_m.group(1))).split()) if desc_m else ""
            stars_m = _GH_STARS_RE.search(block)
            stars_today = int(stars_m.group(1).replace(",", "")) if stars_m else 0
            title = f"{repo}: {desc}" if desc else repo
            items.append(
                RawItem(
                    title=title[:140],
                    url=f"https://github.com/{repo}",
                    source=self.source.name,
                    kind="trends",
                    lane=self.source.lane,
                    scope=self.source.scope,
                    weight=self.source.weight,
                    official=self.source.official,
                    published=now,
                    summary=desc,
                    points=stars_today,
                )
            )
            if self.source.max_items and len(items) >= self.source.max_items:
                break
        return items

    def _parse_github_json(self, payload: dict) -> list[RawItem]:
        now = datetime.now(timezone.utc)
        items: list[RawItem] = []
        for repo in payload.get("items") or []:
            full_name = (repo.get("full_name") or "").strip()
            url = (repo.get("html_url") or "").strip()
            if not full_name or not url:
                continue
            desc = (repo.get("description") or "").strip()
            items.append(
                RawItem(
                    title=f"{full_name}: {desc}"[:140] if desc else full_name,
                    url=url,
                    source=self.source.name,
                    kind="trends",
                    lane=self.source.lane,
                    scope=self.source.scope,
                    weight=self.source.weight,
                    official=self.source.official,
                    published=now,
                    summary=desc,
                    points=int(repo.get("stargazers_count") or 0),
                )
            )
            if self.source.max_items and len(items) >= self.source.max_items:
                break
        return items
