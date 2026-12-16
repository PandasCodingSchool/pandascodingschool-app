from __future__ import annotations

from datetime import datetime, timezone

from ainews.classify import classify_type, suggest_tags
from ainews.cluster import cluster_items
from ainews.extract import extract_story, make_lead
from ainews.facts import build_table_rows, extract_facts, key_facts
from ainews.models import RawItem
from ainews.related import find_related

from .conftest import FIXTURES, NOW, make_fetcher, read_fixture

ERGO = (FIXTURES / "ergo.txt").read_text(encoding="utf-8")
PUBLISHED = datetime(2026, 12, 1, 9, 0, tzinfo=timezone.utc)


def story(url="https://official.example/blog/ergo", summary="Feed summary of the Ergo launch."):
    item = RawItem(title="Amazon launches Ergo", url=url, source="Official", weight=1.0, official=True,
                   published=NOW, summary=summary)
    return cluster_items([item], 82)[0]


# ---- facts ------------------------------------------------------------------

def test_ergo_facts_are_found():
    facts = " | ".join(key_facts(extract_facts(ERGO)))
    for expected in ("1.1 trillion", "55 billion", "1 million-token", "$1", "$3", "400 output tokens per second", "74.2% on DeepSWE"):
        assert expected in facts, expected


def test_facts_are_short_spans_not_whole_sentences():
    for fact in extract_facts(ERGO):
        assert len(fact.span) < 60
        assert fact.raw in fact.sentence  # traceable to a source sentence


def test_nothing_is_invented_from_text_without_facts():
    assert extract_facts("The company held a meeting and discussed plans for next year.") == []


def test_stock_prices_are_not_mistaken_for_product_pricing():
    assert not [f for f in extract_facts("Shares closed at $258.78 on Friday.") if f.kind == "price"]


def test_price_stops_before_the_next_price():
    prices = [f.span for f in extract_facts(ERGO) if f.kind == "price"]
    assert prices == ["$1 per million input tokens", "$3 per million output tokens"]


def test_table_rows_only_when_facts_exist():
    rows = {r["label"]: r["value"] for r in build_table_rows(ERGO, extract_facts(ERGO), PUBLISHED, "release")}
    assert rows["Released"] == "December 1, 2026"
    assert rows["License"] == "Amazon Ergo Open-Weights License"
    assert "Hugging Face" in rows["Available on"] and "SageMaker AI" in rows["Available on"]
    assert rows["Price"] == "$1 per million input tokens"
    assert build_table_rows("Nothing relevant here at all.", [], PUBLISHED, "other") == []


# ---- classification ---------------------------------------------------------

def test_classification_and_tags(settings):
    assert classify_type("Amazon launches Ergo", ERGO, settings.classification) == "release"
    assert classify_type("Startup raises $50 million Series B", "", settings.classification) == "funding"
    assert classify_type("A quiet day", "Nothing much.", settings.classification) == "other"
    tags = suggest_tags("Amazon launches Ergo open-weight model", ERGO, settings.classification)
    assert "open-weights" in tags and "aws" in tags and len(tags) <= 8
    assert suggest_tags("Gardening tips", "Plants need water.", settings.classification) == ["ai-news"]
    assert suggest_tags("Update", "One brief mention of security here.", settings.classification) == ["ai-news"]
    assert "security" in suggest_tags("Update", "Security audit found a security issue.", settings.classification)


def test_phonon_tts_does_not_get_design_tag(settings):
    title = "Phonon gets smaller: open-sourcing three Text-to-Speech models from 12 MB to 22 MB"
    body = (
        "These compact models are designed for microcontrollers and browsers. "
        "Their architecture design focuses on low-latency audio synthesis and creative voice demos."
    )
    tags = suggest_tags(title, body, settings.classification)
    assert "design" not in tags
    assert "design" in suggest_tags("Figma launches new UI design tool for designers", "", settings.classification)


def test_extracts_stat_and_funding_but_ignores_stock_prices():
    text = (
        "Canva laid off 22% of its staff this quarter. "
        "Startup raised $50 million Series B to build developer agents. "
        "Shares closed at $258.78 after hours."
    )
    facts = extract_facts(text)
    spans = {f.kind: f.span for f in facts}
    assert "22% of its staff" in spans.get("stat", "")
    assert "$50 million Series B" in spans.get("funding", "")
    assert all("258.78" not in f.span for f in facts)


def test_related_links_require_min_shared_non_generic_tags_and_skip_own_sources():
    pages = [
        {"title": "A", "url": "https://s/a", "tags": ["aws", "open-weights", "llm"]},
        {"title": "B", "url": "https://s/b", "tags": ["llm", "ai-news"]},
        {"title": "C", "url": "https://s/c", "tags": ["aws"]},
        {"title": "D", "url": "https://s/d", "tags": ["aws", "open-weights"]},
    ]
    assert find_related(["llm"], pages) == []
    related = find_related(["aws", "open-weights", "llm"], pages, {"https://s/d"})
    assert [r["title"] for r in related] == ["A"]


# ---- extraction -------------------------------------------------------------

def test_extracts_article_text_from_html(settings):
    fetcher = make_fetcher(settings, {"https://official.example/blog/ergo": read_fixture("article_ergo.html")})
    result = extract_story(story(), fetcher, settings.posts)
    assert not result.failed and result.url == "https://official.example/blog/ergo"
    assert "55 billion active parameters" in result.text
    assert "Copyright example" not in result.text  # footer boilerplate removed
    assert len(result.lead) <= settings.posts.source_lead_max_chars


def test_extraction_failure_falls_back_to_feed_summary(settings):
    fetcher = make_fetcher(settings, {})  # every page 404s
    result = extract_story(story(), fetcher, settings.posts)
    assert result.failed and result.text == "Feed summary of the Ergo launch."
    assert result.errors


def test_extraction_respects_robots(settings):
    fetcher = make_fetcher(
        settings,
        {
            "https://official.example/robots.txt": "User-agent: *\nDisallow: /blog/\n",
            "https://official.example/blog/ergo": read_fixture("article_ergo.html"),
        },
    )
    result = extract_story(story(), fetcher, settings.posts)
    assert result.failed and any("robots" in e for e in result.errors)
    assert not any(c.endswith("/blog/ergo") for c in fetcher.calls)


def test_lead_skips_long_headlines_without_final_punctuation():
    text = "Amazon launches Ergo, its first open-weight AI model\nThis is the first real paragraph of the article, with a full stop."
    assert make_lead(text, 600) == "This is the first real paragraph of the article, with a full stop."


def test_fact_labels_do_not_repeat_their_own_words():
    facts = key_facts(extract_facts("It has a 1 million-token context window and 55 billion active parameters."))
    assert facts == ["Size: 55 billion active parameters", "Context window: 1 million-token"]


def test_lead_skips_headings_and_is_capped():
    text = "Title\n\n" + ("A real opening paragraph with plenty of words in it. " * 20) + "\n" + "Second paragraph " * 10
    lead = make_lead(text, 200)
    assert not lead.startswith("Title") and len(lead) <= 200 and lead.endswith("…")


def test_impact_facts_extracted_and_negative_case_ignored():
    from ainews.facts import extract_facts, key_facts

    text = (
        "More than 190 flights cancelled across regional hubs while millions of users affected experienced errors. "
        "Earlier, 190 engineers attended the conference."
    )
    facts = extract_facts(text)
    impacts = [f.span for f in facts if f.kind == "impact"]
    assert any("190 flights cancelled" in s for s in impacts)
    assert any("millions of users affected" in s for s in impacts)
    assert not any("engineers attended" in s for s in impacts)
    labelled = key_facts(facts)
    assert any(line.startswith("Impact: ") for line in labelled)
