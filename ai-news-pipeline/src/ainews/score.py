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


def is_incident(story: Story, settings: Settings) -> bool:
    """Return True when a story belongs in the incident lane."""
    inc = settings.incidents
    if not inc.enabled:
        return False
    if any(i.status_page for i in story.items):
        return True
    text = fold(" ".join([story.title] + [i.title for i in story.items] + [story.primary.summary[:300]]))
    has_kw = any(_contains(term, text) for term in inc.keywords)
    has_rel = any(_contains(term, text) for term in inc.relevance_terms)
    return has_kw and has_rel


def score_story(
    story: Story, settings: Settings, now: datetime, lane: str | None = None
) -> tuple[float, dict[str, float]]:
    """Return (score 0-100, component breakdown with each component in 0..1)."""
    cfg = settings.scoring
    lookback = settings.run.lookback_hours
    use_lane = lane or story.lane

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
    if use_lane == "incident":
        inc = settings.incidents
        if any(i.status_page for i in story.items):
            keywords = 1.0
        else:
            kw_hits = sum(1 for term in inc.keywords if _contains(term, text))
            rel_hits = sum(1 for term in inc.relevance_terms if _contains(term, text))
            keywords = _clamp(min(1.0, (kw_hits + rel_hits) * 0.25))
        weights = inc.weights
    else:
        boost = sum(w for term, w in cfg.keyword_boost.items() if _contains(term, text))
        dev_hits = sum(1 for term in cfg.developer_keywords if _contains(term, text))
        consumer_hits = sum(1 for term in cfg.consumer_keywords if _contains(term, text))
        penalty = max((w for term, w in cfg.keyword_penalty.items() if _contains(term, text)), default=0.0)
        consumer_penalty = 0.4 if (consumer_hits > 0 and dev_hits == 0) else 0.0
        keywords = _clamp(min(1.0, boost + min(0.5, dev_hits * 0.15)) - penalty - consumer_penalty)
        weights = cfg.weights

    breakdown = {
        "source": source,
        "recency": recency,
        "coverage": coverage,
        "community": community,
        "keywords": keywords,
    }
    total = 100 * sum(getattr(weights, name) * breakdown[name] for name in COMPONENTS)
    return round(total, 1), {k: round(v, 3) for k, v in breakdown.items()}


def is_breaking(story: Story, settings: Settings) -> bool:
    """True if at least min_domains distinct domains published within window_hours of each other."""
    cfg = settings.breaking
    if not cfg.enabled or len(story.domains) < cfg.min_domains:
        return False
    window_sec = cfg.window_hours * 3600
    items = sorted(story.items, key=lambda i: i.published)
    for start_item in items:
        t0 = start_item.published
        domains_in_window = {
            item.domain
            for item in items
            if 0 <= (item.published - t0).total_seconds() <= window_sec
        }
        if len(domains_in_window) >= cfg.min_domains:
            return True
    return False


def _apply_keep(stories: list[Story], min_score: float, cap: int) -> None:
    kept = 0
    for story in stories:
        if kept >= cap:
            break
        if story.breaking or story.score >= min_score:
            story.kept = True
            kept += 1


def _score_and_flag(story: Story, settings: Settings, now: datetime, lane: str) -> None:
    story.lane = lane  # type: ignore[assignment]
    story.kept = False
    story.breaking = is_breaking(story, settings)
    score, breakdown = score_story(story, settings, now, lane=lane)
    if story.breaking:
        score = round(min(100.0, score + settings.breaking.bonus), 1)
    story.score, story.breakdown = score, breakdown


def rank_stories(
    stories: list[Story], settings: Settings, now: datetime, limit: int | None = None
) -> list[Story]:
    """Score every story, sort best-first and mark the ones to keep.

    A story is kept when it reaches its lane's `min_score` (or is breaking), up to the lane cap.
    Fewer qualifying stories means fewer posts; the list is never padded.
    """
    news_cap = limit if limit is not None else settings.run.max_posts_per_day
    if not settings.incidents.enabled:
        for story in stories:
            _score_and_flag(story, settings, now, lane="news")
        ranked = sorted(stories, key=lambda s: (-s.score, s.title))
        _apply_keep(ranked, settings.run.min_score, news_cap)
        return ranked

    news_stories: list[Story] = []
    incident_stories: list[Story] = []
    for story in stories:
        if is_incident(story, settings):
            _score_and_flag(story, settings, now, lane="incident")
            incident_stories.append(story)
        elif any(i.lane == "news" for i in story.items):
            _score_and_flag(story, settings, now, lane="news")
            news_stories.append(story)

    news_ranked = sorted(news_stories, key=lambda s: (-s.score, s.title))
    incident_ranked = sorted(incident_stories, key=lambda s: (-s.score, s.title))
    _apply_keep(news_ranked, settings.run.min_score, news_cap)
    _apply_keep(incident_ranked, settings.incidents.min_score, settings.incidents.max_posts_per_day)
    return sorted(news_ranked + incident_ranked, key=lambda s: (-s.score, s.title))
