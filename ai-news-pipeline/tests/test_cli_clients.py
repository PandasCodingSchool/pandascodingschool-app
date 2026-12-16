from __future__ import annotations

import json
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
import pytest
import yaml

from ainews import cli
from ainews.collectors import collect_all
from ainews.config import LLMSettings
from ainews.llm import LLMError, OllamaClient, OpenAICompatibleClient, build_client

from .conftest import NOW, make_fetcher, source

ROOT = Path(__file__).resolve().parents[1]


# ---- CLI --------------------------------------------------------------------

@pytest.fixture
def cfg(tmp_path, sources, routes, monkeypatch, settings):
    """A temporary config folder plus a fake internet behind the CLI's Fetcher."""
    config_dir = tmp_path / "config"
    config_dir.mkdir()
    shutil.copy(ROOT / "config" / "settings.yaml", config_dir / "settings.yaml")
    shutil.copy(ROOT / "config" / "site_index.yaml", config_dir / "site_index.yaml")
    data = yaml.safe_load((config_dir / "settings.yaml").read_text())
    data["run"].update(output_dir=str(tmp_path / "out"), request_delay_seconds=0, retries=0)
    (config_dir / "settings.yaml").write_text(yaml.dump(data))
    (config_dir / "sources.yaml").write_text(
        yaml.dump({"sources": [s.model_dump(exclude_none=True) for s in sources]})
    )
    monkeypatch.setattr(cli, "Fetcher", lambda run: make_fetcher(settings, routes))
    return config_dir


def test_cli_run_then_validate(cfg, tmp_path, capsys):
    assert cli.main(["run", "--config-dir", str(cfg), "--date", "2026-12-06", "--no-images"]) == 0
    out = capsys.readouterr().out
    assert "1 kept" in out and "digest.md" in out
    day = tmp_path / "out" / "2026-12-06"
    assert (day / "digest.md").is_file() and list((day / "posts").glob("*.md"))

    assert cli.main(["validate", str(day)]) == 0                     # warnings only
    assert cli.main(["validate", str(day), "--strict"]) == 1         # TODOs fail in strict mode
    assert "TODO" in capsys.readouterr().out


def test_cli_dry_run_writes_nothing(cfg, tmp_path, capsys):
    assert cli.main(["run", "--config-dir", str(cfg), "--date", "2026-12-06", "--dry-run"]) == 0
    assert "Dry run" in capsys.readouterr().out
    assert not (tmp_path / "out").exists()


def test_cli_collect_and_rank_print_tables(cfg, capsys):
    assert cli.main(["collect", "--config-dir", str(cfg)]) == 0
    assert "Ergo" in capsys.readouterr().out
    assert cli.main(["rank", "--config-dir", str(cfg)]) == 0
    out = capsys.readouterr().out
    assert "score" in out and "lane" in out and "News lane:" in out and "Ergo" in out


def test_cli_add_creates_post_and_handles_error(cfg, settings, monkeypatch, capsys):
    from .conftest import read_fixture

    url = "https://status.cloud.example/incidents/azure-dns-outage"
    monkeypatch.setattr(cli, "Fetcher", lambda run: make_fetcher(settings, {url: read_fixture("article_incident.html")}))
    assert cli.main(["add", url, "--type", "incident", "--date", "2026-12-06", "--config-dir", str(cfg)]) == 0
    assert "Added incident post:" in capsys.readouterr().out

    monkeypatch.setattr(cli, "Fetcher", lambda run: make_fetcher(settings, {}))
    assert cli.main(["add", "https://missing.example/404", "--date", "2026-12-06", "--config-dir", str(cfg)]) == 2
    assert "error:" in capsys.readouterr().err


def test_cli_explain_and_grep(cfg, capsys):
    fixture = ROOT / "tests" / "fixtures" / "ranking_2026-12-16b.json"
    assert cli.main(["explain", "skydive", "--fixture", str(fixture)]) == 0
    out = capsys.readouterr().out
    assert "Meet Skydive" in out
    assert "Type:" in out
    assert "rule=" in out
    assert "Launch: YES" in out
    assert "Breaking:" in out
    assert "Kept: YES" in out
    assert "Cluster reason:" in out

    assert cli.main(["clusters", "--fixture", str(fixture)]) == 0
    out_clusters = capsys.readouterr().out
    assert "Cluster health:" in out_clusters
    assert "size" in out_clusters and "domains" in out_clusters and "titles" in out_clusters
    assert "NemesIIS" in out_clusters

    fixture_a = ROOT / "tests" / "fixtures" / "ranking_2026-12-16.json"
    assert cli.main(["explain", "LG's RGB LED TVs", "--fixture", str(fixture_a)]) == 0
    out_noise = capsys.readouterr().out
    assert "FILTERED" in out_noise and "Kept: NO" in out_noise

    assert cli.main(["collect", "--grep", "Ergo", "--config-dir", str(cfg)]) == 0
    assert "Ergo" in capsys.readouterr().out
    assert cli.main(["rank", "--grep", "Ergo", "--config-dir", str(cfg)]) == 0
    assert "Ergo" in capsys.readouterr().out


def test_cli_run_fails_loudly_when_every_source_is_unreachable(cfg, settings, monkeypatch, capsys):
    monkeypatch.setattr(cli, "Fetcher", lambda run: make_fetcher(settings, {}))
    assert cli.main(["run", "--config-dir", str(cfg), "--dry-run"]) == 1
    assert "no items were collected" in capsys.readouterr().err


def test_cli_render_to_screen_and_file(tmp_path, capsys):
    sample = ROOT / "samples" / "news-item-example.json"
    assert cli.main(["render", str(sample)]) == 0
    assert capsys.readouterr().out.startswith('---\ntitle: "Amazon launches Ergo')
    target = tmp_path / "post.md"
    assert cli.main(["render", str(sample), "-o", str(target)]) == 0
    assert target.read_text().startswith("---")


def test_cli_errors_return_exit_code_2(tmp_path, capsys):
    assert cli.main(["validate", str(tmp_path / "missing")]) == 2
    assert cli.main(["run", "--config-dir", str(tmp_path)]) == 2
    assert "error:" in capsys.readouterr().err


# ---- Reddit -----------------------------------------------------------------

def test_reddit_collector(settings):
    ts = int((NOW - timedelta(hours=3)).timestamp())
    listing = {"data": {"children": [
        {"data": {"title": "New open model released", "url_overridden_by_dest": "https://lab.example/post",
                  "created_utc": ts, "score": 250, "num_comments": 80, "selftext": ""}},
        {"data": {"title": "Pinned rules", "stickied": True, "created_utc": ts}},
        {"data": {"title": "Old post", "created_utc": ts - 10 * 86400, "permalink": "/r/x/old"}},
        {"data": {"title": "Discussion thread", "permalink": "/r/x/abc", "created_utc": ts, "score": 5}},
    ]}}
    fetcher = make_fetcher(settings, {"https://reddit.example/top.json": listing})
    src = source("Reddit", "reddit", "https://reddit.example/top.json", 0.4)
    items, errors = collect_all([src], fetcher, NOW - timedelta(hours=36))
    assert errors == []
    assert [i.title for i in items] == ["New open model released", "Discussion thread"]
    assert items[0].points == 250 and items[0].display_source == "lab.example"
    assert items[1].url == "https://www.reddit.com/r/x/abc"


def test_bad_reddit_response_is_reported_not_raised(settings):
    fetcher = make_fetcher(settings, {"https://reddit.example/top.json": {"oops": 1}})
    _, errors = collect_all([source("Reddit", "reddit", "https://reddit.example/top.json")], fetcher, NOW - timedelta(days=1))
    assert errors and "Reddit" in errors[0]


# ---- LLM HTTP clients ------------------------------------------------------

def http_client(handler):
    return httpx.Client(transport=httpx.MockTransport(handler))


def test_ollama_client_request_and_reply():
    seen = {}

    def handler(request):
        seen["url"], seen["body"] = str(request.url), json.loads(request.content)
        return httpx.Response(200, json={"message": {"content": '{"tldr": "ok"}'}})

    client = OllamaClient(LLMSettings(enabled=True, model="m1"), http_client(handler))
    assert client.complete("sys", "user") == '{"tldr": "ok"}'
    assert seen["url"] == "http://localhost:11434/api/chat"
    assert seen["body"]["model"] == "m1" and seen["body"]["stream"] is False
    assert [m["role"] for m in seen["body"]["messages"]] == ["system", "user"]


def test_ollama_down_raises_llm_error():
    def handler(request):
        raise httpx.ConnectError("refused")

    with pytest.raises(LLMError, match="Ollama"):
        OllamaClient(LLMSettings(enabled=True), http_client(handler)).complete("s", "u")


def test_openai_compatible_client_sends_key_but_never_leaks_it(monkeypatch):
    monkeypatch.setenv("AINEWS_LLM_API_KEY", "sk-secret-123")
    seen = {}

    def ok(request):
        seen["auth"], seen["url"] = request.headers["authorization"], str(request.url)
        return httpx.Response(200, json={"choices": [{"message": {"content": "{}"}}]})

    cfg = LLMSettings(enabled=True, provider="openai_compatible", base_url="https://api.example/v1/", model="x")
    assert OpenAICompatibleClient(cfg, http_client(ok)).complete("s", "u") == "{}"
    assert seen == {"auth": "Bearer sk-secret-123", "url": "https://api.example/v1/chat/completions"}

    def fail(request):
        return httpx.Response(401, json={"error": "bad key sk-secret-123"})

    with pytest.raises(LLMError) as err:
        OpenAICompatibleClient(cfg, http_client(fail)).complete("s", "u")
    assert "sk-secret-123" not in str(err.value)


def test_build_client_picks_provider(monkeypatch):
    monkeypatch.setenv("AINEWS_LLM_API_KEY", "k")
    assert isinstance(build_client(LLMSettings(provider="ollama")), OllamaClient)
    assert isinstance(build_client(LLMSettings(provider="openai_compatible")), OpenAICompatibleClient)
