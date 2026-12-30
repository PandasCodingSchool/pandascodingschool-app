"""Command line interface: python -m ainews <command>."""

from __future__ import annotations

import argparse
import json
import logging
import sys
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

from . import __version__
from .classify import classify_type
from .cluster import check_cluster_health, cluster_items
from .collectors import collect_all
from .config import ConfigError, load_settings, load_site_pages, load_sources
from .dedupe import dedupe_items
from .digest import weak_day_warning
from .fetch import FetchError, Fetcher
from .llm import LLMError, build_client
from .pipeline import add_url, run as run_pipeline
from .reel import ReelError, run_reel, run_reel_join
from .render import RenderError, render_record
from .score import rank_stories
from .social import check_caption, render_from_slides_dir
from .text import truncate
from .validate import validate_dir


def _table(headers: list[str], rows: list[list[str]]) -> str:
    widths = [max(len(h), *(len(r[i]) for r in rows)) if rows else len(h) for i, h in enumerate(headers)]
    line = lambda cells: "  ".join(c.ljust(w) for c, w in zip(cells, widths)).rstrip()
    return "\n".join([line(headers), line(["-" * w for w in widths]), *map(line, rows)])


def _context(args: argparse.Namespace):
    config_dir = Path(args.config_dir) if args.config_dir else None
    return load_settings(config_dir), load_sources(config_dir), config_dir


def _reference_time(day: date | None) -> tuple[datetime, date]:
    """Real now, or the end of `--date` when that day is in the past."""
    now = datetime.now(timezone.utc)
    if day is None or day >= now.date():
        return now, now.astimezone().date() if day is None else day
    return datetime.combine(day, time(23, 59, 59), tzinfo=timezone.utc), day


def cmd_collect(args: argparse.Namespace) -> int:
    settings, sources, _ = _context(args)
    now = datetime.now(timezone.utc)
    fetcher = Fetcher(settings.run)
    items, errors = collect_all(sources, fetcher, now - timedelta(hours=settings.run.lookback_hours))
    items = dedupe_items(items, settings.dedupe)
    grep = (getattr(args, "grep", None) or "").lower()
    if grep:
        items = [i for i in items if grep in i.title.lower()]
    rows = [
        [i.published.strftime("%m-%d %H:%M"), truncate(i.display_source, 22), str(i.points), truncate(i.title, 80)]
        for i in sorted(items, key=lambda i: i.published, reverse=True)
    ]
    print(_table(["when(UTC)", "source", "pts", "title"], rows))
    print(f"\n{len(items)} items from {len([s for s in sources if s.enabled])} sources.")
    for err in errors:
        print(f"  error: {err}", file=sys.stderr)
    return 0


def cmd_reel(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    clip_path = Path(args.clip) if args.clip else None
    out_path = Path(args.out) if args.out else None
    try:
        target, total, over = run_reel(
            Path(args.folder),
            settings,
            clip_path=clip_path,
            out_path=out_path,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_reel_join(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    try:
        target, total, over = run_reel_join(
            intro_path=Path(args.intro) if args.intro else None,
            clip_path=Path(args.clip),
            out_path=Path(args.out),
            outro_path=Path(args.outro) if args.outro else None,
            settings=settings,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def _rank_rows(stories) -> list[list[str]]:
    return [
        [
            ("*" if s.kept else "") + ("L" if s.launch else "") + ("B" if s.breaking else ""),
            s.lane,
            f"{s.score:.1f}",
            *(f"{s.breakdown[k]:.2f}" for k in ("source", "recency", "coverage", "community", "keywords")),
            str(len(s.items)),
            truncate(s.title, 66),
        ]
        for s in stories
    ]


def cmd_rank(args: argparse.Namespace) -> int:
    settings, sources, _ = _context(args)
    now = datetime.now(timezone.utc)
    fetcher = Fetcher(settings.run)
    items, errors = collect_all(sources, fetcher, now - timedelta(hours=settings.run.lookback_hours))
    items = dedupe_items(items, settings.dedupe)
    stories = cluster_items(
        items,
        settings.dedupe.title_similarity_threshold,
        settings.posts.slug_max_words,
        rare_token_max_titles=settings.dedupe.rare_token_max_titles,
        cluster_window_hours=settings.dedupe.cluster_window_hours,
        max_cluster_size=settings.dedupe.max_cluster_size,
        vendors=settings.watchlist.vendors,
        products=settings.watchlist.products,
    )
    stories, _ = check_cluster_health(
        stories,
        max_domains=settings.breaking.max_domains,
        slug_max_words=settings.posts.slug_max_words,
    )
    ranked = rank_stories(stories, settings, now, args.limit)
    grep = (getattr(args, "grep", None) or "").lower()
    if grep:
        ranked = [s for s in ranked if grep in s.title.lower() or any(grep in i.title.lower() for i in s.items)]
    headers = ["keep", "lane", "score", "S", "R", "C", "M", "K", "n", "title"]
    news_ranked = [s for s in ranked if s.lane == "news"]
    inc_ranked = [s for s in ranked if s.lane == "incident"]
    print("News lane:")
    print(_table(headers, _rank_rows(news_ranked)))
    if settings.incidents.enabled or inc_ranked:
        print("\nIncident lane:")
        print(_table(headers, _rank_rows(inc_ranked)))
    print(
        f"\n* = kept (news >= {settings.run.min_score:g}, max {args.limit or settings.run.max_posts_per_day}; "
        f"incidents >= {settings.incidents.min_score:g}, max {settings.incidents.max_posts_per_day}; L = launch, B = breaking)."
    )
    for err in errors:
        print(f"  error: {err}", file=sys.stderr)
    return 0


def cmd_reel(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    clip_path = Path(args.clip) if args.clip else None
    out_path = Path(args.out) if args.out else None
    try:
        target, total, over = run_reel(
            Path(args.folder),
            settings,
            clip_path=clip_path,
            out_path=out_path,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_reel_join(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    try:
        target, total, over = run_reel_join(
            intro_path=Path(args.intro) if args.intro else None,
            clip_path=Path(args.clip),
            out_path=Path(args.out),
            outro_path=Path(args.outro) if args.outro else None,
            settings=settings,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def _load_fixture_items(path: Path, now: datetime):
    from .models import RawItem

    rows = json.loads(path.read_text(encoding="utf-8"))
    items = []
    for idx, row in enumerate(rows, 1):
        items.append(
            RawItem(
                title=row["title"],
                url=row.get("url") or f"https://{row['domain']}/story-{idx}",
                source=row["source"],
                weight=row.get("weight", 0.5),
                official=row.get("official", False),
                lane=row.get("lane", "news"),
                scope=row.get("scope", "focused"),
                status_page=row.get("status_page", False),
                published=now - timedelta(hours=row.get("hours_ago", 1.0)),
                summary=row.get("summary", ""),
                points=row.get("points", 0),
                comments=row.get("comments", 0),
            )
        )
    return items


def cmd_explain(args: argparse.Namespace) -> int:
    settings, sources, _ = _context(args)
    now = datetime.now(timezone.utc)
    errors: list[str] = []
    if args.fixture:
        items = _load_fixture_items(Path(args.fixture), now)
    else:
        fetcher = Fetcher(settings.run)
        try:
            items, errors = collect_all(sources, fetcher, now - timedelta(hours=settings.run.lookback_hours))
        finally:
            fetcher.close()
    items = dedupe_items(items, settings.dedupe)
    stories = cluster_items(
        items,
        settings.dedupe.title_similarity_threshold,
        settings.posts.slug_max_words,
        rare_token_max_titles=settings.dedupe.rare_token_max_titles,
        cluster_window_hours=settings.dedupe.cluster_window_hours,
        max_cluster_size=settings.dedupe.max_cluster_size,
        vendors=settings.watchlist.vendors,
        products=settings.watchlist.products,
    )
    stories, _ = check_cluster_health(
        stories,
        max_domains=settings.breaking.max_domains,
        slug_max_words=settings.posts.slug_max_words,
    )
    rank_stories(stories, settings, now)

    needle = args.text.lower()
    matches = [
        s for s in stories
        if needle in s.title.lower() or any(needle in i.title.lower() for i in s.items)
    ]
    if not matches:
        print(f"No stories matching {args.text!r}.")
        return 0


def cmd_reel(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    clip_path = Path(args.clip) if args.clip else None
    out_path = Path(args.out) if args.out else None
    try:
        target, total, over = run_reel(
            Path(args.folder),
            settings,
            clip_path=clip_path,
            out_path=out_path,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_reel_join(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    try:
        target, total, over = run_reel_join(
            intro_path=Path(args.intro) if args.intro else None,
            clip_path=Path(args.clip),
            out_path=Path(args.out),
            outro_path=Path(args.outro) if args.outro else None,
            settings=settings,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0
    for story in matches:
        anchor = story.items[0]
        item_type = classify_type(anchor.title, anchor.summary, settings.classification, lane=story.lane)
        print(f"Story: {story.title}")
        print(f"  Lane: {story.lane}  Type: {item_type}  Cluster reason: {story.cluster_reason}")
        print("  Items:")
        for idx, item in enumerate(story.items):
            age_h = max(0.0, (now - item.published).total_seconds() / 3600)
            rule = story.member_links.get(item.url, "anchor-only")
            if idx == 0 and len(story.items) == 1:
                rule = "anchor-only"
            print(f"    - {item.source} ({item.domain}, {age_h:.1f}h ago, lane={item.lane}, rule={rule}): {item.title}")
        if story.breakdown:
            parts = " ".join(
                f"{short}={story.breakdown[k]:.2f}"
                for k, short in (
                    ("source", "S"),
                    ("recency", "R"),
                    ("coverage", "C"),
                    ("community", "M"),
                    ("keywords", "K"),
                )
            )
            print(f"  Score: {story.score:.1f} ({parts})")
        else:
            print("  Score: not scored")
        if story.launch:
            print(f"  Launch: YES ({', '.join(story.launch_reasons)})")
        else:
            print("  Launch: no")
        if story.breaking:
            print(f"  Breaking: YES ({len(story.domains)} domains)")
        else:
            print("  Breaking: no")
        print(f"  Audience gate: {'FILTERED (' + story.filtered_reason + ')' if story.filtered_reason else 'passed'}")
        if story.kept:
            why = "launch" if story.launch else ("breaking" if story.breaking else "score >= min_score")
            print(f"  Kept: YES ({why})")
        else:
            if story.not_kept_reason:
                why = story.not_kept_reason
            elif story.filtered_reason:
                why = f"filtered: {story.filtered_reason}"
            elif not story.breakdown:
                why = "not eligible for any active lane"
            else:
                cutoff = settings.incidents.min_score if story.lane == "incident" else settings.run.min_score
                why = f"score {story.score:.1f} < min_score {cutoff:g}" if story.score < cutoff else "exceeded daily cap"
            print(f"  Kept: NO ({why})")
        print()
    for err in errors:
        print(f"  error: {err}", file=sys.stderr)
    return 0


def cmd_reel(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    clip_path = Path(args.clip) if args.clip else None
    out_path = Path(args.out) if args.out else None
    try:
        target, total, over = run_reel(
            Path(args.folder),
            settings,
            clip_path=clip_path,
            out_path=out_path,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_reel_join(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    try:
        target, total, over = run_reel_join(
            intro_path=Path(args.intro) if args.intro else None,
            clip_path=Path(args.clip),
            out_path=Path(args.out),
            outro_path=Path(args.outro) if args.outro else None,
            settings=settings,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_clusters(args: argparse.Namespace) -> int:
    settings, sources, _ = _context(args)
    now = datetime.now(timezone.utc)
    errors: list[str] = []
    if args.fixture:
        items = _load_fixture_items(Path(args.fixture), now)
    else:
        fetcher = Fetcher(settings.run)
        try:
            items, errors = collect_all(sources, fetcher, now - timedelta(hours=settings.run.lookback_hours))
        finally:
            fetcher.close()
    items = dedupe_items(items, settings.dedupe)
    stories = cluster_items(
        items,
        settings.dedupe.title_similarity_threshold,
        settings.posts.slug_max_words,
        rare_token_max_titles=settings.dedupe.rare_token_max_titles,
        cluster_window_hours=settings.dedupe.cluster_window_hours,
        max_cluster_size=settings.dedupe.max_cluster_size,
        vendors=settings.watchlist.vendors,
        products=settings.watchlist.products,
    )
    stories, health = check_cluster_health(
        stories,
        max_domains=settings.breaking.max_domains,
        slug_max_words=settings.posts.slug_max_words,
    )
    top = sorted(stories, key=lambda s: (-len(s.items), -len(s.domains), s.title))[:10]
    print(
        f"Cluster health: largest cluster size {health['largest_cluster']}, "
        f"clusters of size 3+: {health['clusters_ge_3']}"
        + (" (cluster_warning)" if health["cluster_warning"] else "")
    )
    rows = []
    for s in top:
        titles = " | ".join(truncate(i.title, 48) for i in s.items)
        rows.append([str(len(s.items)), str(len(s.domains)), titles])
    print(_table(["size", "domains", "titles"], rows))
    for err in errors:
        print(f"  error: {err}", file=sys.stderr)
    return 0


def cmd_reel(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    clip_path = Path(args.clip) if args.clip else None
    out_path = Path(args.out) if args.out else None
    try:
        target, total, over = run_reel(
            Path(args.folder),
            settings,
            clip_path=clip_path,
            out_path=out_path,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_reel_join(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    try:
        target, total, over = run_reel_join(
            intro_path=Path(args.intro) if args.intro else None,
            clip_path=Path(args.clip),
            out_path=Path(args.out),
            outro_path=Path(args.outro) if args.outro else None,
            settings=settings,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_run(args: argparse.Namespace) -> int:
    settings, sources, config_dir = _context(args)
    day = date.fromisoformat(args.date) if args.date else None
    now, run_date = _reference_time(day)

    llm_client = None
    if settings.llm.enabled and not args.no_llm:
        try:
            llm_client = build_client(settings.llm)
        except LLMError as exc:
            print(f"warning: LLM disabled for this run: {exc}", file=sys.stderr)

    fetcher = Fetcher(settings.run)
    try:
        result = run_pipeline(
            settings,
            sources,
            fetcher=fetcher,
            now=now,
            run_date=run_date,
            site_pages=load_site_pages(config_dir),
            llm_client=llm_client,
            limit=args.limit,
            dry_run=args.dry_run,
            pins=args.pin,
            social_images=not args.no_images,
        )
    finally:
        fetcher.close()

    kept = [s for s in result.ranked if s.kept]
    print(f"{len(result.ranked)} stories ranked, {len(kept)} kept.")
    for story in kept:
        print(f"  {story.score:5.1f}  {truncate(story.title, 90)}")
    warn = weak_day_warning(result.ranked, settings.run.weak_day_threshold)
    if warn:
        print(f"warning: {warn}", file=sys.stderr)
    if result.out_dir:
        print(f"\nOutput: {result.out_dir}\nStart with digest.md, then review each <slug>/ folder (post.md + slide PNGs).")
    else:
        print("\nDry run: nothing was written.")
    for err in result.errors:
        print(f"  error: {err}", file=sys.stderr)
    if not result.ranked and result.errors:
        print("error: no items were collected and some sources failed; check your internet connection.", file=sys.stderr)
        return 1
    return 0


def cmd_reel(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    clip_path = Path(args.clip) if args.clip else None
    out_path = Path(args.out) if args.out else None
    try:
        target, total, over = run_reel(
            Path(args.folder),
            settings,
            clip_path=clip_path,
            out_path=out_path,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_reel_join(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    try:
        target, total, over = run_reel_join(
            intro_path=Path(args.intro) if args.intro else None,
            clip_path=Path(args.clip),
            out_path=Path(args.out),
            outro_path=Path(args.outro) if args.outro else None,
            settings=settings,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_add(args: argparse.Namespace) -> int:
    config_dir = Path(args.config_dir) if args.config_dir else None
    settings = load_settings(config_dir)
    day = date.fromisoformat(args.date) if args.date else None
    now, run_date = _reference_time(day)

    llm_client = None
    if settings.llm.enabled and not args.no_llm:
        try:
            llm_client = build_client(settings.llm)
        except LLMError as exc:
            print(f"warning: LLM disabled for this run: {exc}", file=sys.stderr)

    fetcher = Fetcher(settings.run)
    try:
        post, out_dir = add_url(
            args.url,
            settings,
            fetcher=fetcher,
            now=now,
            run_date=run_date,
            lane=args.type,
            title=args.title,
            site_pages=load_site_pages(config_dir),
            llm_client=llm_client,
        )
    finally:
        fetcher.close()

    slug = post.record["slug"]
    print(f"Added {post.record['item_type']} post: {out_dir / slug / 'post.md'}")
    return 0


def cmd_reel(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    clip_path = Path(args.clip) if args.clip else None
    out_path = Path(args.out) if args.out else None
    try:
        target, total, over = run_reel(
            Path(args.folder),
            settings,
            clip_path=clip_path,
            out_path=out_path,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_reel_join(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    try:
        target, total, over = run_reel_join(
            intro_path=Path(args.intro) if args.intro else None,
            clip_path=Path(args.clip),
            out_path=Path(args.out),
            outro_path=Path(args.outro) if args.outro else None,
            settings=settings,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_render(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    data = json.loads(Path(args.file).read_text(encoding="utf-8"))
    markdown = render_record(data.get("record", data), settings.posts)
    if args.output:
        Path(args.output).write_text(markdown, encoding="utf-8")
        print(f"wrote {args.output}")
    else:
        sys.stdout.write(markdown)
    return 0


def cmd_reel(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    clip_path = Path(args.clip) if args.clip else None
    out_path = Path(args.out) if args.out else None
    try:
        target, total, over = run_reel(
            Path(args.folder),
            settings,
            clip_path=clip_path,
            out_path=out_path,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_reel_join(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    try:
        target, total, over = run_reel_join(
            intro_path=Path(args.intro) if args.intro else None,
            clip_path=Path(args.clip),
            out_path=Path(args.out),
            outro_path=Path(args.outro) if args.outro else None,
            settings=settings,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_validate(args: argparse.Namespace) -> int:
    directory = Path(args.directory)
    if not directory.is_dir():
        print(f"error: not a folder: {directory}", file=sys.stderr)
        return 2
    results = validate_dir(directory)
    if not results:
        print("no posts found")
        return 1
    failed = 0
    for res in results:
        print(f"{res.status}  {res.path.name}")
        for msg in res.errors:
            print(f"        error: {msg}")
        for msg in res.warnings:
            print(f"      warning: {msg}")
        failed += bool(res.errors) or (args.strict and bool(res.warnings))
    print(f"\n{len(results) - failed} of {len(results)} posts OK" + (" (strict)" if args.strict else ""))
    return 1 if failed else 0


def cmd_social(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    folder = Path(args.folder)
    if not folder.is_dir():
        print(f"error: not a folder: {folder}", file=sys.stderr)
        return 2
    if (folder / "slides.json").is_file():
        targets = [folder]
    elif (folder / "social").is_dir():
        targets = sorted(p.parent for p in (folder / "social").glob("*/slides.json"))
    else:
        targets = sorted(p.parent for p in folder.glob("*/slides.json"))
    if not targets:
        print(f"error: no slides.json found in {folder}", file=sys.stderr)
        return 2

    for social_dir in targets:
        pngs = render_from_slides_dir(social_dir, settings, images=not args.no_images)
        suffix = f" and {len(pngs)} PNG(s)" if pngs else ""
        print(f"wrote {social_dir / 'carousel.html'}{suffix}")
        caption_path = social_dir / "caption.txt"
        if caption_path.is_file():
            for msg in check_caption(caption_path.read_text(encoding="utf-8")):
                print(f"  warning ({social_dir.name}): {msg}")
    return 0


def cmd_reel(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    clip_path = Path(args.clip) if args.clip else None
    out_path = Path(args.out) if args.out else None
    try:
        target, total, over = run_reel(
            Path(args.folder),
            settings,
            clip_path=clip_path,
            out_path=out_path,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def cmd_reel_join(args: argparse.Namespace) -> int:
    settings = load_settings(Path(args.config_dir) if args.config_dir else None)
    try:
        target, total, over = run_reel_join(
            intro_path=Path(args.intro) if args.intro else None,
            clip_path=Path(args.clip),
            out_path=Path(args.out),
            outro_path=Path(args.outro) if args.outro else None,
            settings=settings,
            tint_clip=args.tint_clip,
            keep_frames=args.keep_frames,
        )
    except ReelError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    if args.tint_clip:
        print("Note: --tint-clip softens shadows only and does not recolour diagrams.")
    print(f"Wrote reel: {target} ({total:.2f}s)")
    if over:
        print(f"warning: total duration ({total:.2f}s) exceeds {settings.reel.max_duration_warn:g}s", file=sys.stderr)
    return 0


def build_parser() -> argparse.ArgumentParser:
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--config-dir", help="folder with settings.yaml and sources.yaml (default: ./config)")
    common.add_argument("-v", "--verbose", action="store_true", help="show detailed logs")

    parser = argparse.ArgumentParser(prog="ainews", description="Daily AI news collector and formatter.")
    parser.add_argument("--version", action="version", version=f"ainews {__version__}")
    sub = parser.add_subparsers(dest="command", required=True)

    p = sub.add_parser("run", parents=[common], help="collect, rank, extract and render today's posts")
    p.add_argument("--date", help="treat this day (YYYY-MM-DD) as today; names the output folder")
    p.add_argument("--no-llm", action="store_true", help="ignore the LLM setting for this run")
    p.add_argument("--limit", type=int, help="maximum number of posts")
    p.add_argument("--dry-run", action="store_true", help="do everything except write files")
    p.add_argument("--no-images", action="store_true", help="skip rendering Instagram carousel PNGs")
    p.add_argument("--pin", action="append", default=[], metavar="URL", help="manually include URL (repeatable)")
    p.set_defaults(func=cmd_run)

    p = sub.add_parser("add", parents=[common], help="manually fetch one URL and add it to today's output")
    p.add_argument("url", help="article URL to fetch")
    p.add_argument("--type", choices=["news", "incident"], default="news", help="lane/type for the story")
    p.add_argument("--title", help="override the extracted page title")
    p.add_argument("--date", help="target day folder (YYYY-MM-DD, default: today)")
    p.add_argument("--no-llm", action="store_true", help="ignore the LLM setting for this run")
    p.set_defaults(func=cmd_add)

    p = sub.add_parser("collect", parents=[common], help="fetch and list deduplicated items")
    p.add_argument("--grep", help="filter rows whose title contains TEXT")
    p.set_defaults(func=cmd_collect)

    p = sub.add_parser("rank", parents=[common], help="collect and show the ranked story table")
    p.add_argument("--limit", type=int, help="maximum number of stories to keep")
    p.add_argument("--grep", help="filter rows whose title contains TEXT")
    p.set_defaults(func=cmd_rank)

    p = sub.add_parser("explain", parents=[common], help="explain clustering, scoring and keep decision for matching stories")
    p.add_argument("text", help="case-insensitive substring to match story or item titles")
    p.add_argument("--fixture", help="optional JSON fixture file to inspect instead of fetching live feeds")
    p.set_defaults(func=cmd_explain)

    p = sub.add_parser("clusters", parents=[common], help="print the 10 largest clusters with size, domain count and titles")
    p.add_argument("--fixture", help="optional JSON fixture file to inspect instead of fetching live feeds")
    p.set_defaults(func=cmd_clusters)

    p = sub.add_parser("render", parents=[common], help="render one JSON record to markdown")
    p.add_argument("file")
    p.add_argument("-o", "--output", help="write to this file instead of the screen")
    p.set_defaults(func=cmd_render)

    p = sub.add_parser("validate", parents=[common], help="check generated posts")
    p.add_argument("directory", help="a day folder (output/2026-12-06) or its posts/ folder")
    p.add_argument("--strict", action="store_true", help="treat warnings (TODOs, review flags) as failures")
    p.set_defaults(func=cmd_validate)

    p = sub.add_parser("social", parents=[common], help="re-render Instagram carousel HTML and PNGs from slides.json")
    p.add_argument("folder", help="a social/<slug> folder, social/ folder, or day folder")
    p.add_argument("--no-images", action="store_true", help="only render carousel.html, skip Playwright PNGs")
    p.set_defaults(func=cmd_social)

    p = sub.add_parser("reel", parents=[common], help="build a 1080x1920 vertical reel from a topic folder")
    p.add_argument("folder", help="topic folder containing slide PNGs")
    p.add_argument("--clip", help="optional 1080x1920 architecture clip to embed between Hook and Outro")
    p.add_argument("-o", "--out", help="output MP4 path (default: <folder>/reel.mp4)")
    p.add_argument("--tint-clip", action="store_true", help="apply light colour softening to the embedded clip")
    p.add_argument("--keep-frames", action="store_true", help="keep intermediate segment files")
    p.set_defaults(func=cmd_reel)

    p = sub.add_parser("reel-join", parents=[common], help="join intro, branded architecture clip, and outro")
    p.add_argument("--intro", help="optional intro MP4 path")
    p.add_argument("--clip", required=True, help="architecture clip MP4 path")
    p.add_argument("--outro", help="optional outro MP4 path")
    p.add_argument("-o", "--out", required=True, help="output MP4 path")
    p.add_argument("--tint-clip", action="store_true", help="apply light colour softening to the embedded clip")
    p.add_argument("--keep-frames", action="store_true", help="keep intermediate segment files")
    p.set_defaults(func=cmd_reel_join)
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    logging.basicConfig(
        level=logging.DEBUG if getattr(args, "verbose", False) else logging.WARNING,
        format="%(levelname)s %(name)s: %(message)s",
    )
    try:
        return args.func(args)
    except (ConfigError, FetchError, RenderError, ReelError, ValueError, OSError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    raise SystemExit(main())
