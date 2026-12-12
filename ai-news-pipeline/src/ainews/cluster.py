"""Group items that cover the same story."""

from __future__ import annotations

from rapidfuzz import fuzz

from .models import RawItem, Story
from .text import slugify, title_tokens

MIN_SHARED_WORDS = 2


def titles_match(a: str, b: str, threshold: float) -> bool:
    """True when two titles describe the same story.

    Filler and news verbs are ignored, at least two content words must be shared,
    and the remaining words must be similar enough.
    """
    tokens_a, tokens_b = title_tokens(a), title_tokens(b)
    if len(tokens_a & tokens_b) < MIN_SHARED_WORDS:
        return False
    return fuzz.token_set_ratio(" ".join(sorted(tokens_a)), " ".join(sorted(tokens_b))) >= threshold


def cluster_items(items: list[RawItem], threshold: float, slug_max_words: int = 8) -> list[Story]:
    """Greedy clustering. Items are visited best-source-first, so the representative
    title of each cluster comes from the most trusted source."""
    ordered = sorted(items, key=lambda i: (not i.official, -i.weight, i.published, i.url))
    clusters: list[list[RawItem]] = []
    for item in ordered:
        for cluster in clusters:
            if titles_match(cluster[0].title, item.title, threshold):
                cluster.append(item)
                break
        else:
            clusters.append([item])
    return [
        Story(title=c[0].title, slug=slugify(c[0].title, slug_max_words), items=c) for c in clusters
    ]
