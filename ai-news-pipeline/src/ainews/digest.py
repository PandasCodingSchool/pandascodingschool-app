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


def _top_parts(story: Story) -> str:
    if not story.breakdown:
        return "none"
    ranked_parts = sorted(story.breakdown.items(), key=lambda kv: (-kv[1], kv[0]))
    top = [f"{_short(k)}={v:.2f}" for k, v in ranked_parts if v > 0][:2]
    return ", ".join(top) or "none"


def best_news_score(ranked: list[Story]) -> float:
    news = [s for s in ranked if s.lane == "news"]
    return max((s.score for s in news), default=0.0)


def weak_day_warning(ranked: list[Story], threshold: float) -> str | None:
    if not ranked:
        return None
    best = best_news_score(ranked)
    if best < threshold:
        return f"Weak day: the best story scored {best:g}. Check the runner-ups and consider adding a story manually."
    return None


def _flags(post: "Post") -> str:
    flags = []
    if post.flags.get("launch"):
        reasons = ", ".join(post.flags.get("launch_reasons") or [])
        flags.append(f"launch ({reasons})" if reasons else "launch")
    if post.flags.get("breaking"):
        flags.append("breaking")
    if post.flags.get("incident"):
        flags.append("incident")
    if post.flags.get("manual"):
        flags.append("manual")
    if post.flags.get("needs_edit"):
        flags.append("needs_edit")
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


def format_manual_entry(post: "Post") -> str:
    story = post.story
    lines = [
        f"### {_link(story)}",
        "",
        f"- Score: **{story.score:g}** ({_breakdown(story)})",
        f"- Sources: {', '.join(sorted({i.display_source for i in story.items}))}",
        f"- Post: `{post.record['slug']}/post.md` · Carousel: `{post.record['slug']}/carousel.html`",
        f"- Type: {post.record['item_type']} · Tags: {', '.join(post.record['tags'])}",
        f"- Flags: {_flags(post)}",
        f"- Summary: {post.record['summary_short']}",
    ]
    return "\n".join(lines)


def _kept_because(story: Story) -> str:
    if story.manual:
        return "manually added"
    if story.launch:
        return f"LAUNCH ({', '.join(story.launch_reasons)})"
    if story.breaking:
        return f"breaking ({len(story.domains)} domains)"
    return f"top score parts ({_top_parts(story)})"


def _render_kept_section(heading: str, stories: list[Story], posts: list["Post"]) -> list[str]:
    lines = [f"## {heading}", ""]
    if not stories:
        lines += ["Nothing reached the minimum score today.", ""]
        return lines
    for rank, story in enumerate(sorted(stories, key=lambda s: (-s.score, s.title)), 1):
        post = next((p for p in posts if p.story is story), None)
        n_items = len(story.items)
        n_domains = len(story.domains)
        lines += [
            f"### {rank}. {_link(story)}",
            "",
            f"- Score: **{story.score:g}** ({_breakdown(story)})",
            f"- Cluster: {n_items} {'item' if n_items == 1 else 'items'} across {n_domains} {'domain' if n_domains == 1 else 'domains'}",
            f"- Kept because: {_kept_because(story)}",
            f"- Sources: {', '.join(sorted({i.display_source for i in story.items}))}",
        ]
        if post:
            lines += [
                f"- Post: `{post.record['slug']}/post.md` · Carousel: `{post.record['slug']}/carousel.html`",
                f"- Type: {post.record['item_type']} · Tags: {', '.join(post.record['tags'])}",
                f"- Flags: {_flags(post)}",
                f"- Summary: {post.record['summary_short']}",
                f"- SEO Title: {post.record.get('seoTitle') or 'none'}",
                f"- Answer: {post.record.get('answer') or 'none'}",
            ]
        lines.append("")
    return lines


def build_digest(result: "RunResult", run_date: date, now: datetime, settings: Settings) -> str:
    kept = [s for s in result.ranked if s.kept]
    kept_news = [s for s in kept if s.lane == "news"]
    kept_incidents = [s for s in kept if s.lane == "incident"]
    lines = [
        f"# AI News Digest, {run_date.isoformat()}",
        "",
        f"Generated {now:%Y-%m-%d %H:%M} UTC. {len(result.ranked)} stories ranked, {len(kept)} kept "
        f"(minimum score {settings.run.min_score:g}, daily cap {settings.run.max_posts_per_day}).",
        "",
    ]
    health = result.cluster_health or {
        "largest_cluster": max((len(s.items) for s in result.ranked), default=0),
        "clusters_ge_3": sum(1 for s in result.ranked if len(s.items) >= 3),
        "cluster_warning": False,
    }
    warn_tag = " · **cluster_warning**" if health.get("cluster_warning") else ""
    lines += [
        f"Cluster health: largest cluster size {health.get('largest_cluster', 0)}, "
        f"clusters of size 3+: {health.get('clusters_ge_3', 0)}{warn_tag}.",
        "",
    ]
    warn = weak_day_warning(result.ranked, settings.run.weak_day_threshold)
    if warn:
        lines += [f"> **{warn}**", ""]
        runner_ups = [s for s in result.ranked if not s.kept][:5]
        if runner_ups:
            lines += ["Top runner-ups:", ""]
            for s in runner_ups:
                lines.append(f"- **{s.score:g}** {_link(s)} (highest: {_top_parts(s)})")
            lines.append("")

    lines += [
        "Score parts (0 to 1): S source, R recency, C coverage, M community, K keywords.",
        "",
    ]
    lines += _render_kept_section("Kept: News", kept_news, result.posts)
    lines += _render_kept_section("Kept: Incidents", kept_incidents, result.posts)

    dropped = sorted(
        (s for s in result.ranked if not s.kept),
        key=lambda s: (s.lane != "news", -s.score, s.title),
    )
    lines += ["## Not kept", "", "| Score | Lane | Story | Parts | Why not kept |", "|---|---|---|---|---|"]
    lines += [
        f"| {s.score:g} | {s.lane} | {_link(s)} | {_breakdown(s)} | "
        f"{s.not_kept_reason or (f'filtered: {s.filtered_reason}' if s.filtered_reason else '')} |"
        for s in dropped
    ] or ["| | | none | | |"]
    lines.append("")

    if result.filtered:
        lines += ["## Filtered as off-topic", "", "| Story | Reason |", "|---|---|"]
        lines += [f"| {_link(s)} | {s.filtered_reason} |" for s in result.filtered]
        lines.append("")

    if result.errors:
        lines += ["## Errors", ""] + [f"- {e}" for e in result.errors] + [""]
    return "\n".join(lines)
