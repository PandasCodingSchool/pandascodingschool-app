"""Check generated posts before you publish them."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

import jsonschema
import yaml

from .config import ROOT, SeoSettings
from .seo import (
    extract_checkable_numbers,
    extract_entity_name,
    is_todo_answer,
    normalize_number_token,
    strip_plain,
)

SCHEMA_PATH = ROOT / "schemas" / "news-item.schema.json"
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
REQUIRED_FRONT_MATTER = (
    "title", "description", "excerpt", "date", "category", "type",
    "importance", "tags", "sources", "canonicalUrl",
)
ITEM_TYPES = {"release", "research", "funding", "policy", "tool", "incident", "other"}
TODO_RE = re.compile(r"_TODO:")
_FRONT = re.compile(r"\A---\n(.*?)\n---\n", re.DOTALL)
_NUMBER = re.compile(r"(?<![\w.])\d[\d,]*(?:\.\d+)?(?!\w)")


@dataclass
class Result:
    path: Path
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    @property
    def status(self) -> str:
        return "FAIL" if self.errors else ("WARN" if self.warnings else "PASS")


def _normalize_number(raw: str) -> str:
    cleaned = raw.replace(",", "")
    try:
        return f"{float(cleaned):g}"
    except ValueError:
        return cleaned


def numbers_in(text: str) -> set[str]:
    return {_normalize_number(m.group(0)) for m in _NUMBER.finditer(text)}


def find_unverified_numbers(generated: str, source_text: str, extra_allowed: str = "") -> list[str]:
    """Numbers in `generated` that appear in neither the source text nor `extra_allowed`.

    This guards against an LLM inventing figures. Numbers glued to letters (like 55B) are ignored.
    """
    allowed = numbers_in(source_text) | numbers_in(extra_allowed)
    seen: list[str] = []
    for match in _NUMBER.finditer(generated):
        raw = match.group(0).rstrip(",")
        if _normalize_number(raw) not in allowed and raw not in seen:
            seen.append(raw)
    return seen


def parse_front_matter(markdown: str) -> tuple[dict, str]:
    match = _FRONT.match(markdown)
    if not match:
        raise ValueError("no front matter block found (file must start with ---)")
    data = yaml.safe_load(match.group(1))
    if not isinstance(data, dict):
        raise ValueError("front matter is not a mapping")
    return data, markdown[match.end():]


def load_schema() -> dict:
    return json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))


def validate_record(record: dict) -> list[str]:
    """Schema errors for a news record, as readable strings."""
    validator = jsonschema.Draft202012Validator(load_schema())
    return [
        f"{'/'.join(str(p) for p in err.absolute_path) or 'record'}: {err.message}"
        for err in sorted(validator.iter_errors(record), key=lambda e: list(e.absolute_path))
    ]


def _copied_word_run(body: str, extracted_text: str, min_words: int = 12) -> int:
    """Return the longest run of >= min_words consecutive words from extracted_text in body, or 0."""
    src_words = re.findall(r"\w+", extracted_text.lower())
    post_words = re.findall(r"\w+", body.lower())
    if len(src_words) < min_words or len(post_words) < min_words:
        return 0
    src_ngrams: dict[tuple[str, ...], list[int]] = {}
    for i in range(len(src_words) - min_words + 1):
        src_ngrams.setdefault(tuple(src_words[i : i + min_words]), []).append(i)
    best = 0
    for j in range(len(post_words) - min_words + 1):
        gram = tuple(post_words[j : j + min_words])
        for i in src_ngrams.get(gram, ()):
            n = min_words
            while i + n < len(src_words) and j + n < len(post_words) and src_words[i + n] == post_words[j + n]:
                n += 1
            if n > best:
                best = n
    return best


def _first_body_paragraph(body: str) -> str:
    for block in re.split(r"\n\s*\n", body.strip()):
        cleaned = block.strip()
        if not cleaned:
            continue
        if cleaned.startswith("#"):
            continue
        cleaned = re.sub(r"^>\s*\*\*TL;DR:\*\*\s*", "", cleaned).strip()
        if cleaned:
            return strip_plain(cleaned)
    return ""


def _check_seo_fields(
    front: dict,
    body: str,
    result: Result,
    *,
    seo: SeoSettings,
    publish_ready: bool,
) -> None:
    answer_raw = front.get("answer")
    answer_str = str(answer_raw).strip() if answer_raw is not None else ""
    if not answer_str:
        result.errors.append("front matter: missing 'answer'")
    elif is_todo_answer(answer_str):
        msg = "answer is still a TODO placeholder"
        if publish_ready:
            result.errors.append(msg)
        else:
            result.warnings.append(msg)
    elif not (seo.answer_min_chars <= len(answer_str) <= seo.answer_max_chars):
        result.errors.append(
            f"answer length {len(answer_str)} outside {seo.answer_min_chars}..{seo.answer_max_chars}"
        )

    desc_str = str(front.get("description") or "").strip()
    if desc_str and not (seo.description_min_chars <= len(desc_str) <= seo.description_max_chars):
        result.errors.append(
            f"description length {len(desc_str)} outside {seo.description_min_chars}..{seo.description_max_chars}"
        )

    seo_title = str(front.get("seoTitle") or "").strip()
    entity = extract_entity_name(str(front.get("title") or ""))
    if seo_title:
        if len(seo_title) > seo.title_max:
            result.errors.append(f"seoTitle too long ({len(seo_title)} > {seo.title_max}): {seo_title!r}")
        if seo_title.endswith("..."):
            result.errors.append(f"seoTitle must not end with '...': {seo_title!r}")
        if entity and entity.lower() not in seo_title.lower():
            result.errors.append(f"seoTitle must contain entity name {entity!r}: {seo_title!r}")

    # Every number (prices, %, years, 95B/422B, etc.) in answer/description/seoTitle
    # must appear in the post's title, facts, or body.
    reference_text = f"{front.get('title', '')}\n{body}"
    allowed_tokens = {normalize_number_token(n) for n in extract_checkable_numbers(reference_text)}
    for field_name, value in (("answer", answer_str), ("description", desc_str), ("seoTitle", seo_title)):
        if not value or is_todo_answer(value):
            continue
        for tok in extract_checkable_numbers(value):
            if normalize_number_token(tok) not in allowed_tokens:
                result.errors.append(f"unverified number '{tok}' in {field_name} (not found in facts or body)")

    if answer_str and not is_todo_answer(answer_str):
        first_para = _first_body_paragraph(body)
        if first_para and first_para.lower() == strip_plain(answer_str).lower():
            result.warnings.append("first body paragraph repeats 'answer' verbatim")


def validate_post(
    path: Path,
    work_dir: Path | None = None,
    *,
    publish_ready: bool = False,
    seo_settings: SeoSettings | None = None,
) -> Result:
    """Validate one markdown post, plus its work record when one exists."""
    seo = seo_settings or SeoSettings()
    result = Result(path)
    try:
        front, body = parse_front_matter(path.read_text(encoding="utf-8"))
    except (ValueError, yaml.YAMLError) as exc:
        result.errors.append(f"front matter: {exc}")
        return result

    for key in REQUIRED_FRONT_MATTER:
        if front.get(key) in (None, "", []):
            result.errors.append(f"front matter: missing '{key}'")
    if front.get("type") not in ITEM_TYPES:
        result.errors.append(f"front matter: type '{front.get('type')}' is not one of {sorted(ITEM_TYPES)}")
    slug = path.parent.name if path.name == "post.md" else path.stem
    if not SLUG_RE.match(slug):
        result.errors.append(f"file name '{slug}' is not a lowercase-kebab slug")
    if str(front.get("canonicalUrl", "")).rstrip("/").rsplit("/", 1)[-1] != slug:
        result.errors.append("canonicalUrl does not end with the file's slug")
    if len(str(front.get("description", ""))) > 155:
        result.errors.append("description is longer than 155 characters")
    if len(str(front.get("excerpt", ""))) > 120:
        result.errors.append("excerpt is longer than 120 characters")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(front.get("date", ""))):
        result.errors.append("date must be YYYY-MM-DD")

    desc = str(front.get("description", "")).strip()
    exc_text = str(front.get("excerpt", "")).strip()
    if desc and desc == exc_text:
        result.warnings.append("description and excerpt are identical")
    tldr_match = re.search(r"^>\s*\*\*TL;DR:\*\*\s*(.+)$", body, re.MULTILINE)
    if tldr_match and desc and desc == tldr_match.group(1).strip():
        result.warnings.append("description and TL;DR are identical")

    if TODO_RE.search(path.read_text(encoding="utf-8")):
        result.warnings.append("still has TODO markers to fill in")

    _check_seo_fields(front, body, result, seo=seo, publish_ready=publish_ready)

    if path.name == "post.md" and (path.parent / "work.json").is_file():
        work_file = path.parent / "work.json"
    else:
        work_file = (work_dir or path.parent.parent / "work") / f"{path.stem}.json"
    if work_file.is_file():
        data = json.loads(work_file.read_text(encoding="utf-8"))
        record = data.get("record", data)
        result.errors.extend(f"record {e}" for e in validate_record(record))
        extracted_text = data.get("extracted_text") or ""
        if extracted_text:
            copied_len = _copied_word_run(body, extracted_text)
            if copied_len >= 12:
                result.warnings.append(f"post contains text copied from the source ({copied_len} words): rewrite it")
        flags = record.get("flags") or {}
        if flags.get("needs_review"):
            nums = ", ".join(flags.get("unverified_numbers") or []) or "see work file"
            result.warnings.append(f"needs review: numbers not found in the source ({nums})")
        if flags.get("extraction_failed"):
            result.warnings.append("page text could not be extracted; check the facts by hand")
        if flags.get("rewrite_needed"):
            result.warnings.append("'What Happened' is source text; rewrite it in your own words")
    return result


def validate_dir(directory: Path) -> list[Result]:
    """Validate every post in a day folder, coupled topic folder, or legacy posts/ folder."""
    if (directory / "post.md").is_file():
        md_paths = [directory / "post.md"]
    else:
        coupled = sorted(directory.glob("*/post.md"))
        if coupled:
            md_paths = coupled
        else:
            posts = directory / "posts" if (directory / "posts").is_dir() else directory
            md_paths = sorted(posts.glob("*.md"))
    results = [validate_post(p) for p in md_paths]
    seen: dict[str, Path] = {}
    for res in results:
        try:
            front, _ = parse_front_matter(res.path.read_text(encoding="utf-8"))
        except (ValueError, yaml.YAMLError):
            continue
        url = str(front.get("canonicalUrl", ""))
        if url in seen:
            res.errors.append(f"duplicate canonicalUrl (also used by {seen[url].name})")
        seen[url] = res.path
    return results
