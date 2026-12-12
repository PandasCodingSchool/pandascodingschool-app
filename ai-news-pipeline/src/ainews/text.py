"""Small text helpers shared across modules."""

from __future__ import annotations

import html
import re
import unicodedata

_TAG = re.compile(r"<[^>]+>")
_WS = re.compile(r"\s+")
_SENTENCE_SPLIT = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9$\"'(])")

# Words that carry no story identity; ignored when comparing titles.
STOPWORDS = frozenset(
    """a an the of to for in on and or its it is are was be as at by from with new first
    says say said now ai launches launch launched releases release released introduces
    introduced announces announced unveils unveiled debuts how why what this that""".split()
)


def strip_html(value: str | None) -> str:
    """Remove tags and entities and collapse whitespace."""
    return _WS.sub(" ", html.unescape(_TAG.sub(" ", value or ""))).strip()


def fold(value: str) -> str:
    """Lowercase and strip accents so comparisons are stable."""
    return unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()


_SLUG_FILLER = frozenset(
    "a an the of to for in on and or with after its as at by from is are".split()
)


def slugify(title: str, max_words: int = 8) -> str:
    """Lowercase kebab-case slug from the first few words of a title."""
    words = re.findall(r"[a-z0-9]+", fold(title))[:max_words]
    while len(words) > 1 and words[-1] in _SLUG_FILLER:
        words.pop()
    return "-".join(words)


def title_tokens(title: str) -> set[str]:
    """Content words of a title, without filler and news verbs."""
    return {w for w in re.findall(r"[a-z0-9]+", fold(title)) if w not in STOPWORDS}


def truncate(text: str, limit: int) -> str:
    """Cut text to at most `limit` characters on a word boundary, adding an ellipsis."""
    text = text.strip()
    if len(text) <= limit:
        return text
    cut = text[: limit - 1]
    space = cut.rfind(" ")
    if space > limit * 0.6:
        cut = cut[:space]
    return cut.rstrip(" ,;:-.") + "…"


def sentences(text: str) -> list[str]:
    """Split text into sentences (good enough for English news prose)."""
    return [s.strip() for s in _SENTENCE_SPLIT.split(text.strip()) if s.strip()]


def first_sentences(text: str, max_chars: int) -> str:
    """Join leading sentences while they fit within `max_chars`."""
    out: list[str] = []
    total = 0
    for sent in sentences(text):
        extra = len(sent) + (1 if out else 0)
        if total + extra > max_chars:
            break
        out.append(sent)
        total += extra
    if out:
        return " ".join(out)
    return truncate(text, max_chars)
