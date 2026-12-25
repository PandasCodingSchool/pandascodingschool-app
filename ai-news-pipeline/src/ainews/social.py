"""Build and render 3-slide Instagram carousels and captions from news records."""

from __future__ import annotations

import base64
import json
import logging
import re
from datetime import date
from pathlib import Path
from typing import Any

import jinja2

from .config import ROOT, Settings
from .text import truncate

log = logging.getLogger("ainews.social")

SOCIAL_TEMPLATE_DIR = ROOT / "templates" / "social"
CAROUSEL_TEMPLATE = "carousel.html.j2"

KICKERS = {
    "release": "New release",
    "funding": "Funding",
    "research": "Research",
    "policy": "Policy",
    "incident": "Outage",
}

_MIME_BY_SUFFIX = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
}
_HASHTAG_CLEAN_RE = re.compile(r"[^A-Za-z0-9_]")
_HASHTAG_FIND_RE = re.compile(r"(?<!\w)#[A-Za-z0-9_]+")

_UNIT_ABBR = {
    "thousand": "K",
    "million": "M",
    "billion": "B",
    "trillion": "T",
}
_UNIT_MULT = {
    "thousand": 1_000.0,
    "million": 1_000_000.0,
    "billion": 1_000_000_000.0,
    "trillion": 1_000_000_000_000.0,
}
_SINGULAR_UNITS = {
    "token": "tokens",
    "parameter": "parameters",
    "word": "words",
}
_LEADING_NUM_RE = re.compile(
    r"^(?P<more>more\s+than\s+|over\s+)?"
    r"(?P<prefix>[$€£~])?"
    r"(?P<num>\d+(?:,\d{3})*(?:\.\d+)?)"
    r"(?P<sym>[%×xX+])?"
    r"(?:[\s-]+(?P<unit>thousand|million|billion|trillion)\b)?"
    r"[\s-]*(?P<rest>.*)$",
    re.IGNORECASE,
)


def _has_todo(text: str | None) -> bool:
    if not text:
        return False
    return "TODO" in text.upper()


def _truncate_words(text: str, limit: int) -> str:
    """Truncate `text` at a word boundary within `limit` chars."""
    cleaned = " ".join(text.split())
    if len(cleaned) <= limit:
        return cleaned
    if limit <= 1:
        return cleaned[:limit]
    cut = cleaned[: limit - 1]
    space = cut.rfind(" ")
    if space >= max(1, limit // 3):
        cut = cut[:space]
    cut = cut.rstrip(" ,;:-")
    return f"{cut}…"


def _headline_size(text: str) -> str:
    length = len(text)
    if length <= 40:
        return "xl"
    if length <= 70:
        return "l"
    if length <= 100:
        return "m"
    return "s"


def format_display_date(raw_date: str | None) -> str:
    """Format an ISO YYYY-MM-DD date as 'Dec 6, 2026', falling back to trimmed input."""
    cleaned = " ".join(str(raw_date or "").split())
    if not cleaned:
        return ""
    try:
        dt = date.fromisoformat(cleaned[:10])
    except ValueError:
        return cleaned
    return f"{dt:%b} {dt.day}, {dt.year}"


def split_fact_value(value: str) -> dict[str, Any]:
    """Split a fact value into a prominent `big` number/token and remaining `small` words."""
    cleaned = " ".join(str(value or "").split())
    if not cleaned or _has_todo(cleaned):
        return {"big": truncate(cleaned, 28), "small": "", "has_number": False}

    match = _LEADING_NUM_RE.match(cleaned)
    if not match:
        return {"big": _truncate_words(cleaned, 28), "small": "", "has_number": False}

    prefix = match.group("prefix") or ""
    num = match.group("num")
    sym = match.group("sym") or ""
    if sym in ("x", "X"):
        sym = "×"
    unit_word = (match.group("unit") or "").lower()
    unit = _UNIT_ABBR.get(unit_word, "")
    plus = "+" if (match.group("more") and not sym.endswith("+")) else ""

    big = f"{prefix}{num}{unit}{sym}{plus}"
    rest = (match.group("rest") or "").lstrip("-–— ").strip(" -–—")

    magnitude = float(num.replace(",", "")) * _UNIT_MULT.get(unit_word, 1.0)
    if magnitude > 1.0 and rest.lower() in _SINGULAR_UNITS:
        rest = _SINGULAR_UNITS[rest.lower()]

    small = _truncate_words(rest, 56) if rest else ""
    return {"big": big, "small": small, "has_number": True}


def _hero_rank(label: str, raw_value: str, big: str) -> int | None:
    """Priority order: 0 price, 1 parameters/size, 2 benchmark %, 3 context window, 4 funding."""
    lbl = label.lower()
    val = raw_value.lower()
    is_funding = (
        "funding" in lbl
        or "series " in val
        or "valuation" in val
        or "raised" in val
        or "raises" in val
    )
    if not is_funding and (
        lbl in ("price", "pricing", "cost")
        or big.startswith(("$", "€", "£"))
        or "per million" in val
    ):
        return 0
    if lbl in ("size", "parameters", "params") or "parameter" in val or "param" in val:
        return 1
    if "%" in big or "benchmark" in lbl or lbl == "stat" or "%" in val:
        return 2
    if "context" in lbl or "context window" in val or ("token" in val and "$" not in big):
        return 3
    if is_funding:
        return 4
    return 5


def select_hero_fact(raw_pairs: list[tuple[str, str]]) -> dict[str, str] | None:
    """Pick the single best numeric fact for Slide 1's hero callout."""
    best: tuple[int, int, dict[str, str]] | None = None
    for idx, (label, value) in enumerate(raw_pairs):
        if not value or _has_todo(value):
            continue
        split = split_fact_value(value)
        if not split["has_number"]:
            continue
        rank = _hero_rank(label, value, split["big"])
        if rank is None:
            continue
        hero_label = split["small"] or label
        hero = {
            "value": split["big"],
            "label": _truncate_words(hero_label, 48),
        }
        candidate = (rank, idx, hero)
        if best is None or candidate[:2] < best[:2]:
            best = candidate
    return best[2] if best else None


def _raw_fact_pairs(record: dict[str, Any]) -> list[tuple[str, str]]:
    pairs: list[tuple[str, str]] = []
    key_facts = record.get("key_facts") or []
    if key_facts:
        for item in key_facts:
            text = " ".join(str(item).split())
            if not text:
                continue
            if ": " in text:
                label, value = text.split(": ", 1)
            else:
                label, value = "Detail", text
            pairs.append((label.strip() or "Detail", value.strip()))
    else:
        for row in record.get("table_rows") or []:
            if not isinstance(row, dict):
                continue
            value = " ".join(str(row.get("value") or "").split())
            if not value:
                continue
            label = " ".join(str(row.get("label") or "Detail").split()) or "Detail"
            pairs.append((label, value))
    return pairs


def _extract_fact_rows(
    raw_pairs: list[tuple[str, str]], max_facts: int
) -> tuple[list[dict[str, Any]], bool]:
    """Merge repeated labels into separate big/small items per card, capped at `max_facts`."""
    order: list[str] = []
    labels: dict[str, str] = {}
    values: dict[str, list[str]] = {}
    for label, value in raw_pairs:
        if not value:
            continue
        key = label.lower()
        if key not in values:
            order.append(key)
            labels[key] = label
            values[key] = [value]
        elif value not in values[key]:
            values[key].append(value)

    rows: list[dict[str, Any]] = []
    for key in order[:max_facts]:
        raw_vals = values[key]
        items = []
        for v in raw_vals[:2]:
            sp = split_fact_value(v)
            items.append({"big": sp["big"], "small": sp["small"]})
        rows.append(
            {
                "label": truncate(labels[key], 24),
                "big": items[0]["big"],
                "small": items[0]["small"],
                "items": items,
                "value": truncate(" / ".join(raw_vals), 72),
            }
        )

    if not rows:
        todo = "TODO: add one key fact"
        return [
            {
                "label": "Detail",
                "big": todo,
                "small": "",
                "items": [{"big": todo, "small": ""}],
                "value": todo,
            }
        ], True
    return rows, False


def _audience_takeaway(tags: list[str], audience_lines: dict[str, str]) -> str:
    """Build up to 2 short audience lines from tags already on the record."""
    if not tags or not audience_lines:
        return ""
    lookup = {str(k).strip().lower(): str(v).strip() for k, v in audience_lines.items() if str(v).strip()}
    chosen: list[str] = []
    for tag in tags:
        line = lookup.get(str(tag).strip().lower())
        if line and line not in chosen:
            chosen.append(line)
        if len(chosen) >= 2:
            break
    return " ".join(chosen)


def _choose_takeaway(
    record: dict[str, Any], settings: Settings, cover_hook: str
) -> tuple[str, bool]:
    """Order: why_it_matters -> audience lines from record tags -> TODO; never repeats hook/summary."""
    hook_norm = " ".join(cover_hook.split()).lower()
    summary_norm = " ".join(str(record.get("summary_short") or "").split()).lower()
    why = " ".join(str(record.get("why_it_matters") or "").split())

    if (
        why
        and not _has_todo(why)
        and why.lower() != hook_norm
        and why.lower() != summary_norm
    ):
        return why, False

    tag_lines = _audience_takeaway(list(record.get("tags") or []), settings.social.audience_lines)
    if (
        tag_lines
        and not _has_todo(tag_lines)
        and tag_lines.lower() != hook_norm
        and tag_lines.lower() != summary_norm
    ):
        return tag_lines, True

    return "TODO: one sentence on why this matters to learners", True


def _build_contrast(
    item_type: str,
    title: str,
    hook: str,
    fact_rows: list[dict[str, Any]],
) -> dict[str, Any]:
    """Build Slide 4 (Old vs. New) without copying source prose."""
    if item_type == "incident":
        return {
            "title": "Before vs. During Incident",
            "old": {
                "kicker": "NORMAL BASELINE",
                "heading": "Single-Provider Assumption",
                "bullets": [
                    "Direct calls: No fallback provider or circuit breaker",
                    "Silent timeouts: Requests hang without fast retries",
                    "Blind alerts: Status pages checked manually",
                ],
            },
            "new": {
                "kicker": "RESILIENT SETUP",
                "heading": "Graceful Degradation",
                "bullets": [
                    "Fallback routing: Switch models or regions automatically",
                    "Bounded retries: Exponential backoff with strict timeouts",
                    "Status hooks: Automated alerts on 5xx spikes",
                ],
            },
        }
    fact_bullets = [
        f"{r['label']}: {r['big']} {r['small']}".strip()
        for r in fact_rows[:3]
        if not _has_todo(str(r.get("big") or ""))
    ]
    while len(fact_bullets) < 3:
        fact_bullets.append("Builder focus: Check the full breakdown for limits and setup")
    return {
        "title": f"Previous Approach vs. {truncate(title, 36)}",
        "old": {
            "kicker": "LEGACY WORKFLOW",
            "heading": "Manual & Fragmented",
            "bullets": [
                "Glue code: Custom wrappers maintained per provider",
                "Slow iteration: Polling loops and manual checks",
                "Unclear limits: Quotas discovered only in production",
            ],
        },
        "new": {
            "kicker": "WHAT CHANGED",
            "heading": truncate(hook, 42) if not _has_todo(hook) else "Streamlined Builder Flow",
            "bullets": fact_bullets[:3],
        },
    }


def _build_playbook(
    tags: list[str],
    audience_lines: dict[str, str],
    fact_rows: list[dict[str, Any]],
) -> dict[str, Any]:
    """Build Slide 5 (4 numbered Builder Playbook cards)."""
    cards: list[dict[str, str]] = []
    lookup = {str(k).strip().lower(): str(v).strip() for k, v in audience_lines.items() if str(v).strip()}
    for tag in tags:
        line = lookup.get(str(tag).strip().lower())
        if line:
            cards.append(
                {
                    "kicker": f"0{len(cards) + 1} // {tag.upper()[:14]}",
                    "title": tag.replace("-", " ").title(),
                    "desc": _truncate_words(line, 64),
                }
            )
        if len(cards) >= 2:
            break

    for r in fact_rows:
        if len(cards) >= 4:
            break
        big = str(r.get("big") or "")
        if _has_todo(big):
            continue
        lbl = str(r.get("label") or "DETAIL")
        small = str(r.get("small") or "")
        cards.append(
            {
                "kicker": f"0{len(cards) + 1} // {lbl.upper()[:14]}",
                "title": truncate(big, 26),
                "desc": _truncate_words(small or f"Verify {lbl.lower()} against your workload.", 64),
            }
        )

    defaults = [
        ("VERIFY", "Test Against Real Workloads", "Benchmark on your own prompts before switching."),
        ("LIMITS", "Set Hard Quotas & Caps", "Track token usage, rate limits, and tier restrictions."),
        ("SAFETY", "Keep Human Review Gates", "Approve destructive actions before automating."),
        ("SOURCES", "Read Primary Docs First", "Check official release notes for region and API updates."),
    ]
    for k, t, d in defaults:
        if len(cards) >= 4:
            break
        cards.append({"kicker": f"0{len(cards) + 1} // {k}", "title": t, "desc": d})
    return {"title": "Builder Playbook: 4 Key Checks", "cards": cards[:4]}


def build_slides(record: dict[str, Any], settings: Settings) -> dict[str, Any]:
    """Return editable plain-dict slide data for the 6-slide editorial carousel."""
    item_type = str(record.get("item_type") or "other")
    kicker = KICKERS.get(item_type, "AI news")
    raw_title = " ".join(str(record.get("title") or "").split())
    headline = truncate(raw_title, 110)

    needs_edit: list[str] = []

    summary = " ".join(str(record.get("summary_short") or "").split())
    if summary and not _has_todo(summary):
        hook = _truncate_words(summary, 90)
    else:
        hook = "TODO: one line on why a developer should care"
        needs_edit.append("hook")

    raw_pairs = _raw_fact_pairs(record)
    hero = select_hero_fact(raw_pairs)
    fact_rows, missing_facts = _extract_fact_rows(raw_pairs, settings.social.max_facts)
    if missing_facts:
        needs_edit.append("facts")

    take_text, takeaway_needs_edit = _choose_takeaway(record, settings, hook)
    if takeaway_needs_edit:
        needs_edit.append("takeaway")

    sources = record.get("sources") or []
    first_source = ""
    if sources:
        s0 = sources[0]
        first_source = str(s0.get("name") or "") if isinstance(s0, dict) else str(getattr(s0, "name", ""))

    shock_value = hero["value"] if hero else (fact_rows[0]["big"] if fact_rows else kicker.upper())
    shock_label = (hero["label"] if hero else fact_rows[0]["label"]).upper()

    return {
        "layout_version": settings.social.layout_version,
        "slug": str(record.get("slug") or ""),
        "cover": {
            "kicker": kicker,
            "headline": headline,
            "size": _headline_size(headline),
            "hook": hook,
            "hero": hero,
            "date": format_display_date(record.get("date")),
        },
        "shock": {
            "title": "The Headline Number" if hero else "What Changed",
            "label": shock_label,
            "value": shock_value,
            "subtitle": hook,
        },
        "facts": {
            "subject": _truncate_words(raw_title, 60),
            "rows": fact_rows,
        },
        "contrast": _build_contrast(item_type, raw_title, hook, fact_rows),
        "playbook": _build_playbook(
            list(record.get("tags") or []),
            settings.social.audience_lines,
            fact_rows,
        ),
        "takeaway": {
            "text": take_text,
            "save_line": "Save this for later",
            "follow_line": f"Follow {settings.social.handle} for daily AI news",
            "cta": settings.social.cta,
            "source": first_source,
        },
        "needs_edit": needs_edit,
    }


def _row_caption_text(row: dict[str, Any]) -> str:
    if row.get("value"):
        return str(row["value"])
    items = row.get("items") or []
    if items:
        return " / ".join(f"{i.get('big', '')} {i.get('small', '')}".strip() for i in items)
    return f"{row.get('big', '')} {row.get('small', '')}".strip()


def _build_hashtags(tags: list[str], base_hashtags: list[str], max_hashtags: int) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    candidates = [t.replace("-", "") for t in tags] + [b.lstrip("#").replace("-", "") for b in base_hashtags]
    for raw in candidates:
        cleaned = _HASHTAG_CLEAN_RE.sub("", raw)
        if not cleaned:
            continue
        key = cleaned.lower()
        if key in seen:
            continue
        seen.add(key)
        result.append(cleaned)
        if len(result) >= max_hashtags:
            break
    return result


def build_caption(
    record: dict[str, Any],
    settings: Settings,
    slides: dict[str, Any] | None = None,
) -> str:
    """Build an Instagram caption from title, short summary, extracted facts, CTA, URL and tags."""
    slide_data = slides or build_slides(record, settings)
    title = " ".join(str(record.get("title") or "").split())
    answer = " ".join(str(record.get("answer") or "").split())
    blocks: list[str] = [title]

    if answer and not answer.startswith("TODO:") and not _has_todo(answer):
        blocks.append(answer)
    else:
        summary = " ".join(str(record.get("summary_short") or "").split())
        if summary and not _has_todo(summary):
            blocks.append(summary)

    fact_bullets: list[str] = []
    for row in slide_data.get("facts", {}).get("rows") or []:
        val = _row_caption_text(row)
        if val and not _has_todo(val):
            fact_bullets.append(f"• {row.get('label', 'Detail')}: {val}")
        if len(fact_bullets) >= 3:
            break
    if fact_bullets:
        blocks.append("\n".join(fact_bullets))

    blocks.append("TODO: add your own one-line take.")

    slug = str(record.get("slug") or slide_data.get("slug") or "")
    base_url = settings.posts.site_base_url.rstrip("/")
    news_path = settings.posts.news_path.strip("/")
    article_url = f"{base_url}/{news_path}/{slug}" if news_path else f"{base_url}/{slug}"
    blocks.append(f"{settings.social.cta}\n{article_url}")

    hashtags = _build_hashtags(
        list(record.get("tags") or []),
        list(settings.social.base_hashtags),
        settings.social.max_hashtags,
    )
    if hashtags:
        blocks.append(" ".join(f"#{tag}" for tag in hashtags))

    return "\n\n".join(blocks) + "\n"


def check_caption(text: str) -> list[str]:
    """Return validation warnings for an Instagram caption."""
    problems: list[str] = []
    if len(text) > 2200:
        problems.append(f"caption exceeds 2200 characters ({len(text)})")
    hashtags = _HASHTAG_FIND_RE.findall(text)
    if len(hashtags) > 30:
        problems.append(f"caption exceeds 30 hashtags ({len(hashtags)})")
    if _has_todo(text):
        problems.append("caption still contains TODO")
    return problems


def load_logo_data_uri(logo_path: str, root: Path = ROOT) -> str:
    """Return a base64 data URI for `logo_path`, or empty string if unset or unreadable."""
    cleaned = (logo_path or "").strip()
    if not cleaned:
        return ""
    candidate = Path(cleaned)
    full_path = candidate if candidate.is_absolute() else (root / candidate)
    if not full_path.is_file():
        log.warning("social logo file not found, falling back to brand_name: %s", full_path)
        return ""
    try:
        raw = full_path.read_bytes()
    except OSError as exc:
        log.warning("could not read social logo %s: %s", full_path, exc)
        return ""
    mime = _MIME_BY_SUFFIX.get(full_path.suffix.lower(), "image/png")
    encoded = base64.b64encode(raw).decode("ascii")
    return f"data:{mime};base64,{encoded}"


def make_social_env(template_dir: Path | None = None) -> jinja2.Environment:
    return jinja2.Environment(
        loader=jinja2.FileSystemLoader(str(template_dir or SOCIAL_TEMPLATE_DIR)),
        autoescape=jinja2.select_autoescape(["html", "j2"], default_for_string=True, default=True),
        undefined=jinja2.StrictUndefined,
        trim_blocks=True,
        lstrip_blocks=True,
        keep_trailing_newline=True,
    )


def render_carousel_html(
    slides: dict[str, Any],
    settings: Settings,
    *,
    root: Path = ROOT,
    template_dir: Path | None = None,
) -> str:
    """Render `templates/social/carousel.html.j2` with escaped values and CSS theme variables."""
    env = make_social_env(template_dir)
    template = env.get_template(CAROUSEL_TEMPLATE)
    logo_data_uri = load_logo_data_uri(settings.social.logo_path, root=root)
    watermark_source = settings.social.watermark_path.strip() or settings.social.logo_path
    watermark_data_uri = (
        logo_data_uri
        if watermark_source == settings.social.logo_path
        else load_logo_data_uri(watermark_source, root=root)
    )
    return template.render(
        slides=slides,
        theme=settings.social,
        logo_data_uri=logo_data_uri,
        watermark_data_uri=watermark_data_uri,
        watermark_is_head_only=bool(settings.social.watermark_path.strip()),
    )


def screenshot_slides(html_path: Path, out_dir: Path, width: int, height: int) -> list[Path]:
    """Render every `.slide` (`#slide-1..N`) to PNG files using Playwright (optional)."""
    from playwright.sync_api import sync_playwright

    written: list[Path] = []
    html = html_path.read_text(encoding="utf-8")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        try:
            page = browser.new_page(
                viewport={"width": width + 160, "height": height + 160},
                device_scale_factor=1,
            )
            page.set_content(html, wait_until="domcontentloaded", timeout=60000)
            count = page.locator(".slide").count()
            for idx in range(1, count + 1):
                target = out_dir / f"slide-{idx}.png"
                page.locator(f"#slide-{idx}").screenshot(path=str(target))
                written.append(target)
        finally:
            browser.close()
    return written


def render_from_slides_dir(
    social_dir: Path,
    settings: Settings,
    *,
    images: bool = True,
    root: Path = ROOT,
) -> list[Path]:
    """Re-render `carousel.html` (and optional PNGs) from `social_dir/slides.json`."""
    slides_path = social_dir / "slides.json"
    slides = json.loads(slides_path.read_text(encoding="utf-8"))
    html = render_carousel_html(slides, settings, root=root)
    html_path = social_dir / "carousel.html"
    html_path.write_text(html, encoding="utf-8")

    pngs: list[Path] = []
    if images:
        try:
            pngs = screenshot_slides(html_path, social_dir, settings.social.width, settings.social.height)
        except Exception as exc:  # noqa: BLE001 — optional dependency / browser runtime
            log.warning("could not render carousel PNGs for %s: %s", social_dir, exc)
    return pngs


def write_social_bundle(
    record: dict[str, Any],
    settings: Settings,
    social_dir: Path,
    *,
    images: bool = False,
    root: Path = ROOT,
) -> list[Path]:
    """Write `slides.json`, `caption.txt`, `carousel.html`, and optional `slide-1..3.png`."""
    social_dir.mkdir(parents=True, exist_ok=True)
    slides = build_slides(record, settings)
    caption = build_caption(record, settings, slides=slides)

    (social_dir / "slides.json").write_text(
        json.dumps(slides, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    (social_dir / "caption.txt").write_text(caption, encoding="utf-8")
    return render_from_slides_dir(social_dir, settings, images=images, root=root)
