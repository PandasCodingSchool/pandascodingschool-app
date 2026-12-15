from __future__ import annotations

import httpx
import pytest
import yaml

from ainews.config import ConfigError, Settings, load_settings, load_sources
from ainews.fetch import Fetcher, FetchError

from .conftest import make_fetcher


def test_real_config_files_load():
    settings = load_settings()
    sources = load_sources()
    assert settings.run.max_posts_per_day >= 1
    assert sources and all(s.url.startswith("http") for s in sources)
    assert not settings.llm.enabled  # LLM must be opt-in


def test_weights_must_sum_to_one():
    with pytest.raises(ValueError):
        Settings.model_validate({"scoring": {"weights": {"source": 0.9}}})


def test_unknown_setting_is_rejected(tmp_path):
    (tmp_path / "settings.yaml").write_text(yaml.dump({"run": {"lookback_hourz": 5}}))
    with pytest.raises(ConfigError):
        load_settings(tmp_path)


def test_missing_config_gives_clear_error(tmp_path):
    with pytest.raises(ConfigError, match="not found"):
        load_sources(tmp_path)


def test_fetch_retries_then_succeeds(settings):
    attempts = []

    def flaky(request):
        attempts.append(1)
        return httpx.Response(503) if len(attempts) == 1 else httpx.Response(200, text="ok")

    fetcher = make_fetcher(settings, {"https://x.example/a": flaky})
    assert fetcher.get("https://x.example/a").text == "ok"
    assert len(attempts) == 2


def test_fetch_gives_up_on_client_error(settings):
    fetcher = make_fetcher(settings, {})
    with pytest.raises(FetchError, match="404"):
        fetcher.get("https://x.example/missing")


def test_robots_txt_blocks_and_allows(settings):
    robots = "User-agent: *\nDisallow: /private/\n"
    fetcher = make_fetcher(
        settings,
        {
            "https://x.example/robots.txt": robots,
            "https://x.example/private/page": "secret",
            "https://x.example/public/page": "hello",
        },
    )
    with pytest.raises(FetchError, match="robots"):
        fetcher.get("https://x.example/private/page", respect_robots=True)
    assert fetcher.get("https://x.example/public/page", respect_robots=True).text == "hello"


def test_robots_403_means_blocked(settings):
    fetcher = make_fetcher(settings, {"https://x.example/robots.txt": (403, "no"), "https://x.example/p": "x"})
    assert not fetcher.allowed("https://x.example/p")


def test_rate_limit_waits_between_requests_to_same_host(settings):
    settings.run.request_delay_seconds = 1.0
    slept: list[float] = []
    now = [100.0]

    def handler(request):
        return httpx.Response(200, text="ok")

    fetcher = Fetcher(
        settings.run,
        transport=httpx.MockTransport(handler),
        sleep=lambda s: (slept.append(s), now.__setitem__(0, now[0] + s)),
        clock=lambda: now[0],
    )
    fetcher.get("https://x.example/1")
    fetcher.get("https://x.example/2")
    fetcher.get("https://y.example/1")  # different host: no wait
    assert len(slept) == 1 and slept[0] == pytest.approx(1.0)


def test_fetch_429_honours_retry_after_capped(settings):
    slept: list[float] = []
    calls = [0]

    def handler(request):
        calls[0] += 1
        if calls[0] == 1:
            return httpx.Response(429, headers={"Retry-After": "120"})
        return httpx.Response(200, text="recovered")

    fetcher = Fetcher(
        settings.run,
        transport=httpx.MockTransport(handler),
        sleep=slept.append,
        clock=lambda: 0.0,
    )
    resp = fetcher.get("https://x.example/rate")
    assert resp.text == "recovered"
    assert calls[0] == 2
    assert slept == [30.0]


def test_fetch_429_without_retry_after_fails_after_one_retry(settings):
    slept: list[float] = []
    calls = [0]

    def handler(request):
        calls[0] += 1
        return httpx.Response(429)

    fetcher = Fetcher(
        settings.run,
        transport=httpx.MockTransport(handler),
        sleep=slept.append,
        clock=lambda: 0.0,
    )
    with pytest.raises(FetchError, match="429"):
        fetcher.get("https://x.example/rate")
    assert calls[0] == 2
    assert slept == [1.0]
