from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest

from ainews.cluster import cluster_items, titles_match
from ainews.collectors import collect_all
from ainews.dedupe import dedupe_items, normalize_url
from ainews.models import RawItem
from ainews.score import rank_stories, score_story

from .conftest import NOW, make_fetcher, read_fixture, source

SINCE = NOW - timedelta(hours=36)


def raw(title, url, weight=0.5, official=False, hours_ago=2, **kw) -> RawItem:
    return RawItem(
        title=title, url=url, source="S", weight=weight, official=official,
        published=NOW - timedelta(hours=hours_ago), **kw,
    )


# ---- collectors -------------------------------------------------------------

def test_rss_collector_filters_old_items_and_cleans_html(settings):
    fetcher = make_fetcher(settings, {"https://news.example/feed.xml": read_fixture("feed_news.xml")})
    items, errors = collect_all([source("News", url="https://news.example/feed.xml", weight=0.6)], fetcher, SINCE)
    assert errors == []
    assert [i.url for i in items] == ["https://news.example/ergo-launch"]
    assert items[0].weight == 0.6 and items[0].published.tzinfo is not None


def test_rss_summary_html_is_stripped(settings):
    fetcher = make_fetcher(settings, {"https://o.example/f": read_fixture("feed_official.xml")})
    items, _ = collect_all([source("O", url="https://o.example/f")], fetcher, SINCE)
    assert "<p>" not in items[0].summary and items[0].summary.startswith("Amazon introduced Ergo")


def test_arxiv_summary_keeps_only_abstract_and_respects_max_items(settings):
    fetcher = make_fetcher(settings, {"https://a.example/f": read_fixture("feed_arxiv.xml")})
    src = source("arXiv", "arxiv", "https://a.example/f", 0.4, max_items=1)
    items, _ = collect_all([src], fetcher, NOW - timedelta(days=3))
    assert len(items) == 1
    assert items[0].summary.startswith("We study routing") or items[0].summary.startswith("Another abstract")


def test_hn_collector_reads_points_and_falls_back_to_item_url(settings):
    fetcher = make_fetcher(settings, {"https://hn.example/s": read_fixture("hn.json")})
    src = source("HN", "hn", "https://hn.example/s", 0.5, query="AI", min_points=50)
    items, _ = collect_all([src], fetcher, SINCE)
    by_title = {i.title: i for i in items}
    assert by_title["Amazon launches Ergo, its first open-weight AI model"].points == 300
    assert by_title["Ask HN: Which local LLM setup do you use?"].url == "https://news.ycombinator.com/item?id=9002"
    assert items[0].display_source == "official.example"  # credited to the linked site, not "HN"


def test_hn_front_page_mode_uses_front_page_tags_and_lane(settings):
    import httpx
    seen_params = []

    def handler(request):
        seen_params.append(dict(request.url.params))
        return httpx.Response(200, text=read_fixture("hn.json"))

    fetcher = make_fetcher(settings, {"https://hn.example/search": handler})
    src = source("HN Front", "hn", "https://hn.example/search", 0.6, mode="front_page", lane="incident", min_points=150)
    items, errors = collect_all([src], fetcher, SINCE)
    assert errors == []
    assert seen_params and seen_params[0].get("tags") == "front_page"
    assert "query" not in seen_params[0]
    assert len(items) == 1
    assert items[0].points == 300
    assert items[0].lane == "incident"


def test_one_failing_source_does_not_stop_the_run(settings, routes, sources):
    fetcher = make_fetcher(settings, routes)
    items, errors = collect_all(sources, fetcher, SINCE)
    assert len(errors) == 1 and errors[0].startswith("Broken Feed")
    assert len(items) >= 4


def test_disabled_sources_are_skipped(settings):
    fetcher = make_fetcher(settings, {})
    items, errors = collect_all([source("Off", url="https://x.example/f", enabled=False)], fetcher, SINCE)
    assert items == [] and errors == []


# ---- dedupe -----------------------------------------------------------------

def test_normalize_url_strips_tracking_fragment_slash_and_www():
    url = "http://www.Example.com/a/b/?utm_source=x&id=7&fbclid=z#frag"
    assert normalize_url(url, ["fbclid"]) == "https://example.com/a/b?id=7"


def test_dedupe_merges_same_url_and_carries_hn_points(settings):
    official = raw("Amazon launches Ergo", "https://official.example/blog/ergo", weight=1.0, official=True)
    hn = raw("Amazon launches Ergo", "https://www.official.example/blog/ergo/?utm_source=hn", weight=0.5, points=300, comments=120)
    merged = dedupe_items([hn, official], settings.dedupe)
    assert len(merged) == 1
    assert merged[0].official and merged[0].points == 300 and merged[0].comments == 120
    assert merged[0].url == "https://official.example/blog/ergo"


# ---- clustering -------------------------------------------------------------

def test_same_story_titles_cluster_together():
    assert titles_match(
        "Amazon launches Ergo", "Amazon releases Ergo, its first open-weight model", 82
    )


@pytest.mark.parametrize(
    "a,b",
    [
        ("Amazon launches Ergo", "OpenAI launches GPT-6 Astra"),
        ("Anthropic delays next model", "Amazon launches Ergo model"),
        ("Nvidia unveils Nemotron 4", "Intel to acquire Classiq"),
    ],
)
def test_unrelated_titles_do_not_cluster(a, b):
    assert not titles_match(a, b, 82)


def test_cluster_uses_most_trusted_title_and_collects_all_items():
    items = [
        raw("Amazon releases Ergo open-weight model for coding agents", "https://news.example/e", weight=0.6),
        raw("Amazon launches Ergo, its first open-weight AI model", "https://official.example/e", weight=1.0, official=True),
        raw("Weekly webinar schedule", "https://minor.example/w", weight=0.3),
    ]
    stories = cluster_items(items, 82)
    assert len(stories) == 2
    ergo = next(s for s in stories if len(s.items) == 2)
    assert ergo.title.startswith("Amazon launches Ergo")
    assert ergo.slug == "amazon-launches-ergo-its-first-open-weight-ai"
    assert ergo.primary.official


# ---- scoring ----------------------------------------------------------------

def story_of(*items):
    return cluster_items(list(items), 82)[0]


def test_score_components_stay_between_zero_and_one(settings):
    st = story_of(raw("Amazon launches Ergo open-weight model", "https://a.example/1", weight=1.0, official=True, points=900, comments=900))
    score, parts = score_story(st, settings, NOW)
    assert 0 <= score <= 100
    assert all(0 <= v <= 1 for v in parts.values())
    assert parts["community"] == 1.0 and parts["source"] == 1.0


def test_recency_decays_to_zero_at_lookback(settings):
    settings.scoring.recency.mode = "linear"
    fresh = story_of(raw("Model launches today", "https://a.example/1", hours_ago=0))
    stale = story_of(raw("Model launches long ago", "https://a.example/2", hours_ago=settings.run.lookback_hours))
    assert score_story(fresh, settings, NOW)[1]["recency"] == 1.0
    assert score_story(stale, settings, NOW)[1]["recency"] == 0.0


def test_cross_coverage_counts_independent_domains(settings):
    one = story_of(raw("Amazon launches Ergo model", "https://a.example/1"))
    two_same_site = story_of(
        raw("Amazon launches Ergo model", "https://a.example/1"),
        raw("Amazon launches Ergo model", "https://a.example/2"),
    )
    three_sites = story_of(
        raw("Amazon launches Ergo model", "https://a.example/1"),
        raw("Amazon launches Ergo model", "https://b.example/1"),
        raw("Amazon launches Ergo model", "https://c.example/1"),
    )
    assert score_story(one, settings, NOW)[1]["coverage"] == 0
    assert score_story(two_same_site, settings, NOW)[1]["coverage"] == 0
    assert score_story(three_sites, settings, NOW)[1]["coverage"] == pytest.approx(2 / 3, abs=0.01)


def test_penalty_words_drag_keyword_score_down(settings):
    good = story_of(raw("Lab releases new open-weight model", "https://a.example/1"))
    bad = story_of(raw("Sponsored webinar: releases new open-weight model", "https://a.example/2"))
    assert score_story(good, settings, NOW)[1]["keywords"] == 1.0
    assert score_story(bad, settings, NOW)[1]["keywords"] == 0.0


def test_developer_story_outscores_consumer_design_story(settings):
    dev = story_of(raw("Acme launches open-weight coding model and CLI SDK", "https://a.example/1"))
    consumer = story_of(raw("Canva launches Cora design assistant after layoffs", "https://a.example/2"))
    dev_score, _ = score_story(dev, settings, NOW)
    consumer_score, _ = score_story(consumer, settings, NOW)
    assert dev_score > consumer_score


def test_rank_applies_min_score_and_daily_cap(settings):
    strong = [
        story_of(raw(f"Lab {n} launches open-weight model {n}", f"https://lab{n}.example/x", weight=1.0, official=True))
        for n in "abcdefg"
    ]
    weak = story_of(raw("Quiet minor note", "https://minor.example/n", weight=0.2))
    ranked = rank_stories(strong + [weak], settings, NOW)
    assert sum(s.kept for s in ranked) == settings.run.max_posts_per_day
    assert not weak.kept
    assert ranked == sorted(ranked, key=lambda s: (-s.score, s.title))


def test_rank_never_pads_when_few_stories_qualify(settings):
    only_weak = [story_of(raw("Minor note", "https://m.example/1", weight=0.2))]
    assert not any(s.kept for s in rank_stories(only_weak, settings, NOW))


def test_limit_overrides_the_cap(settings):
    strong = [
        story_of(raw(f"Lab {n} launches open-weight model {n}", f"https://lab{n}.example/x", weight=1.0, official=True))
        for n in "abc"
    ]
    assert sum(s.kept for s in rank_stories(strong, settings, NOW, limit=2)) == 2


def test_incident_detection_requires_keyword_and_relevance_term(settings):
    from ainews.score import is_incident

    cloud_outage = story_of(raw("Major Azure outage hits DNS services", "https://a.example/1"))
    weather_outage = story_of(raw("Storm causes power outage across town", "https://a.example/2"))
    status_item = story_of(raw("Investigating elevated errors", "https://status.example/1", lane="incident", status_page=True))

    assert is_incident(cloud_outage, settings)
    assert not is_incident(weather_outage, settings)
    assert is_incident(status_item, settings)

    settings.incidents.enabled = False
    assert not is_incident(cloud_outage, settings)
    assert not is_incident(status_item, settings)


def test_incident_lane_has_separate_cap_and_scoring(settings):
    news = [
        story_of(raw(f"Lab {n} launches open-weight model {n}", f"https://lab{n}.example/x", weight=1.0, official=True))
        for n in "abcdef"
    ]
    incidents = [
        story_of(
            raw(f"Azure cloud outage {n}", f"https://status{n}.example/inc", weight=0.9, lane="incident", status_page=True),
            raw(f"Azure cloud outage {n}", f"https://news{n}.example/inc", weight=0.6),
        )
        for n in "1234"
    ]
    ranked = rank_stories(news + incidents, settings, NOW)
    kept_news = [s for s in ranked if s.kept and s.lane == "news"]
    kept_inc = [s for s in ranked if s.kept and s.lane == "incident"]
    assert len(kept_news) == settings.run.max_posts_per_day
    assert len(kept_inc) == settings.incidents.max_posts_per_day


def test_breaking_detection_and_min_score_bypass(settings):
    from ainews.score import is_breaking

    fast = story_of(
        raw("Minor company note", "https://a.example/1", weight=0.2, hours_ago=3),
        raw("Minor company note", "https://b.example/1", weight=0.2, hours_ago=2),
        raw("Minor company note", "https://c.example/1", weight=0.2, hours_ago=1),
    )
    spread = story_of(
        raw("Spread story", "https://a.example/2", weight=0.2, hours_ago=22),
        raw("Spread story", "https://b.example/2", weight=0.2, hours_ago=12),
        raw("Spread story", "https://c.example/2", weight=0.2, hours_ago=2),
    )
    two_domains = story_of(
        raw("Two domain story", "https://a.example/3", weight=0.2, hours_ago=2),
        raw("Two domain story", "https://b.example/3", weight=0.2, hours_ago=1),
    )

    assert is_breaking(fast, settings)
    assert not is_breaking(spread, settings)
    assert not is_breaking(two_domains, settings)

    base_score, _ = score_story(fast, settings, NOW)
    ranked = rank_stories([fast, spread, two_domains], settings, NOW)
    assert fast.breaking and fast.kept
    assert fast.score == round(min(100.0, base_score + settings.breaking.bonus), 1)
    assert not spread.breaking and not spread.kept
    assert not two_domains.breaking and not two_domains.kept


def test_cluster_distinctive_token_vendor_guard_and_anchor_clustering(settings):
    # Anchor clustering: A and B share "skydive", C shares "parachute" only with B (NOT A) -> C stays separate!
    a = raw("Meet Skydive", "https://openai.com/1", weight=1.0, official=True, hours_ago=4)
    b = raw("OpenAI Skydive parachute mode", "https://a.example/2", weight=0.6, hours_ago=3)
    c = raw("Hands on with parachute mode for desktop", "https://b.example/3", weight=0.6, hours_ago=2)
    # Different-vendor guard: both share "decision", different watchlist vendors/products
    g = raw("Gemini Decision 2 model", "https://deepmind.google/1", weight=1.0, official=True, hours_ago=2)
    n = raw("NVIDIA Nemotron Decision model", "https://nvidia.com/1", weight=0.8, official=True, hours_ago=2)

    stories = cluster_items(
        [c, n, a, g, b],  # shuffled order to verify order independence
        settings.dedupe.title_similarity_threshold,
        rare_token_max_titles=4,
        cluster_window_hours=48,
        max_cluster_size=8,
        vendors=settings.watchlist.vendors,
        products=settings.watchlist.products,
    )
    skydive = [s for s in stories if any("skydive" in i.title.lower() for i in s.items)]
    assert len(skydive) == 1 and len(skydive[0].items) == 2
    assert skydive[0].title == "Meet Skydive"

    gem = [s for s in stories if any("gemini" in i.title.lower() for i in s.items)]
    nv = [s for s in stories if any("nemotron" in i.title.lower() for i in s.items)]
    assert len(gem) == 1 and len(nv) == 1 and gem[0] is not nv[0]


def test_recency_half_life_and_linear_modes(settings):
    s24 = story_of(raw("Update note", "https://a.example/1", hours_ago=24))
    settings.scoring.recency.mode = "half_life"
    settings.scoring.recency.half_life_hours = 24
    assert score_story(s24, settings, NOW)[1]["recency"] == pytest.approx(0.5, abs=0.005)

    settings.scoring.recency.mode = "linear"
    settings.run.lookback_hours = 48
    assert score_story(s24, settings, NOW)[1]["recency"] == pytest.approx(0.5, abs=0.005)
    s36 = story_of(raw("Older note", "https://a.example/2", hours_ago=36))
    assert score_story(s36, settings, NOW)[1]["recency"] == pytest.approx(0.25, abs=0.005)


def test_status_page_maintenance_filtered_and_collapsed(settings):
    from ainews.classify import suggest_tags
    from ainews.score import is_incident

    m1 = raw(
        "BOS (Boston) on 2026-12-17",
        "https://cloudflarestatus.com/1",
        lane="incident",
        status_page=True,
        summary="Scheduled - We will be performing scheduled maintenance in BOS (Boston) datacenter.",
    )
    m2 = raw(
        "DFW (Dallas) on 2026-12-16",
        "https://cloudflarestatus.com/2",
        lane="incident",
        status_page=True,
        summary="Scheduled - We will be performing scheduled maintenance in DFW (Dallas) datacenter.",
    )
    stories = cluster_items([m1, m2], settings.dedupe.title_similarity_threshold)
    assert len(stories) == 1 and len(stories[0].items) == 2
    assert not is_incident(stories[0], settings)

    settings.incidents.include_maintenance = True
    assert is_incident(stories[0], settings)

    tags = suggest_tags("Cloudflare AI Gateway outage", "Elevated 503 errors.", settings.classification, lane="incident")
    assert "incident" in tags and "cloudflare" in tags
