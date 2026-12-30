from __future__ import annotations

import base64
import json
import struct
from datetime import date

import pytest

from ainews import cli, pipeline, social
from ainews.pipeline import run
from ainews.social import (
    build_caption,
    build_slides,
    check_caption,
    format_display_date,
    render_carousel_html,
    select_hero_fact,
    split_fact_value,
    write_social_bundle,
)

from .conftest import NOW, make_fetcher


def sample_record(**overrides) -> dict:
    base = {
        "title": "Amazon launches Ergo open-weight model",
        "slug": "amazon-launches-ergo",
        "date": "2026-12-06",
        "item_type": "release",
        "score": 92.0,
        "tags": ["open-weights", "ai-news", "aws"],
        "sources": [{"name": "Official Blog", "url": "https://official.example/ergo", "published": "2026-12-06"}],
        "summary_short": "Amazon released Ergo, an open-weight model for coding and agents across cloud and local setups.",
        "key_facts": [
            "Size: 1.1 trillion parameters",
            "Size: 55 billion active parameters",
            "Context window: 1 million-token",
            "Pricing: $1 per million input tokens",
            "Benchmark: 84.2% on SWE-bench",
            "Extra: trimmed by cap",
        ],
        "table_rows": [],
        "why_it_matters": "Builders can self-host frontier coding weights under an open license.",
    }
    base.update(overrides)
    return base


@pytest.mark.parametrize(
    ("raw", "expected_big", "expected_small"),
    [
        ("1.1 trillion parameters", "1.1T", "parameters"),
        ("55 billion active parameters", "55B", "active parameters"),
        ("1 million-token", "1M", "tokens"),
        ("1 million parameter", "1M", "parameters"),
        ("12 word", "12", "words"),
        ("1 token", "1", "token"),
        ("250 thousand requests per minute", "250K", "requests per minute"),
        ("$1 per million input tokens", "$1", "per million input tokens"),
        ("$50 million Series B", "$50M", "Series B"),
        ("more than 400 tokens per second", "400+", "tokens per second"),
        ("84.2% on SWE-bench Verified", "84.2%", "on SWE-bench Verified"),
        ("Apache-2.0", "Apache-2.0", ""),
    ],
)
def test_split_fact_value_cases(raw, expected_big, expected_small):
    res = split_fact_value(raw)
    assert res["big"] == expected_big
    assert res["small"] == expected_small


def test_split_fact_value_no_number_and_very_long_values():
    no_num = split_fact_value("Amazon Ergo Open-Weights Enterprise Commercial License")
    assert len(no_num["big"]) <= 28
    assert no_num["small"] == ""
    assert not no_num["has_number"]

    long_tail = split_fact_value("42 enterprise connectors spanning workspaces, repositories, and cloud queues today")
    assert long_tail["big"] == "42"
    assert 0 < len(long_tail["small"]) <= 56


def test_date_formatting():
    assert format_display_date("2026-12-06") == "Dec 6, 2026"
    assert format_display_date("2026-01-15") == "Jan 15, 2026"
    assert format_display_date("custom date") == "custom date"
    assert format_display_date("") == ""


def test_hero_fact_selection_priority_order():
    pairs_all = [
        ("Funding", "$50 million Series B"),
        ("Context window", "1 million-token"),
        ("Benchmark", "84.2% on SWE-bench"),
        ("Size", "1.1 trillion parameters"),
        ("Pricing", "$1 per million input tokens"),
    ]
    assert select_hero_fact(pairs_all) == {"value": "$1", "label": "per million input tokens"}

    no_price = pairs_all[:-1]
    assert select_hero_fact(no_price) == {"value": "1.1T", "label": "parameters"}

    no_size = no_price[:-1]
    assert select_hero_fact(no_size) == {"value": "84.2%", "label": "on SWE-bench"}

    no_bench = no_size[:-1]
    assert select_hero_fact(no_bench) == {"value": "1M", "label": "tokens"}

    only_funding = no_bench[:-1]
    assert select_hero_fact(only_funding) == {"value": "$50M", "label": "Series B"}

    assert select_hero_fact([("License", "Apache-2.0")]) is None


def test_duplicate_fact_labels_merged_into_pairs_and_capped(settings):
    settings.social.max_facts = 3
    slides = build_slides(sample_record(), settings)
    assert slides["layout_version"] == 2
    assert slides["cover"]["date"] == "Dec 6, 2026"
    assert slides["facts"]["subject"] == "Amazon launches Ergo open-weight model"
    rows = slides["facts"]["rows"]
    assert len(rows) == 3
    assert rows[0]["label"] == "Size"
    assert rows[0]["items"] == [
        {"big": "1.1T", "small": "parameters"},
        {"big": "55B", "small": "active parameters"},
    ]
    assert rows[1]["label"] == "Context window"
    assert rows[1]["big"] == "1M" and rows[1]["small"] == "tokens"
    assert rows[2]["label"] == "Pricing"
    assert rows[2]["big"] == "$1"
    assert "facts" not in slides["needs_edit"]


def test_labelless_fact_becomes_detail_and_table_fallback(settings):
    slides = build_slides(sample_record(key_facts=["24 GB VRAM local inference"]), settings)
    row = slides["facts"]["rows"][0]
    assert row["label"] == "Detail" and row["big"] == "24" and row["small"] == "GB VRAM local inference"

    from_table = build_slides(
        sample_record(
            key_facts=[],
            table_rows=[{"label": "License", "value": "Apache-2.0"}],
        ),
        settings,
    )
    assert from_table["facts"]["rows"][0]["label"] == "License"
    assert from_table["facts"]["rows"][0]["big"] == "Apache-2.0"
    assert "facts" not in from_table["needs_edit"]


def test_no_facts_gives_visible_todo_and_flags_needs_edit(settings):
    slides = build_slides(sample_record(key_facts=[], table_rows=[]), settings)
    assert slides["facts"]["rows"][0]["big"] == "TODO: add one key fact"
    assert slides["cover"]["hero"] is None
    assert "facts" in slides["needs_edit"]


def test_hook_truncates_at_word_boundary_and_missing_adds_needs_edit(settings):
    slides = build_slides(sample_record(), settings)
    hook = slides["cover"]["hook"]
    assert len(hook) <= 90
    assert not hook.endswith("setu…")
    assert "hook" not in slides["needs_edit"]

    missing_hook = build_slides(sample_record(summary_short="", why_it_matters="Fast local coding."), settings)
    assert missing_hook["cover"]["hook"] == "TODO: one line on why a developer should care"
    assert "hook" in missing_hook["needs_edit"]


def test_takeaway_never_repeats_hook_or_summary_and_uses_record_tag_audience_lines(settings):
    settings.social.handle = "@pandacodingschool"
    settings.social.audience_lines = {
        "open-weights": "Open weights: you can download it and run it yourself.",
        "aws": "Useful if you build or deploy on AWS.",
        "funding": "Shows where the money in AI is going.",
    }

    # Case (a): explicit why_it_matters distinct from hook and summary
    clean = build_slides(sample_record(), settings)
    assert "takeaway" not in clean["needs_edit"]
    assert clean["takeaway"]["text"].startswith("Builders can self-host")
    assert clean["takeaway"]["text"].lower() != clean["cover"]["hook"].lower()
    assert clean["takeaway"]["save_line"] == "Save this for later"
    assert clean["takeaway"]["follow_line"] == "Follow @pandacodingschool for daily AI news"
    assert clean["takeaway"]["source"] == "Official Blog"

    # Case (a) rejected when why_it_matters repeats summary_short / cover.hook -> falls back to (b) tags
    summary = "Amazon released Ergo, an open-weight model."
    repeated = build_slides(
        sample_record(summary_short=summary, why_it_matters=summary.upper(), tags=["open-weights", "aws", "ai-news"]),
        settings,
    )
    assert "takeaway" in repeated["needs_edit"]
    assert repeated["takeaway"]["text"] == (
        "Open weights: you can download it and run it yourself. Useful if you build or deploy on AWS."
    )
    assert "funding" not in repeated["takeaway"]["text"].lower()
    assert repeated["takeaway"]["text"].lower() != repeated["cover"]["hook"].lower()

    # Case (b): missing why_it_matters -> uses only matching tags already on the record (up to 2)
    from_tags = build_slides(sample_record(why_it_matters=None, tags=["aws", "open-weights", "funding"]), settings)
    assert "takeaway" in from_tags["needs_edit"]
    assert from_tags["takeaway"]["text"] == (
        "Useful if you build or deploy on AWS. Open weights: you can download it and run it yourself."
    )

    # Case (c): no why_it_matters and no matching audience tags -> visible TODO (never copies summary_short)
    nothing = build_slides(
        sample_record(why_it_matters="_TODO: write_", tags=["ai-news"], summary_short="Never repeat this summary."),
        settings,
    )
    assert "takeaway" in nothing["needs_edit"]
    assert nothing["takeaway"]["text"] == "TODO: one sentence on why this matters to learners"
    assert "Never repeat this summary." not in nothing["takeaway"]["text"]


def test_headline_size_classes_and_kickers(settings):
    xl = build_slides(sample_record(title="Meet OpenAI Skydive on macOS", item_type="release"), settings)
    large = build_slides(
        sample_record(title="Amazon launches Ergo, its first open-weight coding model", item_type="funding"),
        settings,
    )
    medium = build_slides(
        sample_record(
            title="AWS re:Invent recap shows how developers govern production AI agent fleets safely",
            item_type="incident",
        ),
        settings,
    )
    long_title = (
        "A very long headline explaining how multi-agent orchestration benchmarks shift across cloud inference "
        "providers today"
    )
    small = build_slides(sample_record(title=long_title, item_type="other"), settings)

    assert xl["cover"]["size"] == "xl" and xl["cover"]["kicker"] == "New release"
    assert large["cover"]["size"] == "l" and large["cover"]["kicker"] == "Funding"
    assert medium["cover"]["size"] == "m" and medium["cover"]["kicker"] == "Outage"
    assert small["cover"]["size"] == "s" and small["cover"]["kicker"] == "AI news"
    assert len(small["cover"]["headline"]) <= 110


def test_non_breaking_hyphen_only_in_html_not_slides_json(settings, tmp_path):
    rec = sample_record(title="OpenAI launches open-weight real-time model")
    social_dir = tmp_path / "social" / "hyphen"
    write_social_bundle(rec, settings, social_dir, images=False)

    slides = json.loads((social_dir / "slides.json").read_text(encoding="utf-8"))
    html = (social_dir / "carousel.html").read_text(encoding="utf-8")
    assert slides["cover"]["headline"] == "OpenAI launches open-weight real-time model"
    assert "open\u2011weight real\u2011time" in html


def test_four_facts_render_grid_and_three_render_single_column(settings):
    settings.social.max_facts = 4
    slides_4 = build_slides(sample_record(), settings)
    assert len(slides_4["facts"]["rows"]) == 4
    html_4 = render_carousel_html(slides_4, settings)
    assert "cards--grid" in html_4
    assert "What you need to know" not in html_4
    assert 'class="facts-subject"' in html_4

    slides_3 = build_slides(
        sample_record(
            key_facts=[
                "Size: 70 billion parameters",
                "Context window: 128 thousand tokens",
                "Pricing: $1 per million input tokens",
            ]
        ),
        settings,
    )
    assert len(slides_3["facts"]["rows"]) == 3
    html_3 = render_carousel_html(slides_3, settings)
    assert "cards--stack" in html_3


def test_old_format_v1_slides_json_still_renders(settings):
    old_v1 = {
        "slug": "legacy-story",
        "cover": {
            "kicker": "New release",
            "headline": "Legacy v1 carousel headline",
            "size": "m",
            "date": "2026-12-01",
        },
        "facts": {
            "heading": "What you need to know",
            "rows": [
                {"label": "Size", "value": "70B parameters"},
                {"label": "License", "value": "Apache-2.0"},
            ],
        },
        "takeaway": {
            "text": "Legacy v1 takeaway text.",
            "cta": "Full breakdown on the site, link in bio",
            "source": "Official Blog",
        },
        "needs_edit": [],
    }
    html = render_carousel_html(old_v1, settings)
    assert "Legacy v1 carousel headline" in html
    assert "70B parameters" in html
    assert "Legacy v1 takeaway text." in html


def test_caption_contains_link_hashtags_todo_and_dedupes_case_insensitively(settings):
    settings.posts.site_base_url = "https://pandascodingschool.com"
    settings.posts.news_path = "/news"
    settings.social.base_hashtags = ["AI", "AINews", "LearnToCode", "DevOps"]
    settings.social.max_hashtags = 5

    rec = sample_record(tags=["ai-news", "open-weights", "ai", "aws", "coding"])
    caption = build_caption(rec, settings)

    assert "https://pandascodingschool.com/news/amazon-launches-ergo" in caption
    assert "TODO: add your own one-line take." in caption
    assert settings.social.cta in caption
    assert "• Size:" in caption

    hashtag_line = caption.strip().splitlines()[-1]
    tags = hashtag_line.split()
    assert len(tags) == 5
    lowered = [t.lower() for t in tags]
    assert len(lowered) == len(set(lowered))
    assert "#ainews" in lowered and "#openweights" in lowered


def test_check_caption_limits():
    assert check_caption("Clean caption.\n\nhttps://example.com\n\n#AI #Coding") == []

    todo_probs = check_caption("Title\n\nTODO: add your own one-line take.\n#AI")
    assert any("TODO" in p for p in todo_probs)

    long_probs = check_caption("a" * 2205)
    assert any("2200" in p for p in long_probs)

    many_tags = " ".join(f"#tag{i}" for i in range(32))
    tag_probs = check_caption(many_tags)
    assert any("30" in p for p in tag_probs)


def test_html_escapes_script_and_renders_six_editorial_slides(settings):
    rec = sample_record(title="Alert <script>alert('xss')</script> launch")
    slides = build_slides(rec, settings)
    html = render_carousel_html(slides, settings)

    assert "<script>alert" not in html
    assert "&lt;script&gt;" in html
    assert html.count('<section class="slide') == 6
    for idx in range(1, 7):
        assert f'id="slide-{idx}"' in html


def test_theme_values_base64_logo_cropped_watermark_and_bad_logo_ignored(settings, tmp_path):
    tiny_png = base64.b64decode(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    )
    logo_file = tmp_path / "brand.png"
    logo_file.write_bytes(tiny_png)

    settings.social.accent = "#12ab56"
    settings.social.bg_from = "#090d0b"
    settings.social.logo_path = "brand.png"
    settings.social.watermark_path = ""

    slides = build_slides(sample_record(), settings)
    html = render_carousel_html(slides, settings, root=tmp_path)
    assert "--accent: #12ab56;" in html
    assert "--bg1: #090d0b;" in html
    assert "data:image/png;base64," in html
    assert 'class="watermark-wrap"' in html
    assert 'class="watermark-logo"' in html
    assert "PANDA CODING SCHOOL // NEW RELEASE" in html
    assert "PANDA" not in html.replace("PANDA CODING SCHOOL // NEW RELEASE", "")

    settings.social.logo_path = "does-not-exist.png"
    html_missing = render_carousel_html(slides, settings, root=tmp_path)
    assert "data:image/png;base64," not in html_missing
    assert settings.social.brand_name.upper() in html_missing


def test_write_edit_slides_json_and_rerender_via_cli(settings, tmp_path, capsys):
    social_dir = tmp_path / "social" / "amazon-launches-ergo"
    write_social_bundle(sample_record(), settings, social_dir, images=False)

    slides_path = social_dir / "slides.json"
    data = json.loads(slides_path.read_text(encoding="utf-8"))
    data["cover"]["headline"] = "Hand-edited custom carousel headline"
    slides_path.write_text(json.dumps(data), encoding="utf-8")

    rc = cli.main(["social", str(social_dir), "--no-images"])
    assert rc == 0
    out = capsys.readouterr().out
    assert "wrote" in out
    assert "warning" in out and "TODO" in out
    assert "Hand-edited custom carousel headline" in (social_dir / "carousel.html").read_text(encoding="utf-8")


def test_screenshot_failure_still_writes_html_json_and_caption(settings, tmp_path, monkeypatch):
    def boom(*args, **kwargs):
        raise RuntimeError("browser crashed")

    monkeypatch.setattr(social, "screenshot_slides", boom)
    social_dir = tmp_path / "social" / "amazon-launches-ergo"
    pngs = write_social_bundle(sample_record(), settings, social_dir, images=True)

    assert pngs == []
    assert (social_dir / "slides.json").is_file()
    assert (social_dir / "caption.txt").is_file()
    assert (social_dir / "carousel.html").is_file()


def test_png_render_when_playwright_is_installed(settings, tmp_path):
    pytest.importorskip("playwright")
    social_dir = tmp_path / "social" / "amazon-launches-ergo"
    pngs = write_social_bundle(sample_record(), settings, social_dir, images=True)
    assert len(pngs) == 6
    for png in pngs:
        raw = png.read_bytes()
        assert raw[:8] == b"\x89PNG\r\n\x1a\n"
        width, height = struct.unpack(">II", raw[16:24])
        assert (width, height) == (settings.social.width, settings.social.height)


def test_pipeline_writes_coupled_topic_folder_and_respects_disabled_flag(
    settings, sources, routes, tmp_path, monkeypatch
):
    fetcher = make_fetcher(settings, routes)
    result = run(
        settings,
        sources,
        fetcher=fetcher,
        now=NOW,
        run_date=date(2026, 12, 6),
        output_root=tmp_path,
    )
    assert len(result.posts) == 1
    slug = result.posts[0].record["slug"]
    topic_dir = result.out_dir / slug
    assert (topic_dir / "post.md").is_file()
    assert (topic_dir / "work.json").is_file()
    assert (topic_dir / "slides.json").is_file()
    assert (topic_dir / "caption.txt").is_file()
    assert (topic_dir / "carousel.html").is_file()

    def broken_bundle(*args, **kwargs):
        raise RuntimeError("disk quota")

    monkeypatch.setattr(pipeline, "write_social_bundle", broken_bundle)
    out2 = tmp_path / "run2"
    res2 = run(
        settings,
        sources,
        fetcher=make_fetcher(settings, routes),
        now=NOW,
        run_date=date(2026, 12, 6),
        output_root=out2,
    )
    assert (res2.out_dir / slug / "post.md").is_file()
    assert any("social" in err for err in res2.errors)

    settings.social.enabled = False
    out3 = tmp_path / "run3"
    res3 = run(
        settings,
        sources,
        fetcher=make_fetcher(settings, routes),
        now=NOW,
        run_date=date(2026, 12, 6),
        output_root=out3,
    )
    assert (res3.out_dir / slug / "post.md").is_file()
    assert not (res3.out_dir / slug / "carousel.html").exists()
