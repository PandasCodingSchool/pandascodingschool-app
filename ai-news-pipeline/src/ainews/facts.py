"""Pull checkable facts out of article text with regular expressions (no LLM).

Every fact is a short matched span, not a copied sentence. The sentence it came from is
kept for debugging so a human can see why it was extracted.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime

from .text import sentences

LABELS = {
    "params": "Size",
    "context": "Context window",
    "price": "Pricing",
    "speed": "Speed",
    "benchmark": "Benchmark",
    "version": "Version",
    "stat": "Stat",
    "funding": "Funding",
    "impact": "Impact",
}
KIND_LIMIT = {
    "params": 2,
    "context": 1,
    "price": 3,
    "speed": 1,
    "benchmark": 3,
    "version": 1,
    "stat": 2,
    "funding": 2,
    "impact": 2,
}
MAX_FACTS = 8

_PATTERNS: dict[str, list[re.Pattern[str]]] = {
    "params": [
        re.compile(
            r"\b\d+(?:\.\d+)?[\s-]?(?:(?i:trillion|billion|tn|bn)|T|B)"
            r"(?:[\s-]+(?i:active|total))?[\s-]+(?i:parameters?)\b"
        )
    ],
    "context": [
        re.compile(
            r"\b\d+(?:\.\d+)?[\s-]?(?:(?i:million|mn|thousand)|[MK])?[\s-]?(?i:tokens?)[\s-]+"
            r"(?i:context)(?:[\s-]+(?i:window))?\b"
        ),
        re.compile(
            r"(?i:context window of )(?:(?i:up to )?)\d+(?:\.\d+)?[\s-]?(?:(?i:million|mn|thousand)|[MK])?"
            r"[\s-]?(?i:tokens?)"
        ),
    ],
    "price": [re.compile(r"\$\d[\d,]*(?:\.\d+)?(?:[ \t]+[A-Za-z0-9/%-]+){0,6}")],
    "speed": [
        re.compile(
            r"(?:(?i:more than|over|up to)\s+)?\d[\d,]*\+?\s+(?:(?i:output)\s+)?(?i:tokens)\s*"
            r"(?:(?i:per)|/)\s*(?i:second|sec)\b"
        )
    ],
    "benchmark": [
        re.compile(r"\b\d{1,3}(?:\.\d+)?%\s+on\s+[A-Z][\w.-]*(?:[ ][A-Z0-9][\w.-]*){0,2}"),
        re.compile(
            r"(?i:scored|score of|reached|achieved)\s+\d+(?:\.\d+)?%?\s+on\s+[A-Z][\w.-]*(?:[ ][A-Z0-9][\w.-]*){0,2}"
        ),
    ],
    "version": [re.compile(r"\b(?:(?i:version)|[vV])\s?\d+(?:\.\d+){1,2}\b")],
    "stat": [
        re.compile(
            r"\b\d{1,3}(?:\.\d+)?%(?:\s+(?:of|in|on|for|more|less|faster|slower))?(?:\s+[a-z][a-z-]*){1,3}"
        )
    ],
    "funding": [
        re.compile(
            r"\$\d[\d,]*(?:\.\d+)?(?:\s+(?:million|billion|mn|bn|[MB]))?(?:\s+(?:Series\s+[A-Z]|seed|round|funding|valuation))?"
        )
    ],
    "impact": [
        re.compile(
            r"\b(?:(?:\d[\d,]*(?:\.\d+)?(?:\s+(?:thousand|million|billion))?)|(?:hundreds|thousands|millions|billions)\s+of)"
            r"(?:\s+[A-Za-z][A-Za-z-]*){1,3}\s+"
            r"(?:cancelled|canceled|delayed|affected|impacted|disrupted|offline|down|exposed|leaked|breached|stranded|grounded)\b",
            re.I,
        )
    ],
}

_FUNDING_CONTEXT = re.compile(r"\b(?:raise[sd]?|raising|valuation|acquir\w+|acquisition|funding|series\s+[a-z])\b", re.I)

_PRICE_WORDS = ("token", "month", "/mo", "user", "seat", "year", "million", "per ", "input", "output")
_PRICE_TRAILING = {"and", "or", "for", "on", "a", "the", "to", "with", "per", "of", "in", "at", "by", "is", "are"}

_DATE = re.compile(
    r"\b(?:January|February|March|April|May|June|July|August|September|October|November|December)"
    r"\s+\d{1,2},\s+20\d{2}\b"
)
_LICENSE = re.compile(
    r"\b(?:[A-Z][\w.-]*\s+){1,4}(?:Open-Weights?\s+)?License\b|\bApache[- ]2\.0\b|\bMIT License\b"
)
_PLATFORMS = {
    "Amazon Bedrock": re.compile(r"\bBedrock\b"),
    "Hugging Face": re.compile(r"\bHugging Face\b"),
    "SageMaker AI": re.compile(r"\bSageMaker\b"),
    "Microsoft Azure": re.compile(r"\bAzure\b"),
    "Google Vertex AI": re.compile(r"\bVertex AI\b"),
    "OpenRouter": re.compile(r"\bOpenRouter\b"),
    "Ollama": re.compile(r"\bOllama\b"),
    "GitHub": re.compile(r"\bGitHub\b"),
}
_AVAILABILITY_WORDS = re.compile(r"\b(?:available|access|deploy\w*|download\w*|via|through|host\w*|run)\b", re.I)


@dataclass
class Fact:
    kind: str
    span: str  # shown to readers (tidied)
    sentence: str
    raw: str = ""  # exact text matched in the source, for tracing

    @property
    def text(self) -> str:
        return f"{LABELS[self.kind]}: {self.span}"


def _sentence_spans(text: str) -> list[tuple[int, int, str]]:
    spans, pos = [], 0
    for sent in sentences(text):
        start = text.find(sent, pos)
        if start == -1:
            continue
        spans.append((start, start + len(sent), sent))
        pos = start + len(sent)
    return spans


def _sentence_at(spans: list[tuple[int, int, str]], index: int) -> str:
    return next((s for start, end, s in spans if start <= index < end), "")


def _clean_price(span: str) -> str | None:
    words = span.split()
    while len(words) > 1 and words[-1].lower().strip(".,;") in _PRICE_TRAILING:
        words.pop()
    cleaned = " ".join(words).rstrip(".,;:")
    if not any(w in cleaned.lower() for w in _PRICE_WORDS):
        return None
    return cleaned


def _tidy(kind: str, span: str) -> str:
    """Trim words the label already says, so facts read 'Context window: 1 million-token'."""
    if kind == "context":
        span = re.sub(r"^context window of\s+(?:up to\s+)?", "", span, flags=re.I)
        span = re.sub(r"[\s-]+context(?:[\s-]+window)?$", "", span, flags=re.I)
    elif kind == "benchmark":
        span = re.sub(r"^(?:scored|score of|reached|achieved)\s+", "", span, flags=re.I)
    elif kind == "params":
        span = re.sub(r"[\s-]+parameters?$", " parameters", span, flags=re.I)
    return span


def extract_facts(text: str) -> list[Fact]:
    """All facts found, in reading order within each kind, duplicates removed."""
    spans = _sentence_spans(text)
    found: list[Fact] = []
    seen: set[tuple[str, str]] = set()
    for kind, patterns in _PATTERNS.items():
        for pattern in patterns:
            for match in pattern.finditer(text):
                raw = span = match.group(0).strip()
                sent = _sentence_at(spans, match.start())
                if kind == "price":
                    if _FUNDING_CONTEXT.search(sent):
                        continue
                    cleaned = _clean_price(span)
                    if cleaned is None:
                        continue
                    span = cleaned
                elif kind == "funding" and not _FUNDING_CONTEXT.search(sent):
                    continue
                span = _tidy(kind, span)
                key = (kind, span.lower())
                if key in seen:
                    continue
                seen.add(key)
                found.append(Fact(kind, span, sent, raw))
    return found


def key_facts(facts: list[Fact]) -> list[str]:
    """Labelled one-line facts, capped per kind and overall, in a fixed kind order."""
    out: list[str] = []
    for kind in LABELS:
        out.extend(f.text for f in [f for f in facts if f.kind == kind][: KIND_LIMIT[kind]])
    return out[:MAX_FACTS]


def format_date(dt: datetime) -> str:
    return f"{dt:%B} {dt.day}, {dt.year}"


def build_table_rows(text: str, facts: list[Fact], published: datetime, item_type: str) -> list[dict[str, str]]:
    """Rows for the 'At a Glance' table. A row appears only when its fact was found."""
    rows: list[dict[str, str]] = []
    if item_type == "release":
        match = _DATE.search(text)
        rows.append({"label": "Released", "value": match.group(0) if match else format_date(published)})

    license_match = _LICENSE.search(text)
    if license_match:
        name = re.sub(r"^(?:The|A|An|Under)\s+", "", license_match.group(0).strip())
        rows.append({"label": "License", "value": name})

    platforms = []
    for name, pattern in _PLATFORMS.items():
        for start, end, sent in _sentence_spans(text):
            if pattern.search(sent) and _AVAILABILITY_WORDS.search(sent):
                platforms.append(name)
                break
    if platforms:
        rows.append({"label": "Available on", "value": ", ".join(platforms[:5])})

    price = next((f for f in facts if f.kind == "price"), None)
    if price:
        rows.append({"label": "Price", "value": price.span})
    return rows
