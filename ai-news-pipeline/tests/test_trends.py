from __future__ import annotations

from datetime import timedelta

from ainews.cluster import cluster_items
from ainews.collectors import collect_all
from ainews.models import RawItem
from ainews.score import rank_stories

from .conftest import NOW, make_fetcher, source


def raw(title: str, url: str, weight: float = 0.6) -> RawItem:
    return RawItem(title=title, url=url, source="Test", kind="rss", weight=weight, published=NOW)


def test_trends_collector_parses_google_trends_rss_and_github_trending_html(settings):
    gtrends_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:ht="https://trends.google.com/trending/rss">
  <channel>
    <item>
      <title>MCP Server Framework</title>
      <pubDate>{NOW:%a, %d %b %Y %H:%M:%S +0000}</pubDate>
      <ht:approx_traffic>5,000+</ht:approx_traffic>
      <ht:news_item_title>Developers adopt MCP servers for AI agents</ht:news_item_title>
      <ht:news_item_url>https://news.example/mcp-trend</ht:news_item_url>
    </item>
  </channel>
</rss>"""

    gh_html = """
<html><body>
  <article class="Box-row">
    <h2><a href="/crawl4ai/crawl4ai">crawl4ai / crawl4ai</a></h2>
    <p>Open-source LLM-friendly web scraper and crawler</p>
    <span>1,240 stars today</span>
  </article>
</body></html>"""

    routes = {
        "https://trends.example/rss": gtrends_xml,
        "https://github.example/trending": gh_html,
    }
    srcs = [
        source("Google Trends", "trends", "https://trends.example/rss", weight=0.65, scope="general"),
        source("GitHub Trending", "trends", "https://github.example/trending", weight=0.75, scope="focused"),
    ]
    items, errors = collect_all(srcs, make_fetcher(settings, routes), NOW - timedelta(hours=48))
    assert errors == []
    assert len(items) == 2
    assert items[0].kind == "trends" and items[0].points == 5000
    assert items[1].url == "https://github.com/crawl4ai/crawl4ai" and items[1].points == 1240


def test_trending_bonus_raises_matching_search_topic(settings):
    settings.scoring.trending_tags = ["scraping", "mcp"]
    settings.scoring.trending_bonus = 8.0

    plain = cluster_items([raw("Cloud storage update", "https://a.example/1", weight=0.6)], 82)
    trending = cluster_items(
        [raw("Open-source web scraping tool for MCP agents", "https://b.example/1", weight=0.6)],
        82,
    )
    ranked = rank_stories(plain + trending, settings, NOW)
    s_plain = next(s for s in ranked if "Cloud storage" in s.title)
    s_trend = next(s for s in ranked if "scraping" in s.title)
    assert s_trend.score > s_plain.score
