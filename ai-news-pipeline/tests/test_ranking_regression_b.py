from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

from ainews.cluster import cluster_items
from ainews.dedupe import dedupe_items
from ainews.models import RawItem
from ainews.score import rank_stories

from .conftest import FIXTURES

REG_NOW = datetime(2026, 12, 16, 12, 0, tzinfo=timezone.utc)


def _load_items() -> list[RawItem]:
    rows = json.loads((FIXTURES / "ranking_2026-12-16b.json").read_text(encoding="utf-8"))
    items: list[RawItem] = []
    for idx, row in enumerate(rows, 1):
        items.append(
            RawItem(
                title=row["title"],
                url=f"https://{row['domain']}/story-{idx}",
                source=row["source"],
                weight=row["weight"],
                official=row["official"],
                lane=row["lane"],
                scope=row.get("scope", "focused"),
                status_page=row.get("status_page", False),
                published=REG_NOW - timedelta(hours=row["hours_ago"]),
                summary=row["summary"],
            )
        )
    return items


def _run(settings):
    items = dedupe_items(_load_items(), settings.dedupe)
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


def test_regression_b_no_snowball_and_correct_clusters(settings):
    stories, ranked = _run(settings)

    assert max(len(s.items) for s in stories) <= 6
    assert max(len(s.domains) for s in stories) <= 6
    for s in stories:
        has_status = any(i.status_page for i in s.items)
        has_news = any(not i.status_page for i in s.items)
        assert not (has_status and has_news), f"Mixed status-page and news items in: {s.title}"

    skydive = [s for s in stories if any("skydive" in i.title.lower() for i in s.items)]
    lyria = [s for s in stories if any("lyria" in i.title.lower() for i in s.items)]
    nemesiis = [s for s in stories if any("nemesiis" in i.title.lower() for i in s.items)]
    err503 = [s for s in stories if any("503 errors" in i.title.lower() for i in s.items)]
    assert len(skydive) == 1 and len(skydive[0].items) == 3
    assert len(lyria) == 1 and len(lyria[0].items) == 3
    assert len(nemesiis) == 1 and len(nemesiis[0].items) == 4
    assert len(err503) == 1
    assert len({id(skydive[0]), id(lyria[0]), id(nemesiis[0]), id(err503[0])}) == 4


def test_regression_b_lanes_rebalancing_and_ordering(settings):
    stories, ranked = _run(settings)

    essay = next((s for s in ranked if "preserving human understanding" in s.title.lower()), None)
    assert essay is not None
    assert essay.lane == "news"
    assert not essay.breaking

    err503 = next((s for s in ranked if "503 errors" in s.title.lower()), None)
    assert err503 is not None and err503.lane == "incident"

    bos = [s for s in ranked if "bos (boston)" in s.title.lower()]
    assert not any(s.lane == "incident" for s in bos)

    exploits = next((s for s in stories if "makes exploits become more effective" in s.title.lower()), None)
    assert exploits is not None and exploits.filtered_reason is None

    sagemaker = next((s for s in ranked if "sagemaker ai optimizer" in s.title.lower()), None)
    muse = next((s for s in ranked if "muse ai now has a windows app" in s.title.lower()), None)
    gemini_app = next((s for s in ranked if "free gemini agent begins rolling out" in s.title.lower()), None)
    assert sagemaker is not None and muse is not None and gemini_app is not None
    assert sagemaker.score > muse.score
    assert sagemaker.score > gemini_app.score

    kept_news = [s for s in ranked if s.kept and s.lane == "news"]
    assert kept_news == sorted(kept_news, key=lambda s: (-s.score, s.title))
    kept_inc = [s for s in ranked if s.kept and s.lane == "incident"]
    assert kept_inc == sorted(kept_inc, key=lambda s: (-s.score, s.title))


def test_regression_b_cluster_exceeding_max_domains_splits_with_warning(settings):
    from ainews.cluster import check_cluster_health

    items = [
        RawItem(
            title=f"Acme SuperwidgetX launch update {n}",
            url=f"https://dom{n}.example/post",
            source=f"Site {n}",
            weight=0.6,
            published=REG_NOW - timedelta(hours=1),
        )
        for n in range(12)
    ]
    stories = cluster_items(
        items,
        settings.dedupe.title_similarity_threshold,
        rare_token_max_titles=20,
        cluster_window_hours=48,
        max_cluster_size=20,
    )
    checked, health = check_cluster_health(stories, max_domains=10)
    assert health["cluster_warning"] is True
    assert all(len(s.domains) <= 10 for s in checked)
