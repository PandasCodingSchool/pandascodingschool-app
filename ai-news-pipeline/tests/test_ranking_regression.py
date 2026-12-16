from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

from ainews.cluster import cluster_items
from ainews.dedupe import dedupe_items
from ainews.models import RawItem
from ainews.score import rank_stories

from .conftest import FIXTURES

REG_NOW = datetime(2026, 12, 16, 12, 0, tzinfo=timezone.utc)


def _load_regression_items() -> list[RawItem]:
    rows = json.loads((FIXTURES / "ranking_2026-12-16.json").read_text(encoding="utf-8"))
    items: list[RawItem] = []
    for idx, row in enumerate(rows, 1):
        kw = dict(
            title=row["title"],
            url=f"https://{row['domain']}/story-{idx}",
            source=row["source"],
            weight=row["weight"],
            official=row["official"],
            lane=row["lane"],
            status_page=row.get("status_page", False),
            published=REG_NOW - timedelta(hours=row["hours_ago"]),
            summary=row["summary"],
        )
        if "scope" in RawItem.model_fields:
            kw["scope"] = row.get("scope", "focused")
        items.append(RawItem(**kw))
    return items


def _run_regression(settings):
    items = dedupe_items(_load_regression_items(), settings.dedupe)
    stories = cluster_items(
        items,
        settings.dedupe.title_similarity_threshold,
        settings.posts.slug_max_words,
        rare_token_max_titles=settings.dedupe.rare_token_max_titles,
        cluster_window_hours=settings.dedupe.cluster_window_hours,
        vendors=settings.watchlist.vendors,
        products=settings.watchlist.products,
    )
    ranked = rank_stories(stories, settings, REG_NOW)
    return stories, ranked


def test_regression_clustering_merges_same_story_and_keeps_distinct_models_apart(settings):
    stories, _ = _run_regression(settings)

    skydive = [s for s in stories if any("skydive" in i.title.lower() for i in s.items)]
    assert len(skydive) == 1 and len(skydive[0].items) == 3

    lyria = [s for s in stories if any("lyria" in i.title.lower() for i in s.items)]
    assert len(lyria) == 1 and len(lyria[0].items) == 3

    nemesiis = [s for s in stories if any("nemesiis" in i.title.lower() for i in s.items)]
    assert len(nemesiis) == 1 and len(nemesiis[0].items) == 4

    gemini_dec = [s for s in stories if any("gemini decision 2" in i.title.lower() for i in s.items)]
    nemotron_dec = [s for s in stories if any("nemotron 3.5 decision" in i.title.lower() for i in s.items)]
    assert len(gemini_dec) == 1 and len(nemotron_dec) == 1
    assert gemini_dec[0] is not nemotron_dec[0]


def test_regression_launches_incidents_and_noise(settings):
    _, ranked = _run_regression(settings)

    skydive = next((s for s in ranked if "skydive" in s.title.lower()), None)
    assert skydive is not None and skydive.kept

    astra = next((s for s in ranked if "astra 6.3" in s.title.lower()), None)
    assert astra is not None and astra.kept

    bos = [s for s in ranked if "bos (boston)" in s.title.lower()]
    assert not any(s.lane == "incident" for s in bos)

    err503 = next((s for s in ranked if "503 errors" in s.title.lower()), None)
    assert err503 is not None and err503.lane == "incident" and err503.kept

    noise_titles = [
        "Sky blue is the future of LG's RGB LED TVs",
        "Grand Theft Auto VI on PS5 is discounted for the first time",
        "A majestic Aslan is front and center in new Magician's Nephew trailer",
        "Skylight's latest smart calendars have returned to their best price of the year",
    ]
    for nt in noise_titles:
        assert not any(s.kept and s.title == nt for s in ranked), f"Noise story was kept: {nt}"
