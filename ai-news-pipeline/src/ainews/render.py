"""Fill templates/news.md.j2 from a news record."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

import jinja2

from .config import ROOT, PostsSettings
from .text import first_sentences, truncate

TEMPLATE_DIR = ROOT / "templates"
TEMPLATE_NAME = "news.md.j2"
REQUIRED = ("title", "slug", "date", "sources", "summary_short")
TODO_TLDR = "_TODO: add a one-sentence takeaway._"
TODO_WHY = "_TODO: add 2-3 sentences on what this changes for developers._"
TODO_TAKE = "_TODO: add your own take or a caveat (optional but recommended)._"
TODO_INCIDENT_TLDR = "_TODO: add a one-sentence takeaway of what was reported, according to sources._"
TODO_INCIDENT_AFFECTED = "_TODO: list affected services, regions and who was impacted._"
TODO_INCIDENT_STATUS = "_TODO: current status, and the cause only if a source states it._"
TODO_INCIDENT_DO = "_TODO: add practical steps such as retries, fallbacks, status pages to watch._"


class RenderError(Exception):
    """The record is missing something the template cannot work without."""


def _yq(value: Any) -> str:
    text = "" if value is None else str(value)
    return text.replace("\\", "\\\\").replace('"', '\\"').replace("\n", " ").strip()


def _cell(value: Any) -> str:
    return ("" if value is None else str(value)).replace("|", "\\|").replace("\n", " ").strip()


def make_env(template_dir: Path | None = None) -> jinja2.Environment:
    env = jinja2.Environment(
        loader=jinja2.FileSystemLoader(str(template_dir or TEMPLATE_DIR)),
        trim_blocks=True,
        lstrip_blocks=True,
        keep_trailing_newline=True,
        autoescape=False,
    )
    env.filters["yq"] = _yq
    env.filters["cell"] = _cell
    return env


def build_context(record: dict[str, Any], posts: PostsSettings) -> dict[str, Any]:
    """Apply the fallback rules, so the template only has to print values."""
    missing = [k for k in REQUIRED if not record.get(k)]
    if missing:
        raise RenderError(f"record is missing required field(s): {', '.join(missing)}")

    summary = record["summary_short"].strip()
    ctx = dict(record)
    ctx["item_type"] = record.get("item_type") or "other"
    is_incident = ctx["item_type"] == "incident"
    ctx["description"] = truncate(record.get("description") or summary, posts.description_max_chars)
    ctx["excerpt"] = truncate(record.get("excerpt") or record["title"], posts.excerpt_max_chars)
    ctx["seoTitle"] = record.get("seoTitle") or ""
    ctx["answer"] = record.get("answer") or "TODO: write a 2-sentence answer from the facts below"
    ctx["tldr"] = record.get("tldr") or (TODO_INCIDENT_TLDR if is_incident else TODO_TLDR)
    if is_incident:
        ctx["what_happened"] = (
            record.get("what_happened")
            or f"_TODO: rewrite in your own words using cautious wording (reported, according to). Source text is in work/{record['slug']}.json._"
        )
        ctx["what_is_affected"] = record.get("what_is_affected") or TODO_INCIDENT_AFFECTED
        ctx["status_and_cause"] = record.get("status_and_cause") or TODO_INCIDENT_STATUS
        ctx["what_developers_should_do"] = record.get("what_developers_should_do") or TODO_INCIDENT_DO
    else:
        ctx["what_happened"] = (
            record.get("what_happened")
            or f"_TODO: rewrite in your own words. Source text is in work/{record['slug']}.json._"
        )
    ctx["why_it_matters"] = record.get("why_it_matters") or TODO_WHY
    ctx["our_take"] = record.get("our_take") or TODO_TAKE
    ctx["score"] = round(float(record.get("score") or 0), 1)
    ctx["tags"] = record.get("tags") or []
    ctx["key_facts"] = record.get("key_facts") or []
    ctx["table_rows"] = record.get("table_rows") or []
    ctx["related"] = record.get("related") or []
    base = posts.site_base_url.rstrip("/") + "/" + posts.news_path.strip("/")
    ctx["canonical_url"] = f"{base}/{record['slug']}"
    return ctx


def render_record(record: dict[str, Any], posts: PostsSettings, template_dir: Path | None = None) -> str:
    """Render one record to markdown with front matter."""
    template = make_env(template_dir).get_template(TEMPLATE_NAME)
    text = template.render(**build_context(record, posts))
    text = re.sub(r"\n{3,}", "\n\n", text).strip() + "\n"
    return text


def has_todo(markdown: str) -> bool:
    return "_TODO:" in markdown
