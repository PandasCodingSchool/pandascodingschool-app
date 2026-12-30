from __future__ import annotations

import json
from datetime import date

from ainews.pipeline import run
from ainews.validate import parse_front_matter, validate_dir

from .conftest import NOW, make_fetcher

PAGES = [{"title": "Amazon Ergo review", "url": "https://pandascodingschool.com/tools/amazon-ergo", "tags": ["open-weights", "aws"]}]


def do_run(settings, sources, routes, tmp_path, **kw):
    fetcher = make_fetcher(settings, routes)
    return run(settings, sources, fetcher=fetcher, now=NOW, run_date=date(2026, 12, 6),
               site_pages=PAGES, output_root=tmp_path, **kw)


def snapshot(folder):
    return {str(p.relative_to(folder)): p.read_bytes() for p in sorted(folder.rglob("*")) if p.is_file()}


def test_end_to_end_creates_expected_folder(settings, sources, routes, tmp_path):
    result = do_run(settings, sources, routes, tmp_path)
    out = result.out_dir
    assert out == tmp_path / "2026-12-06"
    assert {p.name for p in out.iterdir()} == {
        "digest.md",
        "amazon-launches-ergo-its-first-open-weight-ai",
        "run.log",
    }

    # three sources about Ergo become one story; the webinar story is dropped by score
    kept = [s for s in result.ranked if s.kept]
    assert len(kept) == 1 and "Ergo" in kept[0].title
    assert any("webinar" in s.title.lower() and not s.kept for s in result.ranked)
    assert len(kept[0].items) == 2  # HN copy merged into the official item by URL

    posts = list(out.glob("*/post.md"))
    assert [p.parent.name for p in posts] == ["amazon-launches-ergo-its-first-open-weight-ai"]
    front, body = parse_front_matter(posts[0].read_text(encoding="utf-8"))
    assert front["type"] == "release" and "open-weights" in front["tags"]
    assert [s["url"] for s in front["sources"]] == ["https://official.example/blog/ergo", "https://news.example/ergo-launch"]
    assert "Size: 1.1 trillion parameters" in body and "Pricing: $1 per million input tokens" in body
    assert "Context window: 1 million-token\n" in body
    assert "_TODO: rewrite in your own words. Source text is in work/" in body
    assert "Amazon introduced Ergo on December 1" not in body
    assert "pandascodingschool.com/tools/amazon-ergo" in body  # related link
    assert "_TODO:" in body  # human slots left open


def test_digest_lists_scores_flags_and_errors(settings, sources, routes, tmp_path):
    digest = (do_run(settings, sources, routes, tmp_path).out_dir / "digest.md").read_text(encoding="utf-8")
    assert "## Kept: News" in digest and "## Kept: Incidents" in digest and "## Not kept" in digest
    assert "has_todo" in digest and "rewrite_needed" in digest
    assert "Broken Feed" in digest  # the failing source is reported, not fatal


def test_work_record_holds_text_facts_and_valid_schema(settings, sources, routes, tmp_path):
    out = do_run(settings, sources, routes, tmp_path).out_dir
    work = json.loads(next(out.glob("*/work.json")).read_text(encoding="utf-8"))
    assert "55 billion active parameters" in work["extracted_text"]
    assert any(f["kind"] == "params" for f in work["facts_debug"])
    assert set(work["score_breakdown"]) == {"source", "recency", "coverage", "community", "keywords"}


def test_generated_posts_pass_validation_with_todo_warnings(settings, sources, routes, tmp_path):
    out = do_run(settings, sources, routes, tmp_path).out_dir
    results = validate_dir(out)
    assert results and all(not r.errors for r in results)
    assert all(r.status == "WARN" for r in results)


def test_rerun_overwrites_cleanly_and_is_identical(settings, sources, routes, tmp_path):
    first = snapshot(do_run(settings, sources, routes, tmp_path).out_dir)
    stale = tmp_path / "2026-12-06" / "stale-topic" / "post.md"
    stale.parent.mkdir(parents=True, exist_ok=True)
    stale.write_text("old")
    second = snapshot(do_run(settings, sources, routes, tmp_path).out_dir)
    assert not stale.exists()
    assert first == second


def test_dry_run_writes_nothing(settings, sources, routes, tmp_path):
    result = do_run(settings, sources, routes, tmp_path, dry_run=True)
    assert result.out_dir is None and not list(tmp_path.iterdir())
    assert result.posts  # still processed


def test_run_survives_a_story_whose_page_cannot_be_fetched(settings, sources, routes, tmp_path):
    for url in ("https://official.example/blog/ergo", "https://news.example/ergo-launch"):
        routes.pop(url)
    result = do_run(settings, sources, routes, tmp_path)
    post = result.posts[0]
    assert post.flags["extraction_failed"] and post.record["summary_short"]
    assert "extraction_failed" in (result.out_dir / "digest.md").read_text(encoding="utf-8")


def test_limit_caps_posts(settings, sources, routes, tmp_path):
    assert len(do_run(settings, sources, routes, tmp_path, limit=1).posts) == 1


class FakeLLM:
    def complete(self, system, user):
        return json.dumps({
            "tldr": "Amazon shipped Ergo, an open-weight coding model.",
            "what_happened": "Amazon released a model with 1.1 trillion parameters and 42 experts.",
            "why_it_matters": "You can self-host it.",
        })


def test_llm_output_is_used_and_invented_numbers_are_flagged(settings, sources, routes, tmp_path):
    result = do_run(settings, sources, routes, tmp_path, llm_client=FakeLLM())
    post = result.posts[0]
    assert post.record["tldr"].startswith("Amazon shipped Ergo")
    assert post.flags["needs_review"] and post.flags["unverified_numbers"] == ["42"]
    assert not post.flags["rewrite_needed"]
    digest = (result.out_dir / "digest.md").read_text(encoding="utf-8")
    assert "needs_review" in digest
    assert validate_dir(result.out_dir)[0].status == "WARN"


def test_incident_fixture_end_to_end(settings, tmp_path):
    from .conftest import read_fixture, source

    inc_source = source(
        "Cloud Status",
        "rss",
        "https://status.cloud.example/feed.atom",
        0.9,
        official=True,
        lane="incident",
        status_page=True,
    )
    inc_routes = {
        "https://status.cloud.example/feed.atom": read_fixture("feed_incident.xml"),
        "https://status.cloud.example/incidents/azure-dns-outage": read_fixture("article_incident.html"),
    }
    result = do_run(settings, [inc_source], inc_routes, tmp_path)
    assert len(result.posts) == 1
    post = result.posts[0]
    assert post.record["item_type"] == "incident"
    assert post.flags.get("incident") is True
    assert "## What Is Affected" in post.markdown
    assert "## Status and Cause" in post.markdown
    assert "## What Developers Should Do" in post.markdown
    assert "## Why It Matters for Builders" not in post.markdown
    assert "reported" in post.markdown and "according to" in post.markdown
    assert any(f.startswith("Impact: ") for f in post.record["key_facts"])
    val = validate_dir(result.out_dir)
    assert len(val) == 1 and not val[0].errors


def test_weak_day_warning_appears_in_digest_with_runner_ups(settings, tmp_path):
    from .conftest import read_fixture, source

    settings.run.weak_day_threshold = 90
    settings.run.min_score = 90
    src = source("arXiv", "arxiv", "https://arxiv.example/feed.xml", 0.4)
    routes = {"https://arxiv.example/feed.xml": read_fixture("feed_arxiv.xml")}
    result = do_run(settings, [src], routes, tmp_path)
    digest = (result.out_dir / "digest.md").read_text(encoding="utf-8")
    assert "Weak day: the best story scored" in digest
    assert "Check the runner-ups and consider adding a story manually." in digest
    assert "Top runner-ups:" in digest
    assert "highest:" in digest


def test_add_url_success_and_duplicate_slug(settings, tmp_path):
    from ainews.pipeline import add_url
    from .conftest import NOW, make_fetcher, read_fixture

    url = "https://status.cloud.example/incidents/azure-dns-outage"
    fetcher = make_fetcher(settings, {url: read_fixture("article_incident.html")})
    post1, out_dir = add_url(
        url,
        settings,
        fetcher=fetcher,
        now=NOW,
        run_date=NOW.date(),
        lane="incident",
        output_root=tmp_path,
    )
    slug1 = post1.record["slug"]
    assert post1.record["item_type"] == "incident"
    assert post1.flags.get("manual") is True
    assert (out_dir / slug1 / "post.md").is_file()
    assert (out_dir / slug1 / "work.json").is_file()
    assert (out_dir / slug1 / "carousel.html").is_file()
    assert "## Manually added" in (out_dir / "digest.md").read_text(encoding="utf-8")

    # Adding the same URL/title again must not overwrite the first file
    post2, _ = add_url(
        url,
        settings,
        fetcher=fetcher,
        now=NOW,
        run_date=NOW.date(),
        lane="incident",
        output_root=tmp_path,
    )
    assert post2.record["slug"] == f"{slug1}-2"
    assert (out_dir / slug1 / "post.md").is_file()
    assert (out_dir / f"{slug1}-2" / "post.md").is_file()


def test_add_url_blocked_by_robots_fails_clearly(settings, tmp_path):
    import pytest
    from ainews.fetch import FetchError
    from ainews.pipeline import add_url
    from .conftest import NOW, make_fetcher, read_fixture

    url = "https://blocked.example/private/post"
    fetcher = make_fetcher(
        settings,
        {
            "https://blocked.example/robots.txt": "User-agent: *\nDisallow: /private/\n",
            url: read_fixture("article_incident.html"),
        },
    )
    with pytest.raises(FetchError, match="robots"):
        add_url(url, settings, fetcher=fetcher, now=NOW, run_date=NOW.date(), output_root=tmp_path)


def test_run_with_pin_includes_pinned_url(settings, sources, routes, tmp_path):
    from ainews.pipeline import run as run_pipeline
    from .conftest import NOW, make_fetcher, read_fixture

    pin_url = "https://status.cloud.example/incidents/azure-dns-outage"
    all_routes = dict(routes)
    all_routes[pin_url] = read_fixture("article_incident.html")
    result = run_pipeline(
        settings,
        sources,
        fetcher=make_fetcher(settings, all_routes),
        now=NOW,
        run_date=NOW.date(),
        output_root=tmp_path,
        pins=[pin_url],
    )
    slugs = [p.record["slug"] for p in result.posts]
    assert any("azure" in s for s in slugs)
    pinned_post = next(p for p in result.posts if "azure" in p.record["slug"])
    assert pinned_post.flags.get("manual") is True
