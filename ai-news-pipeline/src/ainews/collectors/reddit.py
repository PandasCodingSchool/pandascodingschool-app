"""Reddit collector (public JSON listing; keep it polite and off unless needed)."""

from __future__ import annotations

from datetime import datetime, timezone

from ..models import RawItem
from ..text import strip_html
from .base import Collector, CollectorError


class RedditCollector(Collector):
    kind = "reddit"

    def collect(self, since: datetime) -> list[RawItem]:
        data = self.fetcher.get(self.source.url).json()
        try:
            children = data["data"]["children"]
        except (KeyError, TypeError) as exc:
            raise CollectorError("unexpected Reddit response") from exc
        items: list[RawItem] = []
        for child in children:
            post = child.get("data", {})
            if post.get("stickied") or not post.get("title") or not post.get("created_utc"):
                continue
            published = datetime.fromtimestamp(post["created_utc"], tz=timezone.utc)
            if published < since:
                continue
            permalink = post.get("permalink") or ""
            url = post.get("url_overridden_by_dest") or (
                f"https://www.reddit.com{permalink}" if permalink else ""
            )
            if not url:
                continue
            items.append(
                self.make_item(
                    title=strip_html(post["title"]),
                    url=url,
                    published=published,
                    summary=strip_html(post.get("selftext"))[:500],
                    points=int(post.get("score") or 0),
                    comments=int(post.get("num_comments") or 0),
                )
            )
        if self.source.max_items:
            items = items[: self.source.max_items]
        return items
