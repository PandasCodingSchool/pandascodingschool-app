from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
import pytest

from ainews.config import Settings, SourceConfig, load_settings
from ainews.fetch import Fetcher

FIXTURES = Path(__file__).parent / "fixtures"
NOW = datetime(2026, 12, 6, 12, 0, tzinfo=timezone.utc)


@pytest.fixture
def settings() -> Settings:
    cfg = load_settings()
    cfg.run.request_delay_seconds = 0
    cfg.run.retries = 1
    return cfg


def read_fixture(name: str) -> str:
    return (FIXTURES / name).read_text(encoding="utf-8")


def make_fetcher(settings: Settings, routes: dict[str, Any]) -> Fetcher:
    """A Fetcher whose network is a dict of URL -> body, (status, body) or a callable.

    Query strings are ignored when matching. Unknown URLs return 404, so robots.txt is
    treated as missing (everything allowed) unless a route says otherwise.
    """
    calls: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url.copy_with(query=None))
        calls.append(str(request.url))
        route = routes.get(url)
        if route is None:
            return httpx.Response(404, text="not found")
        if callable(route):
            return route(request)
        status, body = route if isinstance(route, tuple) else (200, route)
        if isinstance(body, (dict, list)):
            return httpx.Response(status, json=body)
        return httpx.Response(status, content=body if isinstance(body, bytes) else str(body).encode())

    fetcher = Fetcher(settings.run, transport=httpx.MockTransport(handler), sleep=lambda s: None)
    fetcher.calls = calls  # type: ignore[attr-defined]
    return fetcher


def source(name: str, type_: str = "rss", url: str = "", weight: float = 0.5, **kw: Any) -> SourceConfig:
    return SourceConfig(name=name, type=type_, url=url, weight=weight, **kw)


@pytest.fixture
def routes() -> dict[str, Any]:
    """A small fake internet used by the end-to-end tests."""
    article = read_fixture("article_ergo.html")
    return {
        "https://official.example/feed.xml": read_fixture("feed_official.xml"),
        "https://news.example/feed.xml": read_fixture("feed_news.xml"),
        "https://minor.example/feed.xml": read_fixture("feed_minor.xml"),
        "https://hn.example/api/search": read_fixture("hn.json"),
        "https://broken.example/feed.xml": (500, "server error"),
        "https://official.example/blog/ergo": article,
        "https://news.example/ergo-launch": article,
        "https://minor.example/webinars": "<html><body><p>Sign up.</p></body></html>",
    }


@pytest.fixture
def sources() -> list[SourceConfig]:
    return [
        source("Official Blog", url="https://official.example/feed.xml", weight=1.0, official=True),
        source("News Site", url="https://news.example/feed.xml", weight=0.6),
        source("Minor Blog", url="https://minor.example/feed.xml", weight=0.3),
        source("Hacker News", "hn", "https://hn.example/api/search", 0.5, query="Ergo", min_points=50),
        source("Broken Feed", url="https://broken.example/feed.xml", weight=0.5),
    ]
