"""Keyword-based story type and tags (no LLM)."""

from __future__ import annotations

import re

from .config import ClassificationSettings
from .text import fold

TYPE_PRIORITY = ["release", "funding", "policy", "research", "tool"]
DEFAULT_TAG = "ai-news"
MAX_TAGS = 8


def _count(term: str, text: str) -> int:
    return len(re.findall(rf"\b{re.escape(term.lower())}\b", text))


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


def suggest_tags(title: str, text: str, cfg: ClassificationSettings) -> list[str]:
    """Tags whose keywords appear in title or >=2 times in body. Always returns at least one."""
    title_f, body_f = fold(title), fold(text[:6000])
    scores: dict[str, int] = {}
    for tag, words in cfg.tag_map.items():
        title_hits = sum(_count(w, title_f) for w in words)
        body_hits = sum(_count(w, body_f) for w in words)
        if title_hits >= 1 or body_hits >= 2:
            scores[tag] = 3 * title_hits + body_hits
    ranked = sorted(scores, key=lambda t: (-scores[t], t))
    return ranked[:MAX_TAGS] or [DEFAULT_TAG]
