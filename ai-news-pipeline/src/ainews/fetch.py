"""HTTP client with timeouts, retries, per-host rate limiting and robots.txt checks."""

from __future__ import annotations

import logging
import time
from typing import Any, Callable
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

import httpx

from .config import RunSettings

log = logging.getLogger("ainews.fetch")


MAX_RETRY_AFTER_SECONDS = 30.0


def _parse_retry_after(header: str | None) -> float | None:
    """Parse a numeric Retry-After header (seconds), capped at MAX_RETRY_AFTER_SECONDS."""
    if not header:
        return None
    try:
        seconds = float(header.strip())
    except ValueError:
        return None
    return max(0.0, min(MAX_RETRY_AFTER_SECONDS, seconds))


class FetchError(Exception):
    """A request failed, was blocked, or returned an error status."""


class Fetcher:
    def __init__(
        self,
        run: RunSettings,
        transport: httpx.BaseTransport | None = None,
        sleep: Callable[[float], None] = time.sleep,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.run = run
        self.sleep = sleep
        self.clock = clock
        self.ua_token = run.user_agent.split("/")[0].strip() or "*"
        self.client = httpx.Client(
            headers={"User-Agent": run.user_agent, "Accept": "*/*"},
            timeout=httpx.Timeout(run.read_timeout_seconds, connect=run.connect_timeout_seconds),
            follow_redirects=True,
            transport=transport,
        )
        self._last_request: dict[str, float] = {}
        self._robots: dict[str, RobotFileParser] = {}

    def close(self) -> None:
        self.client.close()

    def _wait(self, host: str) -> None:
        """Keep at least `request_delay_seconds` between requests to one host."""
        last = self._last_request.get(host)
        if last is not None:
            gap = self.run.request_delay_seconds - (self.clock() - last)
            if gap > 0:
                self.sleep(gap)
        self._last_request[host] = self.clock()

    def allowed(self, url: str) -> bool:
        """Check robots.txt. Unreachable or missing robots.txt means allowed; 401/403 means blocked."""
        parts = urlparse(url)
        origin = f"{parts.scheme}://{parts.netloc}"
        parser = self._robots.get(origin)
        if parser is None:
            parser = RobotFileParser()
            self._wait(parts.netloc)
            try:
                resp = self.client.get(f"{origin}/robots.txt")
                if resp.status_code == 200:
                    parser.parse(resp.text.splitlines())
                elif resp.status_code in (401, 403):
                    parser.disallow_all = True
                else:
                    parser.allow_all = True
            except httpx.HTTPError as exc:
                log.debug("robots.txt unreachable for %s: %s", origin, exc)
                parser.allow_all = True
            self._robots[origin] = parser
        return parser.can_fetch(self.ua_token, url)

    def get(
        self, url: str, *, params: dict[str, Any] | None = None, respect_robots: bool = False
    ) -> httpx.Response:
        if respect_robots and not self.allowed(url):
            raise FetchError(f"blocked by robots.txt: {url}")
        host = urlparse(url).netloc
        last_error: Exception | None = None
        retried_429 = False
        attempt = 0
        while attempt <= self.run.retries:
            self._wait(host)
            try:
                resp = self.client.get(url, params=params)
            except httpx.TransportError as exc:
                last_error = exc
            else:
                if resp.status_code < 400:
                    return resp
                if resp.status_code == 429:
                    if not retried_429:
                        retried_429 = True
                        delay = _parse_retry_after(resp.headers.get("Retry-After"))
                        if delay is None:
                            delay = 1.0
                        log.warning("HTTP 429 for %s; waiting %.1fs before one retry", url, delay)
                        self.sleep(delay)
                        continue
                    raise FetchError(f"HTTP 429 (rate limited) for {url}")
                if resp.status_code < 500:
                    raise FetchError(f"HTTP {resp.status_code} for {url}")
                last_error = FetchError(f"HTTP {resp.status_code}")
            if attempt < self.run.retries:
                self.sleep(0.5 * 2**attempt)
            attempt += 1
        raise FetchError(f"request failed after retries: {url} ({last_error})") from last_error
