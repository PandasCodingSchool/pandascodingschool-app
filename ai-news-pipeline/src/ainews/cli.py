"""Command line interface: python -m ainews <command>."""

from __future__ import annotations

import argparse
import json
import logging
import sys
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

from . import __version__
from .collectors import collect_all
from .config import ConfigError, load_settings, load_site_pages, load_sources
from .dedupe import dedupe_items
from .digest import weak_day_warning
from .cluster import cluster_items
from .fetch import FetchError, Fetcher
from .llm import LLMError, build_client
from .pipeline import add_url, run as run_pipeline
from .render import RenderError, render_record
from .score import rank_stories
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
    rows = [
        [i.published.strftime("%m-%d %H:%M"), truncate(i.display_source, 22), str(i.points), truncate(i.title, 80)]
        for i in sorted(items, key=lambda i: i.published, reverse=True)
    ]
    print(_table(["when(UTC)", "source", "pts", "title"], rows))
    print(f"\n{len(items)} items from {len([s for s in sources if s.enabled])} sources.")
    for err in errors:
        print(f"  error: {err}", file=sys.stderr)
    return 0


def _rank_rows(stories) -> list[list[str]]:
    return [
        [
            ("*" if s.kept else "") + ("B" if s.breaking else ""),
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
    stories = cluster_items(items, settings.dedupe.title_similarity_threshold, settings.posts.slug_max_words)
    ranked = rank_stories(stories, settings, now, args.limit)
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
        f"incidents >= {settings.incidents.min_score:g}, max {settings.incidents.max_posts_per_day}; B = breaking)."
    )
    for err in errors:
        print(f"  error: {err}", file=sys.stderr)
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
        print(f"\nOutput: {result.out_dir}\nStart with digest.md, then edit the files in posts/.")
    else:
        print("\nDry run: nothing was written.")
    for err in result.errors:
        print(f"  error: {err}", file=sys.stderr)
    if not result.ranked and result.errors:
        print("error: no items were collected and some sources failed; check your internet connection.", file=sys.stderr)
        return 1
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
    print(f"Added {post.record['item_type']} post: {out_dir / 'posts' / f'{slug}.md'}")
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
    p.set_defaults(func=cmd_collect)

    p = sub.add_parser("rank", parents=[common], help="collect and show the ranked story table")
    p.add_argument("--limit", type=int, help="maximum number of stories to keep")
    p.set_defaults(func=cmd_rank)

    p = sub.add_parser("render", parents=[common], help="render one JSON record to markdown")
    p.add_argument("file")
    p.add_argument("-o", "--output", help="write to this file instead of the screen")
    p.set_defaults(func=cmd_render)

    p = sub.add_parser("validate", parents=[common], help="check generated posts")
    p.add_argument("directory", help="a day folder (output/2026-12-06) or its posts/ folder")
    p.add_argument("--strict", action="store_true", help="treat warnings (TODOs, review flags) as failures")
    p.set_defaults(func=cmd_validate)
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    logging.basicConfig(
        level=logging.DEBUG if getattr(args, "verbose", False) else logging.WARNING,
        format="%(levelname)s %(name)s: %(message)s",
    )
    try:
        return args.func(args)
    except (ConfigError, FetchError, RenderError, ValueError, OSError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    raise SystemExit(main())
