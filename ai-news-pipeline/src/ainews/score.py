"""Rank stories with a transparent weighted formula (no LLM)."""

from __future__ import annotations

import re
from datetime import datetime

from .config import Settings
from .models import Story
from .text import fold

COMPONENTS = ("source", "recency", "coverage", "community", "keywords")


def _contains(term: str, text: str) -> bool:
    return re.search(rf"\b{re.escape(term.lower())}\b", text) is not None


def _clamp(value: float) -> float:
    return max(0.0, min(1.0, value))


def score_story(story: Story, settings: Settings, now: datetime) -> tuple[float, dict[str, float]]:
    """Return (score 0-100, component breakdown with each component in 0..1)."""
    cfg = settings.scoring
    lookback = settings.run.lookback_hours

    source = max(i.weight for i in story.items)

    age_hours = max(0.0, (now - story.newest).total_seconds() / 3600)
    recency = _clamp(1 - age_hours / lookback)

    coverage = _clamp((len(story.domains) - 1) / (cfg.coverage_full_at_sources - 1))

    community = max(
        _clamp(i.points / cfg.community.hn_points_full_at) * 0.7
        + _clamp(i.comments / cfg.community.hn_comments_full_at) * 0.3
        for i in story.items
    )

    text = fold(" ".join([story.title] + [i.title for i in story.items] + [story.primary.summary[:200]]))
    boost = sum(w for term, w in cfg.keyword_boost.items() if _contains(term, text))
    dev_hits = sum(1 for term in cfg.developer_keywords if _contains(term, text))
    consumer_hits = sum(1 for term in cfg.consumer_keywords if _contains(term, text))
    penalty = max((w for term, w in cfg.keyword_penalty.items() if _contains(term, text)), default=0.0)
    consumer_penalty = 0.4 if (consumer_hits > 0 and dev_hits == 0) else 0.0
    keywords = _clamp(min(1.0, boost + min(0.5, dev_hits * 0.15)) - penalty - consumer_penalty)

    breakdown = {
        "source": source,
        "recency": recency,
        "coverage": coverage,
        "community": community,
        "keywords": keywords,
    }
    weights = cfg.weights
    total = 100 * sum(getattr(weights, name) * breakdown[name] for name in COMPONENTS)
    return round(total, 1), {k: round(v, 3) for k, v in breakdown.items()}


def rank_stories(
    stories: list[Story], settings: Settings, now: datetime, limit: int | None = None
) -> list[Story]:
    """Score every story, sort best-first and mark the ones to keep.

    A story is kept when it reaches `min_score`, up to the daily cap. Fewer qualifying
    stories means fewer posts; the list is never padded.
    """
    cap = limit if limit is not None else settings.run.max_posts_per_day
    for story in stories:
        story.score, story.breakdown = score_story(story, settings, now)
        story.kept = False
    ranked = sorted(stories, key=lambda s: (-s.score, s.title))
    kept = 0
    for story in ranked:
        if story.score >= settings.run.min_score and kept < cap:
            story.kept = True
            kept += 1
    return ranked
