"""The daily digest: every ranked story with its score breakdown and review flags."""

from __future__ import annotations

from datetime import date, datetime
from typing import TYPE_CHECKING

from .config import Settings
from .models import Story
from .render import has_todo

if TYPE_CHECKING:
    from .pipeline import Post, RunResult


def _short(name: str) -> str:
    return {"source": "S", "recency": "R", "coverage": "C", "community": "M", "keywords": "K"}[name]


def _breakdown(story: Story) -> str:
    return " ".join(f"{_short(k)}{v:.2f}" for k, v in story.breakdown.items())


def _flags(post: "Post") -> str:
    flags = []
    if post.flags.get("needs_review"):
        flags.append("needs_review")
    if post.flags.get("extraction_failed"):
        flags.append("extraction_failed")
    if post.flags.get("rewrite_needed"):
        flags.append("rewrite_needed")
    if has_todo(post.markdown):
        flags.append("has_todo")
    return ", ".join(flags) or "none"


def _link(story: Story) -> str:
    title = story.title.replace("[", "(").replace("]", ")").replace("|", "/")
    return f"[{title}]({story.primary.url})"


def build_digest(result: "RunResult", run_date: date, now: datetime, settings: Settings) -> str:
    kept = [s for s in result.ranked if s.kept]
    posts = {p.story.slug: p for p in result.posts}
    lines = [
        f"# AI News Digest, {run_date.isoformat()}",
        "",
        f"Generated {now:%Y-%m-%d %H:%M} UTC. {len(result.ranked)} stories ranked, {len(kept)} kept "
        f"(minimum score {settings.run.min_score:g}, daily cap {settings.run.max_posts_per_day}).",
        "",
        "Score parts (0 to 1): S source, R recency, C coverage, M community, K keywords.",
        "",
        "## Kept stories",
        "",
    ]
    if not kept:
        lines += ["Nothing reached the minimum score today.", ""]
    for rank, story in enumerate(kept, 1):
        post = next((p for p in result.posts if p.story is story), None)
        lines += [
            f"### {rank}. {_link(story)}",
            "",
            f"- Score: **{story.score:g}** ({_breakdown(story)})",
            f"- Sources: {', '.join(sorted({i.display_source for i in story.items}))}",
        ]
        if post:
            lines += [
                f"- Post: `posts/{post.record['slug']}.md`",
                f"- Type: {post.record['item_type']} · Tags: {', '.join(post.record['tags'])}",
                f"- Flags: {_flags(post)}",
                f"- Summary: {post.record['summary_short']}",
            ]
        lines.append("")

    dropped = [s for s in result.ranked if not s.kept]
    lines += ["## Not kept", "", "| Score | Story | Parts |", "|---|---|---|"]
    lines += [f"| {s.score:g} | {_link(s)} | {_breakdown(s)} |" for s in dropped] or ["| | none | |"]
    lines.append("")

    if result.errors:
        lines += ["## Errors", ""] + [f"- {e}" for e in result.errors] + [""]
    return "\n".join(lines)
