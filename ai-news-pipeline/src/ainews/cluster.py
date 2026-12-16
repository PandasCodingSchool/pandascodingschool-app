"""Group items that cover the same story using anchor clustering (no transitive snowballing)."""

from __future__ import annotations

from collections import Counter
import logging
import re
from typing import Any, Iterable

from rapidfuzz import fuzz

from .models import RawItem, Story
from .text import STOPWORDS, fold, slugify, term_matches, title_tokens

log = logging.getLogger("ainews.cluster")

MIN_SHARED_WORDS = 2
MIN_DISTINCTIVE_LEN = 5
_CODE_RE = re.compile(r"\b[A-Z]{2,4}\b")
_PAREN_RE = re.compile(r"\([^)]+\)")
_ISO_DATE_RE = re.compile(r"\b20\d{2}-\d{2}-\d{2}\b")

GENERIC_CLUSTER_WORDS = frozenset(
    """understanding human enterprise software model models agent agents cloud server servers
    system systems update updates latest report guide using build building works working today
    world company companies users developer developers research security platform service services
    feature features network memory index query browser browsers python database compliance
    audits encryption feedback billing deployments footprint frameworks gateways runtimes local
    offline inference safety policies quotas sandboxes multilingual compiler kernel containers
    future price market global digital tools issue issues error errors status
    gemini claude chatgpt copilot llama""".split()
)


def _notice_pattern(title: str) -> str | None:
    """Normalize repeated provider status notices like 'BOS (Boston) on 2026-12-17'."""
    norm = _ISO_DATE_RE.sub("<DATE>", title)
    norm = _PAREN_RE.sub("(<LOC>)", norm)
    norm = _CODE_RE.sub("<CODE>", norm)
    if norm == title:
        return None
    return norm.lower().strip()


def titles_match(a: str, b: str, threshold: float) -> bool:
    """True when two titles describe the same story.

    Filler and news verbs are ignored, at least two content words must be shared,
    and the remaining words must be similar enough.
    """
    tokens_a, tokens_b = title_tokens(a), title_tokens(b)
    if len(tokens_a & tokens_b) < MIN_SHARED_WORDS:
        return False
    return fuzz.token_set_ratio(" ".join(sorted(tokens_a)), " ".join(sorted(tokens_b))) >= threshold


def _watchlist_entities(title: str, entities: list[str]) -> set[str]:
    if not entities:
        return set()
    folded = fold(title)
    return {e for e in entities if term_matches(e, folded)}


def _entities_conflict(ent_a: set[str], ent_b: set[str]) -> bool:
    return bool(ent_a and ent_b and not (ent_a & ent_b))


def compute_distinctive_tokens(
    items: list[RawItem],
    *,
    rare_token_max_titles: int = 4,
    vendors: Iterable[str] = (),
) -> set[str]:
    """Tokens with len >= 5, not stopword/vendor/generic, in at most `rare_token_max_titles` titles."""
    vendor_set = {v.lower() for v in vendors}
    doc_freq: Counter[str] = Counter()
    for item in items:
        doc_freq.update(title_tokens(item.title))
    return {
        tok
        for tok, freq in doc_freq.items()
        if len(tok) >= MIN_DISTINCTIVE_LEN
        and tok not in STOPWORDS
        and tok not in GENERIC_CLUSTER_WORDS
        and tok not in vendor_set
        and freq <= rare_token_max_titles
    }


def _pair_match_reason(
    a: RawItem,
    b: RawItem,
    *,
    threshold: float,
    ent_a: set[str],
    ent_b: set[str],
    dist_a: set[str],
    dist_b: set[str],
    pat_a: str | None,
    pat_b: str | None,
    window_sec: float,
) -> str | None:
    if a.lane != b.lane or a.status_page != b.status_page:
        return None
    if a.status_page and b.status_page and a.source == b.source and pat_a is not None and pat_a == pat_b:
        return "repeated provider notice pattern"
    if _entities_conflict(ent_a, ent_b):
        return None
    if titles_match(a.title, b.title, threshold):
        return "common-words rule"
    shared = dist_a & dist_b
    if shared and abs((a.published - b.published).total_seconds()) <= window_sec:
        return f"rare token: {', '.join(sorted(shared))}"
    return None


def cluster_items(
    items: list[RawItem],
    threshold: float,
    slug_max_words: int = 8,
    *,
    rare_token_max_titles: int = 4,
    cluster_window_hours: float = 48.0,
    max_cluster_size: int = 8,
    vendors: Iterable[str] = (),
    products: Iterable[str] = (),
) -> list[Story]:
    """Deterministic anchor clustering.

    Items are processed official-first, then weight, publish time, URL.
    Each cluster has an anchor (its first item). A new item joins only if it matches the anchor
    (same lane, cluster below `max_cluster_size`, and when the cluster already has >=3 members,
    it must also match at least half of the existing members).
    """
    if not items:
        return []

    ordered = sorted(items, key=lambda i: (not i.official, -i.weight, i.published, i.url))
    all_entities = [e.lower() for e in (*vendors, *products)]
    distinctive = compute_distinctive_tokens(
        ordered, rare_token_max_titles=rare_token_max_titles, vendors=vendors
    )

    ent_list = [_watchlist_entities(i.title, all_entities) for i in ordered]
    dist_list = [title_tokens(i.title) & distinctive for i in ordered]
    pat_list = [_notice_pattern(i.title) if i.status_page else None for i in ordered]
    window_sec = cluster_window_hours * 3600

    # Each cluster tracks member indices and per-member link reason to the anchor.
    clusters: list[tuple[list[int], dict[str, str], set[str]]] = []

    for idx, item in enumerate(ordered):
        joined = False
        for members, links, reasons in clusters:
            if len(members) >= max_cluster_size:
                continue
            anchor_idx = members[0]
            anchor_reason = _pair_match_reason(
                ordered[anchor_idx],
                item,
                threshold=threshold,
                ent_a=ent_list[anchor_idx],
                ent_b=ent_list[idx],
                dist_a=dist_list[anchor_idx],
                dist_b=dist_list[idx],
                pat_a=pat_list[anchor_idx],
                pat_b=pat_list[idx],
                window_sec=window_sec,
            )
            if anchor_reason is None:
                continue
            if len(members) >= 3:
                match_count = sum(
                    1
                    for m in members
                    if _pair_match_reason(
                        ordered[m],
                        item,
                        threshold=threshold,
                        ent_a=ent_list[m],
                        ent_b=ent_list[idx],
                        dist_a=dist_list[m],
                        dist_b=dist_list[idx],
                        pat_a=pat_list[m],
                        pat_b=pat_list[idx],
                        window_sec=window_sec,
                    )
                    is not None
                )
                if match_count * 2 < len(members):
                    continue
            members.append(idx)
            links[item.url] = anchor_reason
            reasons.add(anchor_reason)
            joined = True
            break
        if not joined:
            clusters.append(([idx], {item.url: "anchor"}, set()))

    stories: list[Story] = []
    for members, links, reasons in clusters:
        group_items = [ordered[m] for m in members]
        rep = group_items[0]
        reason = "; ".join(sorted(reasons)) if len(group_items) > 1 else "anchor-only"
        stories.append(
            Story(
                title=rep.title,
                slug=slugify(rep.title, slug_max_words),
                items=group_items,
                cluster_reason=reason,
                member_links=links,
            )
        )
    return stories


def check_cluster_health(
    stories: list[Story],
    *,
    max_domains: int = 10,
    slug_max_words: int = 8,
) -> tuple[list[Story], dict[str, Any]]:
    """Verify no cluster exceeds `max_domains`; split any oversized cluster and warn."""
    oversized = [s for s in stories if len(s.domains) > max_domains]
    cluster_warning = bool(oversized)
    out: list[Story] = []
    for story in stories:
        if len(story.domains) <= max_domains:
            out.append(story)
            continue
        log.warning(
            "cluster_warning: splitting oversized cluster %r (%d domains > max %d)",
            story.title,
            len(story.domains),
            max_domains,
        )
        # Split into deterministic chunks bounded by max_domains
        chunk: list[RawItem] = []
        chunk_domains: set[str] = set()
        for item in story.items:
            if chunk and len(chunk_domains | {item.domain}) > max_domains:
                rep = chunk[0]
                out.append(
                    Story(
                        title=rep.title,
                        slug=slugify(rep.title, slug_max_words),
                        items=chunk,
                        cluster_reason="split after cluster_warning",
                        member_links={it.url: ("anchor" if i == 0 else "split chunk") for i, it in enumerate(chunk)},
                    )
                )
                chunk = []
                chunk_domains = set()
            chunk.append(item)
            chunk_domains.add(item.domain)
        if chunk:
            rep = chunk[0]
            out.append(
                Story(
                    title=rep.title,
                    slug=slugify(rep.title, slug_max_words),
                    items=chunk,
                    cluster_reason="split after cluster_warning",
                    member_links={it.url: ("anchor" if i == 0 else "split chunk") for i, it in enumerate(chunk)},
                )
            )

    health = {
        "largest_cluster": max((len(s.items) for s in out), default=0),
        "clusters_ge_3": sum(1 for s in out if len(s.items) >= 3),
        "oversized_count": len(oversized),
        "cluster_warning": cluster_warning,
    }
    return out, health
