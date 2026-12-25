from __future__ import annotations

import json
from pathlib import Path

import pytest
import yaml

from ainews.config import LLMSettings
from ainews.llm import LLMError, OpenAICompatibleClient, enrich_record, parse_json_object
from ainews.render import RenderError, has_todo, render_record
from ainews.validate import (
    find_unverified_numbers,
    parse_front_matter,
    validate_post,
    validate_record,
)

from .conftest import FIXTURES

ROOT = Path(__file__).resolve().parents[1]
SAMPLE = json.loads((ROOT / "samples" / "news-item-example.json").read_text(encoding="utf-8"))


def record(**changes):
    data = json.loads(json.dumps(SAMPLE))
    data.update(changes)
    return data


# ---- render -----------------------------------------------------------------

def test_sample_matches_golden_file(settings):
    expected = (FIXTURES / "expected-ergo.md").read_text(encoding="utf-8")
    assert render_record(SAMPLE, settings.posts) == expected


def test_front_matter_is_valid_yaml_with_all_keys(settings):
    front, body = parse_front_matter(render_record(SAMPLE, settings.posts))
    assert front["category"] == "AI News" and front["type"] == "release"
    assert front["canonicalUrl"].endswith("/news/amazon-launches-ergo-open-weight-model")
    assert isinstance(front["tags"], list) and front["sources"][0]["url"].startswith("https://")
    assert body.lstrip().startswith("> **TL;DR:**")


def test_empty_human_slots_leave_visible_todo_markers(settings):
    md = render_record(SAMPLE, settings.posts)
    assert has_todo(md) and md.count("_TODO:") == 4
    done = render_record(
        record(
            tldr="Short takeaway.",
            what_happened="Original summary.",
            why_it_matters="It matters.",
            our_take="My view.",
        ),
        settings.posts,
    )
    assert not has_todo(done) and "My view." in done


def test_fallbacks_for_description_excerpt_tldr_and_what_happened(settings):
    md = render_record(record(source_lead="Lead text from the page."), settings.posts)
    front, body = parse_front_matter(md)
    assert len(front["description"]) <= 155 and len(front["excerpt"]) <= 120
    assert front["description"] != front["excerpt"]
    assert "Lead text from the page." not in body
    assert "_TODO: add a one-sentence takeaway._" in body
    assert f"work/{SAMPLE['slug']}.json" in body


def test_llm_text_replaces_fallbacks(settings):
    md = render_record(record(tldr="Custom TLDR.", what_happened="Custom story."), settings.posts)
    assert "Custom TLDR." in md and "Custom story." in md and "source text go here" not in md


def test_quotes_and_pipes_are_escaped(settings):
    md = render_record(
        record(title='Lab says "open" is back: a | b', table_rows=[{"label": "Note", "value": "a|b"}]),
        settings.posts,
    )
    front, _ = parse_front_matter(md)
    assert front["title"] == 'Lab says "open" is back: a | b'
    assert "a\\|b" in md


def test_optional_sections_are_skipped_when_empty(settings):
    md = render_record(record(key_facts=[], table_rows=[], related=[]), settings.posts)
    assert "## Key Facts" not in md and "## At a Glance" not in md and "## Related" not in md


@pytest.mark.parametrize("field", ["title", "slug", "date", "sources", "summary_short"])
def test_missing_required_field_fails(settings, field):
    with pytest.raises(RenderError, match=field):
        render_record(record(**{field: None}), settings.posts)


# ---- validate ---------------------------------------------------------------

def write_post(tmp_path, settings, name="amazon-launches-ergo-open-weight-model", **changes):
    day = tmp_path / "2026-12-06"
    (day / "posts").mkdir(parents=True, exist_ok=True)
    (day / "work").mkdir(exist_ok=True)
    rec = record(**changes)
    path = day / "posts" / f"{name}.md"
    path.write_text(render_record(rec, settings.posts), encoding="utf-8")
    (day / "work" / f"{name}.json").write_text(json.dumps({"record": rec}), encoding="utf-8")
    return path


def test_good_post_passes_with_todo_warning(tmp_path, settings):
    desc = "Amazon released Ergo, an open-weight AI model for coding and agents, priced at $1 input and $3 output per million tokens on Amazon Bedrock today."
    result = validate_post(write_post(tmp_path, settings, description=desc))
    assert not result.errors and result.status == "WARN"
    assert any("TODO" in w for w in result.warnings)


def test_completed_post_is_a_clean_pass(tmp_path, settings):
    desc = "Amazon released Ergo, an open-weight AI model for coding and agents, priced at $1 input and $3 output per million tokens on Amazon Bedrock today."
    ans = "Amazon released Ergo, an open-weight AI model for coding and agents, priced at $1 input and $3 output per million tokens on Amazon Bedrock."
    path = write_post(
        tmp_path,
        settings,
        description=desc,
        answer=ans,
        tldr="Short takeaway.",
        what_happened="Original summary.",
        why_it_matters="Why.",
        our_take="Take.",
    )
    res = validate_post(path)
    assert res.status == "PASS", (res.errors, res.warnings)


def test_validate_warns_on_copied_source_text_and_duplicate_summaries(tmp_path, settings):
    copied = "Amazon introduced Ergo on December first with fifty five billion active parameters and open weights"
    path = write_post(
        tmp_path,
        settings,
        description="Same text everywhere.",
        excerpt="Same text everywhere.",
        tldr="Same text everywhere.",
        what_happened=copied,
        why_it_matters="Why.",
        our_take="Take.",
    )
    work_dir = tmp_path / "work"
    work_dir.mkdir()
    (work_dir / f"{path.stem}.json").write_text(
        json.dumps({"record": SAMPLE, "extracted_text": f"Intro. {copied}. Outro."}),
        encoding="utf-8",
    )
    res = validate_post(path, work_dir=work_dir)
    assert any("copied from the source (15 words)" in w for w in res.warnings)
    assert any("description and excerpt are identical" in w for w in res.warnings)
    assert any("description and TL;DR are identical" in w for w in res.warnings)


def test_bad_slug_and_mismatched_url_fail(tmp_path, settings):
    path = write_post(tmp_path, settings)
    bad = path.rename(path.with_name("Bad_Slug.md"))
    errors = " ".join(validate_post(bad).errors)
    assert "not a lowercase-kebab slug" in errors and "canonicalUrl" in errors


def test_schema_errors_are_reported():
    errors = validate_record(record(date="12/01/2026", item_type="gossip", tags=[]))
    text = " ".join(errors)
    assert "date" in text and "item_type" in text and "tags" in text


def test_post_without_front_matter_fails(tmp_path):
    path = tmp_path / "x.md"
    path.write_text("# no front matter\n")
    assert validate_post(path).status == "FAIL"


def test_review_flags_become_warnings(tmp_path, settings):
    path = write_post(tmp_path, settings, flags={"needs_review": True, "unverified_numbers": ["99"], "rewrite_needed": True})
    warnings = " ".join(validate_post(path).warnings)
    assert "99" in warnings and "rewrite" in warnings


def test_find_unverified_numbers():
    source = "Ergo has 1.1 trillion parameters, 55 billion active, and costs $1 per 1,000,000 tokens."
    assert find_unverified_numbers("It has 1.1 trillion parameters and costs $1.", source) == []
    assert find_unverified_numbers("It has 1.10 trillion parameters.", source) == []  # same number
    assert find_unverified_numbers("It has 70 billion parameters and 1,000,000 tokens.", source) == ["70"]
    assert find_unverified_numbers("Released in 2026.", source) == ["2026"]
    assert find_unverified_numbers("Released in 2026.", source, extra_allowed="2026-12-01") == []


# ---- LLM --------------------------------------------------------------------

class FakeClient:
    def __init__(self, reply):
        self.reply, self.prompts = reply, []

    def complete(self, system, user):
        self.prompts.append((system, user))
        return self.reply


SOURCE_TEXT = (FIXTURES / "ergo.txt").read_text(encoding="utf-8")


def test_llm_fills_slots_and_prompt_contains_only_source_text():
    reply = json.dumps({
        "summary_short": "Amazon released Ergo, an open-weight model for coding agents.",
        "tldr": "Ergo is Amazon's first open-weight model.",
        "what_happened": "Amazon shipped a 1.1 trillion-parameter model with a 1 million-token context window.",
        "why_it_matters": "Teams can self-host a capable coding model.",
    })
    client = FakeClient(reply)
    rec = enrich_record(record(tldr=None), SOURCE_TEXT, client, LLMSettings(enabled=True))
    assert rec["tldr"] == "Ergo is Amazon's first open-weight model."
    assert rec["flags"]["llm_used"] and not rec["flags"].get("needs_review")
    system, user = client.prompts[0]
    assert "ONLY the SOURCE TEXT" in system and "55 billion active parameters" in user


def test_invented_number_is_flagged_for_review():
    reply = json.dumps({"what_happened": "Ergo has 2 trillion parameters and scores 99.9% on everything."})
    rec = enrich_record(record(), SOURCE_TEXT, FakeClient(reply), LLMSettings(enabled=True))
    assert rec["flags"]["needs_review"] is True
    assert set(rec["flags"]["unverified_numbers"]) == {"2", "99.9"}


def test_bad_summary_length_is_discarded_so_fallback_applies():
    rec = enrich_record(record(summary_short="Original summary stays in place."), SOURCE_TEXT,
                        FakeClient(json.dumps({"summary_short": "Too short"})), LLMSettings(enabled=True))
    assert rec["summary_short"] == "Original summary stays in place."


def test_model_reply_must_be_json():
    with pytest.raises(LLMError):
        parse_json_object("Sorry, I cannot help with that.")
    assert parse_json_object('Here you go: {"tldr": "x"} thanks')["tldr"] == "x"


def test_api_key_is_required_for_hosted_models(monkeypatch):
    monkeypatch.delenv("AINEWS_LLM_API_KEY", raising=False)
    with pytest.raises(LLMError, match="AINEWS_LLM_API_KEY"):
        OpenAICompatibleClient(LLMSettings(enabled=True, provider="openai_compatible"))
