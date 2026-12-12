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
    assert {p.name for p in out.iterdir()} == {"digest.md", "posts", "work", "run.log"}

    # three sources about Ergo become one story; the webinar story is dropped by score
    kept = [s for s in result.ranked if s.kept]
    assert len(kept) == 1 and "Ergo" in kept[0].title
    assert any("webinar" in s.title.lower() and not s.kept for s in result.ranked)
    assert len(kept[0].items) == 2  # HN copy merged into the official item by URL

    posts = list((out / "posts").glob("*.md"))
    assert [p.stem for p in posts] == ["amazon-launches-ergo-its-first-open-weight-ai"]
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
    assert "## Kept stories" in digest and "## Not kept" in digest
    assert "has_todo" in digest and "rewrite_needed" in digest
    assert "Broken Feed" in digest  # the failing source is reported, not fatal


def test_work_record_holds_text_facts_and_valid_schema(settings, sources, routes, tmp_path):
    out = do_run(settings, sources, routes, tmp_path).out_dir
    work = json.loads(next((out / "work").glob("*.json")).read_text(encoding="utf-8"))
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
    stale = tmp_path / "2026-12-06" / "posts" / "stale.md"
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
