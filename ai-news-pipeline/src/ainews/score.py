"""Rank stories with a transparent weighted formula (no LLM)."""

from __future__ import annotations

import re
from datetime import datetime

from .cluster import GENERIC_CLUSTER_WORDS, MIN_DISTINCTIVE_LEN
from .config import Settings
from .models import Story
from .text import STOPWORDS, fold, term_matches, title_tokens

COMPONENTS = ("source", "recency", "coverage", "community", "keywords")


def _contains(term: str, text: str) -> bool:
    return term_matches(term, text)


def _clamp(value: float) -> float:
    return max(0.0, min(1.0, value))


def is_incident(story: Story, settings: Settings) -> bool:
    """Return True when a story belongs in the incident lane (decided from anchor item only)."""
    inc = settings.incidents
    if not inc.enabled or not story.items:
        return False
    anchor = story.items[0]
    text = fold(f"{anchor.title} {anchor.summary[:300]}")
    if anchor.status_page:
        is_maint = any(_contains(term, text) for term in inc.exclude_terms)
        if is_maint and not inc.include_maintenance:
            return False
        if inc.active_terms:
            return any(_contains(term, text) for term in inc.active_terms) or (is_maint and inc.include_maintenance)
        return True
    has_kw = any(_contains(term, text) for term in inc.keywords)
    has_rel = any(_contains(term, text) for term in inc.relevance_terms)
    return has_kw and has_rel


_BUILTIN_RELEVANCE_TERMS = ("ai", "artificial intelligence", "llm")


def audience_filter_reason(story: Story, settings: Settings) -> str | None:
    """Return a drop reason if a general-scope story fails the audience relevance gate."""
    aud = settings.audience
    if not aud.relevance_terms and not aud.exclude_terms:
        return None
    if not story.items or not all(i.scope == "general" for i in story.items):
        return None
    anchor = story.items[0]
    title_f = fold(anchor.title)
    text = fold(f"{anchor.title} {anchor.summary[:300]}")
    watch_entities = settings.watchlist.vendors + settings.watchlist.products
    has_watch = any(_contains(w, text) for w in watch_entities)
    has_dev_title = any(_contains(t, title_f) for t in aud.developer_terms)
    excluded = next((term for term in aud.exclude_terms if _contains(term, text)), None)
    if excluded and not (has_watch and has_dev_title):
        return f"excluded term ({excluded})"
    if aud.relevance_terms:
        rel_terms = list(aud.relevance_terms) + list(watch_entities) + list(_BUILTIN_RELEVANCE_TERMS)
        if not any(_contains(term, text) for term in rel_terms):
            return "no audience relevance term"
    return None


def score_story(
    story: Story, settings: Settings, now: datetime, lane: str | None = None
) -> tuple[float, dict[str, float]]:
    """Return (score 0-100, component breakdown with each component in 0..1)."""
    cfg = settings.scoring
    lookback = settings.run.lookback_hours
    use_lane = lane or story.lane

    source = max(i.weight for i in story.items)

    age_hours = max(0.0, (now - story.newest).total_seconds() / 3600)
    if cfg.recency.mode == "half_life":
        recency = _clamp(0.5 ** (age_hours / cfg.recency.half_life_hours))
    else:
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
        if story.items and story.items[0].status_page:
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
        aud_bonus = (
            settings.audience.bonus
            if any(_contains(term, text) for term in settings.audience.relevance_terms)
            else 0.0
        )
        keywords = _clamp(min(1.0, boost + min(0.5, dev_hits * 0.15) + aud_bonus) - penalty - consumer_penalty)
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


def _story_distinctive_tokens(stories: list[Story], settings: Settings) -> set[str]:
    """Tokens with len >= 5, not stopword/generic/vendor, appearing in at most rare_token_max_titles stories."""
    from collections import Counter

    vendor_set = {v.lower() for v in settings.watchlist.vendors}
    story_freq: Counter[str] = Counter()
    for story in stories:
        if story.items:
            story_freq.update(title_tokens(story.items[0].title))
    max_titles = settings.dedupe.rare_token_max_titles
    return {
        tok
        for tok, freq in story_freq.items()
        if len(tok) >= MIN_DISTINCTIVE_LEN
        and tok not in STOPWORDS
        and tok not in GENERIC_CLUSTER_WORDS
        and tok not in vendor_set
        and freq <= max_titles
    }


def is_breaking(
    story: Story,
    settings: Settings,
    distinctive_tokens: set[str] | None = None,
) -> bool:
    """True if >= min_domains distinct domains share a distinctive anchor token within window_hours."""
    cfg = settings.breaking
    if not cfg.enabled or not story.items:
        return False
    domain_count = len(story.domains)
    if domain_count < cfg.min_domains or domain_count > cfg.max_domains:
        return False

    vendor_set = {v.lower() for v in settings.watchlist.vendors}
    anchor_tokens = title_tokens(story.items[0].title)
    if distinctive_tokens is not None:
        candidate_tokens = anchor_tokens & distinctive_tokens
    else:
        candidate_tokens = {
            tok
            for tok in anchor_tokens
            if len(tok) >= MIN_DISTINCTIVE_LEN
            and tok not in STOPWORDS
            and tok not in GENERIC_CLUSTER_WORDS
            and tok not in vendor_set
        }
    if not candidate_tokens:
        return False

    window_sec = cfg.window_hours * 3600
    items = sorted(story.items, key=lambda i: i.published)
    item_tokens = {id(item): title_tokens(item.title) for item in items}
    for tok in sorted(candidate_tokens):
        matching = [item for item in items if tok in item_tokens[id(item)]]
        for start_item in matching:
            t0 = start_item.published
            domains_in_window = {
                item.domain
                for item in matching
                if 0 <= (item.published - t0).total_seconds() <= window_sec
            }
            if len(domains_in_window) >= cfg.min_domains:
                return True
    return False


def detect_launch(story: Story, settings: Settings) -> list[str]:
    """Return matching launch reasons if story is a LAUNCH, else empty list."""
    lcfg = settings.launch
    if not lcfg.terms:
        return []
    title_f = fold(story.title)
    if any(_contains(term, title_f) for term in settings.scoring.keyword_penalty):
        return []

    reasons: list[str] = []
    if lcfg.official_sources_count_as_launch:
        for item in story.items:
            if not item.official:
                continue
            it_f = fold(item.title)
            if any(_contains(term, it_f) for term in settings.scoring.keyword_penalty):
                continue
            matched = [t for t in lcfg.terms if _contains(t, it_f)]
            if matched:
                reasons.append(f"official:{matched[0]}")
                break

    combined = fold(" ".join([story.title] + [i.title for i in story.items] + [story.primary.summary[:300]]))
    watch_hits = [w for w in settings.watchlist.vendors + settings.watchlist.products if _contains(w, combined)]
    term_hits = [t for t in lcfg.terms if _contains(t, combined)]
    if watch_hits and term_hits:
        for w in watch_hits[:2]:
            if w not in reasons:
                reasons.append(w)
        for t in term_hits[:2]:
            if t not in reasons:
                reasons.append(t)
    return reasons


def _apply_keep(stories: list[Story], min_score: float, cap: int) -> None:
    kept = 0
    total_qualifying = sum(1 for s in stories if s.launch or s.breaking or s.score >= min_score)
    qualifying_rank = 0
    for story in stories:
        if story.launch or story.breaking or story.score >= min_score:
            qualifying_rank += 1
            if kept < cap:
                story.kept = True
                story.not_kept_reason = ""
                kept += 1
            else:
                story.kept = False
                story.not_kept_reason = f"cut by daily cap (rank {qualifying_rank} of {total_qualifying})"
        else:
            story.kept = False
            story.not_kept_reason = f"below minimum ({story.score:g} < {min_score:g})"


def _score_and_flag(
    story: Story,
    settings: Settings,
    now: datetime,
    lane: str,
    distinctive_tokens: set[str] | None = None,
) -> None:
    story.lane = lane  # type: ignore[assignment]
    story.kept = False
    story.breaking = is_breaking(story, settings, distinctive_tokens=distinctive_tokens)
    story.launch_reasons = detect_launch(story, settings) if lane == "news" else []
    story.launch = bool(story.launch_reasons)
    score, breakdown = score_story(story, settings, now, lane=lane)
    if lane == "news" and story.items:
        aud = settings.audience
        anchor = story.items[0]
        title_f = fold(anchor.title)
        lead_f = fold(anchor.summary[:300])
        has_dev_title = any(_contains(t, title_f) for t in aud.developer_terms)
        has_dev_lead = (not has_dev_title) and any(_contains(t, lead_f) for t in aud.developer_terms)
        if has_dev_title:
            score += aud.developer_title_bonus
        elif has_dev_lead:
            score += aud.developer_lead_bonus
        elif any(_contains(t, f"{title_f} {lead_f}") for t in aud.consumer_terms):
            score -= aud.consumer_penalty
        if settings.scoring.trending_bonus and (
            any(i.kind == "trends" for i in story.items)
            or any(_contains(t, f"{title_f} {lead_f}") for t in settings.scoring.trending_tags)
        ):
            score += settings.scoring.trending_bonus
    if story.breaking:
        score += settings.breaking.bonus
    if story.launch:
        score += settings.launch.bonus
    story.score, story.breakdown = round(max(0.0, min(100.0, score)), 1), breakdown


def rank_stories(
    stories: list[Story], settings: Settings, now: datetime, limit: int | None = None
) -> list[Story]:
    """Score every story, sort best-first and mark the ones to keep.

    A story is kept when it reaches its lane's `min_score` (or is launch/breaking), up to the lane cap.
    Fewer qualifying stories means fewer posts; the list is never padded.
    """
    news_cap = limit if limit is not None else settings.run.max_posts_per_day
    dist_tokens = _story_distinctive_tokens(stories, settings)
    if not settings.incidents.enabled:
        eligible: list[Story] = []
        for story in stories:
            story.filtered_reason = audience_filter_reason(story, settings)
            if story.filtered_reason:
                story.kept = False
                story.not_kept_reason = f"filtered: {story.filtered_reason}"
                continue
            _score_and_flag(story, settings, now, lane="news", distinctive_tokens=dist_tokens)
            eligible.append(story)
        ranked = sorted(eligible, key=lambda s: (-s.score, s.title))
        _apply_keep(ranked, settings.run.min_score, news_cap)
        return ranked

    news_stories: list[Story] = []
    incident_stories: list[Story] = []
    for story in stories:
        story.filtered_reason = None
        story.not_kept_reason = ""
        if is_incident(story, settings):
            _score_and_flag(story, settings, now, lane="incident", distinctive_tokens=dist_tokens)
            incident_stories.append(story)
        elif story.items and story.items[0].lane == "news":
            reason = audience_filter_reason(story, settings)
            if reason:
                story.filtered_reason = reason
                story.kept = False
                story.not_kept_reason = f"filtered: {reason}"
                continue
            _score_and_flag(story, settings, now, lane="news", distinctive_tokens=dist_tokens)
            news_stories.append(story)

    news_ranked = sorted(news_stories, key=lambda s: (-s.score, s.title))
    incident_ranked = sorted(incident_stories, key=lambda s: (-s.score, s.title))
    _apply_keep(news_ranked, settings.run.min_score, news_cap)
    _apply_keep(incident_ranked, settings.incidents.min_score, settings.incidents.max_posts_per_day)
    return sorted(news_ranked + incident_ranked, key=lambda s: (-s.score, s.title))
