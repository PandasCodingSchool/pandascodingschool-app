"""Tests for deterministic answer-first SEO generation, validation, digest, and social."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from ainews.config import SeoSettings, Settings
from ainews.digest import build_digest
from ainews.models import RawItem, Story
from ainews.seo import (
    TODO_ANSWER,
    build_answer,
    build_description,
    build_seo_titles,
)
from ainews.social import build_caption
from ainews.validate import validate_post


def _mistral_record() -> dict:
    return {
        "title": "Mistral 5: Nano & Flash Open-Weight MoE Models",
        "slug": "mistral-5-nano-flash-guide",
        "date": "2026-12-17",
        "item_type": "release",
        "score": 82.0,
        "tags": ["mistral", "open-weights", "llm"],
        "sources": [{"name": "Mistral AI", "url": "https://mistral.ai/news/mistral-5/"}],
        "summary_short": "Mistral released open-weight MoE models Mistral 5 Nano and Flash with 1M context.",
        "key_facts": [
            "Size: 95B total, 7B active parameters (Nano)",
            "Size: 422B total, 24B active parameters (Flash)",
            "Pricing: $0.21 input / $0.60 output per 1M tokens (Flash)",
            "Context window: 1M tokens",
        ],
        "table_rows": [
            {"label": "Released", "value": "December 17, 2026"},
            {"label": "License", "value": "Mistral Ecosystem Open-Weight 5 (modified MIT)"},
        ],
        "flags": {},
    }


def _write_post(tmp_path: Path, front_overrides: dict | None = None, body: str | None = None) -> Path:
    front = {
        "title": '"Mistral 5: Nano & Flash Open-Weight MoE Models"',
        "seoTitle": '"Mistral 5: Parameters"',
        "description": '"Mistral 5 Nano (95B, 7B active) and Flash (422B, 24B active) offer 1M context at $0.21 input / $0.60 output per 1M tokens under modified MIT."',
        "excerpt": '"Mistral 5 Nano and Flash open-weight MoE models with 1M context and $0.21/1M input pricing."',
        "answer": '"Mistral 5 (release): Size: 95B total, 7B active parameters (Nano); Size: 422B total, 24B active parameters (Flash); Released: December 17, 2026."',
        "date": '"2026-12-17"',
        "category": '"AI News"',
        "type": '"release"',
        "importance": "82.0",
        "tags": '["mistral", "open-weights"]',
        "canonicalUrl": '"https://pandascodingschool.com/news/mistral-5-nano-flash-guide"',
    }
    if front_overrides:
        front.update(front_overrides)

    fm_lines = ["---"]
    for k, v in front.items():
        fm_lines.append(f"{k}: {v}")
    fm_lines.append("sources:")
    fm_lines.append('  - name: "Mistral AI"')
    fm_lines.append('    url: "https://mistral.ai/news/mistral-5/"')
    fm_lines.append("---")

    post_body = body or (
        "\n> **TL;DR:** Mistral previewed Nano and Flash open-weight MoE models on December 17, 2026.\n\n"
        "## Key Facts\n\n"
        "- Size: 95B total, 7B active parameters (Nano)\n"
        "- Size: 422B total, 24B active parameters (Flash)\n"
        "- Pricing: $0.21 input / $0.60 output per 1M tokens (Flash)\n"
        "- Context window: 1M tokens\n"
        "- Released: December 17, 2026\n"
    )
    post_path = tmp_path / "mistral-5-nano-flash-guide.md"
    post_path.write_text("\n".join(fm_lines) + "\n" + post_body, encoding="utf-8")
    return post_path


def test_build_answer_mistral_and_todo_fallback():
    rec = _mistral_record()
    answer, is_todo = build_answer(rec)
    assert not is_todo
    assert 120 <= len(answer) <= 300
    assert "95B" in answer
    assert "[" not in answer and "]" not in answer

    sparse = {
        "title": "Some Quiet Tool Update",
        "item_type": "tool",
        "key_facts": [],
        "table_rows": [],
    }
    todo_ans, todo_flag = build_answer(sparse)
    assert todo_flag is True
    assert todo_ans == TODO_ANSWER


def test_build_seo_titles_and_description():
    rec = _mistral_record()
    seo = SeoSettings()
    facts_text = " ".join(rec["key_facts"])
    best, alts = build_seo_titles(rec["title"], rec["item_type"], facts_text, seo)
    assert len(best) <= seo.title_max
    assert not best.endswith("...")
    assert "Mistral 5" in best
    assert len(alts) == 3

    desc = build_description(rec)
    assert 140 <= len(desc) <= 155


def test_validate_passing_post(tmp_path: Path):
    p = _write_post(tmp_path)
    res = validate_post(p, publish_ready=True)
    assert res.errors == [], res.errors


def test_validate_invented_number_in_answer(tmp_path: Path):
    p = _write_post(
        tmp_path,
        front_overrides={
            "answer": '"Mistral 5 (release): Size: 99B total, 7B active parameters (Nano); Size: 422B total, 24B active parameters (Flash); Released: December 17, 2026."'
        },
    )
    res = validate_post(p, publish_ready=True)
    assert any("99B" in e and "answer" in e for e in res.errors), res.errors


def test_validate_invented_number_in_description(tmp_path: Path):
    p = _write_post(
        tmp_path,
        front_overrides={
            "description": '"Mistral 5 Nano (88B, 7B active) and Flash (422B, 24B active) offer 1M context at $0.21 input / $0.60 output per 1M tokens under modified MIT."'
        },
    )
    res = validate_post(p, publish_ready=True)
    assert any("88B" in e and "description" in e for e in res.errors), res.errors


def test_validate_invented_number_in_seo_title(tmp_path: Path):
    p = _write_post(
        tmp_path,
        front_overrides={"seoTitle": '"Mistral 5: 77B Parameters"'},
    )
    res = validate_post(p, publish_ready=True)
    assert any("77B" in e and "seoTitle" in e for e in res.errors), res.errors


def test_validate_overlong_and_truncated_title(tmp_path: Path):
    p_long = _write_post(
        tmp_path,
        front_overrides={"seoTitle": '"Mistral 5 Open-Weight Mixture of Experts Release Guide for Engineers"'},
    )
    res_long = validate_post(p_long, publish_ready=True)
    assert any("seoTitle too long" in e for e in res_long.errors), res_long.errors

    p_dots = _write_post(
        tmp_path,
        front_overrides={"seoTitle": '"Mistral 5: Open-Weight MoE..."'},
    )
    res_dots = validate_post(p_dots, publish_ready=True)
    assert any("must not end with '...'" in e for e in res_dots.errors), res_dots.errors


def test_social_caption_uses_answer_when_not_todo():
    settings = Settings()
    rec = _mistral_record()
    rec["answer"] = "Mistral 5 Nano (95B) and Flash (422B) shipped December 17, 2026 with 1M context and $0.21/1M input pricing."
    caption = build_caption(rec, settings)
    assert rec["answer"] in caption

    rec_todo = _mistral_record()
    rec_todo["answer"] = TODO_ANSWER
    caption_todo = build_caption(rec_todo, settings)
    assert TODO_ANSWER not in caption_todo


def test_digest_includes_seo_title_and_answer():
    from ainews.pipeline import Post
    from ainews.extract import Extraction

    settings = Settings()
    now = datetime(2026, 12, 25, 10, 0, tzinfo=timezone.utc)
    item = RawItem(
        title="Mistral 5: Nano & Flash Open-Weight MoE Models",
        url="https://mistral.ai/news/mistral-5/",
        source="Mistral AI",
        published=now,
    )
    story = Story(title=item.title, slug="mistral-5-nano-flash-guide", items=[item], score=82.0, kept=True)
    rec = _mistral_record()
    rec["seoTitle"] = "Mistral 5: Release Date"
    rec["answer"] = "Mistral 5 (release): 95B Nano and 422B Flash released December 17, 2026 with 1M context."
    post = Post(story=story, record=rec, markdown="", extraction=Extraction(text="", lead=""), facts_debug=[], flags={})

    class _DummyResult:
        ranked = [story]
        posts = [post]
        filtered = []
        errors = []
        cluster_health = None

    md = build_digest(_DummyResult(), now.date(), now, settings)
    assert "SEO Title: Mistral 5: Release Date" in md
    assert "Answer: Mistral 5 (release):" in md
