"""Deterministic answer-first SEO generators (no LLM required)."""

from __future__ import annotations

import re
from typing import Any

from .config import SeoSettings

TODO_ANSWER = "TODO: write a 2-sentence answer from the facts below"

# Matches numbers including prices ($0.21), percentages (95%), years (2026),
# decimals (2.7), and parameter/context counts glued to units (95B, 422B, 1M, 128K).
CHECKABLE_NUMBER_RE = re.compile(
    r"(?<![A-Za-z0-9.])\$?\d[\d,]*(?:\.\d+)?(?:\s?[BKMTbkmt])?%?(?![A-Za-z0-9])"
)
_CONCRETE_FACT_RE = re.compile(
    r"(?:\$\d|\d[\d,]*(?:\.\d+)?\s?(?:[BKMTbkmt]|%|hrs?|hours?|days?|months?|years?|tokens?|params?|parameters?|users?|gpus?|ms|s\b)|"
    r"\b20\d{2}\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b|"
    r"\b(?:U\.S\.|United States|Canada|Australia|South Korea|UK|EEA|India|Europe|France|China|Japan|global|worldwide)\b|"
    r"\b(?:v\d+\.\d+)\b)",
    re.IGNORECASE,
)
_MD_LINK_RE = re.compile(r"\[([^\]]+)\]\([^)]+\)")
_MD_FORMAT_RE = re.compile(r"[*_`]+")
_HTML_RE = re.compile(r"<[^>]+>")

_INTENT_SUPPORT: dict[str, re.Pattern[str]] = {
    "pricing": re.compile(r"\$\d|\bpric(?:e|ing|ed)\b|\bcost\b|\bcredits?\b|\bfree\b", re.IGNORECASE),
    "usage limits": re.compile(r"\blimit(?:s)?\b|\bquota(?:s)?\b|\ballowance\b|\bhours?/week\b|\bhrs?\b", re.IGNORECASE),
    "parameters": re.compile(r"\b\d+(?:\.\d+)?\s?[BT]\b|\bparameters?\b|\bparams?\b", re.IGNORECASE),
    "open weights": re.compile(r"\bopen[- ]weights?\b|\bopen[- ]source\b|\bmit\b|\blicen[sc]e\b", re.IGNORECASE),
    "countries": re.compile(
        r"\bcountr(?:y|ies)\b|\bregions?\b|\bmarkets?\b|\bU\.S\.|\bCanada\b|\bAustralia\b|\bSouth Korea\b|\bEEA\b|\bUK\b",
        re.IGNORECASE,
    ),
    "release date": re.compile(
        r"\breleased?\b|\blaunched?\b|\bannounced?\b|\b20\d{2}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d",
        re.IGNORECASE,
    ),
    "SDK": re.compile(r"\bsdk\b", re.IGNORECASE),
    "how to use": re.compile(r"\binstall\b|\bcli\b|\bapi\b|\bget(?:ting)? started\b|\brun\b", re.IGNORECASE),
    "features": re.compile(r"\bcontext\b|\bfeatures?\b|\bsupports?\b|\bmode\b|\btools?\b", re.IGNORECASE),
    "vs": re.compile(r"\bvs\.?\b|\bversus\b|\bcompared?\b|\bcomparison\b", re.IGNORECASE),
    "explained": re.compile(r"\bhow\b|\barchitecture\b|\bmodel\b|\bbenchmark\b", re.IGNORECASE),
    "what happened": re.compile(r"\boutage\b|\bdown\b|\bincident\b|\bdisruption\b", re.IGNORECASE),
    "status": re.compile(r"\bstatus\b|\bresolved\b|\brecovered\b|\binvestigating\b|\bactive\b", re.IGNORECASE),
    "root cause": re.compile(r"\bcause\b|\bconfig\b|\bbug\b|\bregression\b|\bmisconfig", re.IGNORECASE),
}


def strip_plain(text: str) -> str:
    """Convert light markdown/HTML to clean single-line plain text with no links."""
    out = _HTML_RE.sub("", text or "")
    out = _MD_LINK_RE.sub(r"\1", out)
    out = _MD_FORMAT_RE.sub("", out)
    return " ".join(out.split()).strip()


def normalize_number_token(raw: str) -> str:
    """Normalize a checkable number token for comparison (e.g. '$0.21' -> '0.21', '95B' -> '95b')."""
    cleaned = raw.strip().lstrip("$").replace(",", "").replace(" ", "").lower()
    suffix = ""
    if cleaned.endswith("%"):
        suffix = "%"
        cleaned = cleaned[:-1]
    elif cleaned and cleaned[-1] in {"b", "k", "m", "t"}:
        suffix = cleaned[-1]
        cleaned = cleaned[:-1]
    try:
        return f"{float(cleaned):g}{suffix}"
    except ValueError:
        return cleaned + suffix


def extract_checkable_numbers(text: str) -> list[str]:
    """Return raw number tokens found in `text` (prices, %, years, 95B/422B, etc.)."""
    return [m.group(0).rstrip(",") for m in CHECKABLE_NUMBER_RE.finditer(text or "")]


def extract_entity_name(title: str) -> str:
    """Extract the leading product/entity name from a story title."""
    clean = strip_plain(title)
    for sep in (":", " — ", " – ", " - "):
        if sep in clean:
            head = clean.split(sep, 1)[0].strip()
            if 3 <= len(head) <= 40:
                return head
    words = clean.split()
    return " ".join(words[:3]).rstrip(".,;:")


def _collect_facts(record: dict[str, Any]) -> list[str]:
    items: list[str] = []
    for fact in record.get("key_facts") or []:
        plain = strip_plain(str(fact))
        if plain and not plain.startswith("TODO") and not plain.startswith("_TODO"):
            items.append(plain.rstrip("."))
    for row in record.get("table_rows") or []:
        if not isinstance(row, dict):
            continue
        label = strip_plain(str(row.get("label") or ""))
        value = strip_plain(str(row.get("value") or ""))
        if value and not value.startswith("TODO") and not value.startswith("_TODO"):
            entry = f"{label}: {value}" if label else value
            items.append(entry.rstrip("."))
    # Deduplicate preserving order
    seen: set[str] = set()
    out: list[str] = []
    for item in items:
        key = item.lower()
        if key not in seen:
            seen.add(key)
            out.append(item)
    return out


def _is_concrete(fact: str) -> bool:
    return bool(_CONCRETE_FACT_RE.search(fact))


def _fact_priority(fact: str) -> int:
    """Order: key number (1), availability/date (2), price/limit (3), other (4)."""
    low = fact.lower()
    if any(k in low for k in ("size", "param", "context", "benchmark", "version", "funding")):
        return 1
    if any(k in low for k in ("released", "announced", "available", "countr", "date", "status")):
        return 2
    if any(k in low for k in ("price", "pricing", "$", "limit", "quota", "allowance", "cost")):
        return 3
    return 4


def _trim_whole_words(text: str, max_chars: int) -> str:
    """Trim `text` to <= max_chars on whole words without adding ellipses."""
    clean = " ".join(text.split()).strip()
    if len(clean) <= max_chars:
        return clean
    clipped = clean[:max_chars].rsplit(" ", 1)[0].rstrip(" ,;:-—–")
    return clipped if clipped else clean[:max_chars].rstrip(" ,;:-—–")


def build_answer(
    record: dict[str, Any],
    *,
    min_chars: int = 120,
    max_chars: int = 300,
) -> tuple[str, bool]:
    """Build a deterministic plain-text `answer` (120..300 chars) from extracted facts.

    Returns (answer_text, is_todo).
    """
    facts = _collect_facts(record)
    concrete = [f for f in facts if _is_concrete(f)]
    if len(concrete) < 2:
        return TODO_ANSWER, True

    ordered = sorted(concrete, key=_fact_priority)[:4]
    entity = extract_entity_name(str(record.get("title") or ""))
    item_type = str(record.get("item_type") or "other")
    lead_bits: list[str] = [f"{entity} ({item_type}) key details"]

    chosen: list[str] = []
    for fact in ordered:
        candidate = f"{'. '.join(lead_bits + chosen + [fact])}."
        if len(candidate) <= max_chars:
            chosen.append(fact)

    if len(chosen) < 2:
        chosen = ordered[:2]

    answer = f"{entity} ({item_type}): " + "; ".join(chosen) + "."
    answer = strip_plain(answer)
    if len(answer) < min_chars:
        # Enrich with remaining concrete facts or clean summary (no markdown/links)
        for extra in facts:
            if extra in chosen:
                continue
            cand = answer[:-1] + f"; {extra}."
            if len(cand) <= max_chars:
                answer = cand
            if len(answer) >= min_chars:
                break
    if len(answer) < min_chars:
        summary = strip_plain(str(record.get("summary_short") or "")).rstrip(".")
        if summary and not summary.startswith("TODO") and not summary.startswith("_TODO"):
            cand = f"{answer} {summary}."
            if len(cand) <= max_chars:
                answer = cand
            else:
                room = max_chars - len(answer) - 2
                if room >= 20:
                    answer = f"{answer} {_trim_whole_words(summary, room)}."

    if len(answer) > max_chars:
        answer = _trim_whole_words(answer, max_chars - 1).rstrip(".") + "."

    return answer, False


def pick_intent_word(item_type: str, facts_text: str, seo: SeoSettings) -> str | None:
    """Choose the top intent word for `item_type` supported by extracted facts."""
    candidates = seo.intent_words.get(item_type) or seo.intent_words.get("release") or []
    for word in candidates:
        pat = _INTENT_SUPPORT.get(word)
        if pat is None or pat.search(facts_text):
            return word
    return None


def _fit_title(text: str, max_chars: int, suffix: str) -> str:
    """Ensure title <= max_chars (with suffix if it fits, otherwise without), never ending in '...'."""
    clean = strip_plain(text).rstrip(".")
    if suffix and len(clean) + len(suffix) <= max_chars:
        return clean
    if len(clean) <= max_chars:
        return clean
    return _trim_whole_words(clean, max_chars)


def build_seo_titles(
    title: str,
    item_type: str,
    facts_text: str,
    seo: SeoSettings,
) -> tuple[str, list[str]]:
    """Return (best_seo_title, up_to_3_alternatives) strictly <= seo.title_max, never ending in '...'."""
    entity = extract_entity_name(title)
    max_chars = seo.title_max
    suffix = seo.title_suffix or ""
    intent = pick_intent_word(item_type, facts_text, seo)
    supported_intents = [
        w
        for w in (seo.intent_words.get(item_type) or [])
        if (_INTENT_SUPPORT.get(w) is None or _INTENT_SUPPORT[w].search(facts_text))
    ]

    raw_candidates: list[str] = []
    if intent:
        raw_candidates.append(f"{entity}: {intent.title()}")
        raw_candidates.append(f"{entity} {intent.title()}")
    for alt_w in supported_intents:
        if alt_w != intent:
            raw_candidates.append(f"{entity}: {alt_w.title()}")
    raw_candidates.append(f"{entity} Guide")
    raw_candidates.append(entity)

    # Deduplicate while preserving priority & fitting within max_chars
    final: list[str] = []
    seen: set[str] = set()
    for cand in raw_candidates:
        fitted = _fit_title(cand, max_chars, suffix)
        if fitted and not fitted.endswith("...") and fitted.lower() not in seen:
            seen.add(fitted.lower())
            final.append(fitted)

    best = final[0] if final else _trim_whole_words(strip_plain(title), max_chars)
    alternatives = final[1:4]
    while len(alternatives) < 3:
        fallback = _fit_title(f"{entity} Overview", max_chars, suffix) if len(alternatives) == 0 else _fit_title(entity, max_chars, suffix)
        if fallback.lower() in {a.lower() for a in alternatives}:
            break
        alternatives.append(fallback)
    return best, alternatives[:3]


def build_description(
    record: dict[str, Any],
    *,
    min_chars: int = 140,
    max_chars: int = 155,
) -> str:
    """Build a 140..155 char meta description grounded in extracted facts."""
    existing = strip_plain(str(record.get("description") or ""))
    if min_chars <= len(existing) <= max_chars:
        return existing

    entity = extract_entity_name(str(record.get("title") or ""))
    facts = _collect_facts(record)
    summary = strip_plain(str(record.get("summary_short") or "")).rstrip(".")

    parts: list[str] = []
    if facts:
        parts.append(f"{entity}: {facts[0]}")
        for f in facts[1:]:
            if len(". ".join(parts + [f]) + ".") <= max_chars:
                parts.append(f)
    elif summary:
        parts.append(summary)
    else:
        parts.append(strip_plain(str(record.get("title") or "")))

    desc = ". ".join(parts).rstrip(".") + "."
    if len(desc) < min_chars and summary:
        cand = f"{desc} {summary}."
        if len(cand) <= max_chars:
            desc = cand
        else:
            room = max_chars - len(desc) - 2
            if room >= 12:
                desc = f"{desc} {_trim_whole_words(summary, room)}."

    if len(desc) < min_chars:
        pad = " Read the verified facts, specs, and builder takeaways on Panda Coding School."
        if len(desc) + len(pad) <= max_chars:
            desc = desc + pad
        else:
            desc = _trim_whole_words(desc + pad, max_chars - 1).rstrip(".") + "."

    if len(desc) > max_chars:
        desc = _trim_whole_words(desc, max_chars - 1).rstrip(".") + "."
    return desc


def is_todo_answer(answer: str | None) -> bool:
    if not answer:
        return True
    cleaned = answer.strip()
    return cleaned.startswith("TODO:") or cleaned.startswith("_TODO:")
