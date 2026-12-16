"""Keyword-based story type and tags (no LLM)."""

from __future__ import annotations

import re

from .config import ClassificationSettings
from .text import fold, term_count

TYPE_PRIORITY = ["release", "funding", "policy", "research", "tool"]
DEFAULT_TAG = "ai-news"
MAX_TAGS = 8


def _count(term: str, text: str) -> int:
    return term_count(term, text)


def classify_type(title: str, text: str, cfg: ClassificationSettings, lane: str = "news") -> str:
    """Pick the type whose keywords appear most (title words count triple)."""
    if lane == "incident":
        return "incident"
    title_f, body_f = fold(title), fold(text[:3000])
    scores: dict[str, int] = {}
    for item_type, words in cfg.item_type_keywords.items():
        scores[item_type] = sum(3 * _count(w, title_f) + _count(w, body_f) for w in words)
    best = max(scores.values(), default=0)
    if best == 0:
        return "other"
    order = {t: i for i, t in enumerate(TYPE_PRIORITY)}
    winners = sorted((t for t, s in scores.items() if s == best), key=lambda t: order.get(t, 99))
    return winners[0]


INCIDENT_PROVIDER_TAGS = {
    "cloudflare": ["cloudflare"],
    "github": ["github"],
    "aws": ["aws", "amazon web services"],
    "azure": ["azure"],
    "google-cloud": ["google cloud", "gcp"],
    "openai": ["openai", "chatgpt"],
}


def suggest_tags(title: str, text: str, cfg: ClassificationSettings, lane: str = "news") -> list[str]:
    """Tags whose keywords appear in title or >=2 times in body. Always returns at least one."""
    title_f, body_f = fold(title), fold(text[:6000])
    scores: dict[str, int] = {}
    for tag, words in cfg.tag_map.items():
        title_hits = sum(_count(w, title_f) for w in words)
        body_hits = sum(_count(w, body_f) for w in words)
        if title_hits >= 1 or body_hits >= 2:
            scores[tag] = 3 * title_hits + body_hits
    if lane == "incident":
        scores["incident"] = max(scores.get("incident", 0), 10)
        for tag, terms in INCIDENT_PROVIDER_TAGS.items():
            if any(_count(t, title_f) > 0 for t in terms):
                scores[tag] = max(scores.get(tag, 0), 8)
    ranked = sorted(scores, key=lambda t: (-scores[t], t))
    return ranked[:MAX_TAGS] or [DEFAULT_TAG]
