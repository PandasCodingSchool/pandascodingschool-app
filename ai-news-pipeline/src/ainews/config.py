"""Load and validate config/settings.yaml and config/sources.yaml."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Literal

import yaml
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

ROOT = Path(os.environ.get("AINEWS_HOME") or Path(__file__).resolve().parents[2])
CONFIG_DIR = ROOT / "config"


class ConfigError(Exception):
    """Raised when a config file is missing or invalid."""


class _Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RunSettings(_Model):
    lookback_hours: int = Field(48, gt=0)
    max_posts_per_day: int = Field(5, ge=1)
    min_score: float = Field(50, ge=0, le=100)
    weak_day_threshold: float = Field(55, ge=0, le=100)
    output_dir: str = "output"
    user_agent: str = "AINewsBot/1.0"
    request_delay_seconds: float = Field(1.0, ge=0)
    connect_timeout_seconds: float = Field(10, gt=0)
    read_timeout_seconds: float = Field(30, gt=0)
    retries: int = Field(2, ge=0, le=5)


class DedupeSettings(_Model):
    title_similarity_threshold: float = Field(82, ge=0, le=100)
    rare_token_max_titles: int = Field(4, ge=1)
    cluster_window_hours: float = Field(48, gt=0)
    max_cluster_size: int = Field(8, ge=1)
    strip_params: list[str] = Field(default_factory=list)


class Weights(_Model):
    source: float = 0.30
    recency: float = 0.20
    coverage: float = 0.20
    community: float = 0.15
    keywords: float = 0.15

    @model_validator(mode="after")
    def _sum_to_one(self) -> "Weights":
        total = self.source + self.recency + self.coverage + self.community + self.keywords
        if not 0.99 <= total <= 1.01:
            raise ValueError(f"scoring weights must add up to 1.0 (got {total:.2f})")
        return self


class CommunitySettings(_Model):
    hn_points_full_at: int = Field(500, gt=0)
    hn_comments_full_at: int = Field(300, gt=0)


class RecencySettings(_Model):
    mode: Literal["half_life", "linear"] = "half_life"
    half_life_hours: float = Field(24, gt=0)


class ScoringSettings(_Model):
    weights: Weights = Weights()
    recency: RecencySettings = RecencySettings()
    coverage_full_at_sources: int = Field(4, ge=2)
    community: CommunitySettings = CommunitySettings()
    keyword_boost: dict[str, float] = Field(default_factory=dict)
    keyword_penalty: dict[str, float] = Field(default_factory=dict)
    developer_keywords: list[str] = Field(default_factory=list)
    consumer_keywords: list[str] = Field(default_factory=list)
    trending_tags: list[str] = Field(default_factory=list)
    trending_bonus: float = Field(8.0, ge=0, le=50)


class ClassificationSettings(_Model):
    item_type_keywords: dict[str, list[str]] = Field(default_factory=dict)
    tag_map: dict[str, list[str]] = Field(default_factory=dict)


class PostsSettings(_Model):
    site_base_url: str = "https://example.com"
    news_path: str = "/news"
    description_max_chars: int = 155
    excerpt_max_chars: int = 120
    source_lead_max_chars: int = 600
    slug_max_words: int = 8
    related_min_shared_tags: int = 2
    related_ignore_tags: list[str] = Field(default_factory=lambda: ["llm", "ai-news"])


class SeoSettings(_Model):
    title_max: int = Field(60, ge=20, le=120)
    title_suffix: str = " | Panda Coding School"
    answer_min_chars: int = Field(120, ge=40, le=300)
    answer_max_chars: int = Field(300, ge=120, le=500)
    description_min_chars: int = Field(140, ge=60, le=200)
    description_max_chars: int = Field(155, ge=100, le=300)
    intent_words: dict[str, list[str]] = Field(
        default_factory=lambda: {
            "release": ["release date", "pricing", "features", "parameters", "open weights", "countries"],
            "tool": ["usage limits", "pricing", "how to use", "SDK"],
            "research": ["explained", "vs"],
            "incident": ["what happened", "status", "root cause"],
        }
    )


class SocialSettings(_Model):
    enabled: bool = True
    layout_version: int = Field(2, ge=1)
    brand_name: str = "Panda Coding School"
    handle: str = "@yourhandle"
    site_label: str = "pandascodingschool.com"
    accent: str = "#37c080"
    accent_text: str = "#0a0a0a"
    bg_from: str = "#0a0a0a"
    bg_to: str = "#0a0a0a"
    text: str = "#fafafa"
    muted: str = "#a1a1a1"
    surface: str = "#171717"
    border: str = "rgba(255, 255, 255, 0.10)"
    font_family: str = "Inter, ui-sans-serif, system-ui, sans-serif"
    heading_font_family: str = ""
    logo_path: str = ""
    watermark_path: str = ""
    glow: bool = True
    width: int = Field(1080, gt=0)
    height: int = Field(1350, gt=0)
    max_facts: int = Field(4, ge=1, le=6)
    max_hashtags: int = Field(8, ge=1, le=30)
    base_hashtags: list[str] = Field(default_factory=lambda: ["AI", "AINews", "LearnToCode"])
    audience_lines: dict[str, str] = Field(default_factory=dict)
    cta: str = "Full breakdown on the site, link in bio"


class ReelClipSettings(_Model):
    scale: float = Field(0.85, gt=0, le=1.0)
    offset_y: int = Field(100, ge=0)
    mask_top: int = Field(110, ge=0)


class ReelSettings(_Model):
    fps: int = Field(30, ge=1, le=60)
    hook_duration: float = Field(3.0, gt=0)
    facts_duration: float = Field(4.0, gt=0)
    takeaway_duration: float = Field(4.0, gt=0)
    outro_duration: float = Field(3.5, gt=0)
    fade_duration: float = Field(0.25, ge=0, le=2.0)
    max_duration_warn: float = Field(45.0, gt=0)
    clip: ReelClipSettings = ReelClipSettings()


class LLMSettings(_Model):
    enabled: bool = False
    provider: Literal["ollama", "openai_compatible"] = "ollama"
    model: str = "qwen2.5:14b"
    base_url: str = "http://localhost:11434"
    api_key_env: str = "AINEWS_LLM_API_KEY"
    temperature: float = 0.2
    max_input_chars: int = 12000
    tasks: list[str] = Field(
        default_factory=lambda: ["summary_short", "tldr", "what_happened", "why_it_matters"]
    )


class IncidentsSettings(_Model):
    enabled: bool = False
    include_maintenance: bool = False
    min_score: float = Field(45, ge=0, le=100)
    max_posts_per_day: int = Field(3, ge=1)
    weights: Weights = Weights(recency=0.30, coverage=0.35, community=0.15, source=0.10, keywords=0.10)
    keywords: list[str] = Field(default_factory=list)
    relevance_terms: list[str] = Field(default_factory=list)
    active_terms: list[str] = Field(default_factory=list)
    exclude_terms: list[str] = Field(default_factory=list)


class BreakingSettings(_Model):
    enabled: bool = False
    min_domains: int = Field(3, ge=2)
    max_domains: int = Field(10, ge=2)
    window_hours: float = Field(6, gt=0)
    bonus: float = Field(15, ge=0, le=100)


class WatchlistSettings(_Model):
    vendors: list[str] = Field(default_factory=list)
    products: list[str] = Field(default_factory=list)


class LaunchSettings(_Model):
    terms: list[str] = Field(default_factory=list)
    official_sources_count_as_launch: bool = True
    bonus: float = Field(20, ge=0, le=100)


class AudienceSettings(_Model):
    bonus: float = Field(0.10, ge=0, le=1)
    developer_title_bonus: float = Field(10, ge=0, le=100)
    developer_lead_bonus: float = Field(5, ge=0, le=100)
    consumer_penalty: float = Field(8, ge=0, le=100)
    developer_terms: list[str] = Field(default_factory=list)
    consumer_terms: list[str] = Field(default_factory=list)
    relevance_terms: list[str] = Field(default_factory=list)
    exclude_terms: list[str] = Field(default_factory=list)


class Settings(_Model):
    run: RunSettings = RunSettings()
    dedupe: DedupeSettings = DedupeSettings()
    scoring: ScoringSettings = ScoringSettings()
    incidents: IncidentsSettings = IncidentsSettings()
    breaking: BreakingSettings = BreakingSettings()
    watchlist: WatchlistSettings = WatchlistSettings()
    launch: LaunchSettings = LaunchSettings()
    audience: AudienceSettings = AudienceSettings()
    classification: ClassificationSettings = ClassificationSettings()
    posts: PostsSettings = PostsSettings()
    seo: SeoSettings = SeoSettings()
    social: SocialSettings = SocialSettings()
    reel: ReelSettings = ReelSettings()
    llm: LLMSettings = LLMSettings()


class SourceConfig(_Model):
    name: str
    type: Literal["rss", "hn", "arxiv", "reddit", "trends"]
    url: str
    lane: Literal["news", "incident"] = "news"
    scope: Literal["focused", "general"] = "focused"
    mode: Literal["search", "front_page"] = "search"
    status_page: bool = False
    weight: float = Field(0.5, ge=0, le=1)
    official: bool = False
    enabled: bool = True
    max_items: int | None = Field(None, ge=1)
    query: str | None = None
    min_points: int = 0


def _load_yaml(path: Path) -> dict:
    if not path.is_file():
        raise ConfigError(f"config file not found: {path}")
    try:
        data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    except yaml.YAMLError as exc:
        raise ConfigError(f"{path.name}: invalid YAML: {exc}") from exc
    if not isinstance(data, dict):
        raise ConfigError(f"{path.name}: top level must be a mapping")
    return data


def load_settings(config_dir: Path | None = None) -> Settings:
    path = (config_dir or CONFIG_DIR) / "settings.yaml"
    try:
        return Settings.model_validate(_load_yaml(path))
    except ValidationError as exc:
        raise ConfigError(f"{path.name}: {exc}") from exc


def load_sources(config_dir: Path | None = None) -> list[SourceConfig]:
    path = (config_dir or CONFIG_DIR) / "sources.yaml"
    data = _load_yaml(path)
    raw = data.get("sources")
    if not isinstance(raw, list) or not raw:
        raise ConfigError(f"{path.name}: expected a non-empty 'sources' list")
    try:
        return [SourceConfig.model_validate(entry) for entry in raw]
    except ValidationError as exc:
        raise ConfigError(f"{path.name}: {exc}") from exc


def load_site_pages(config_dir: Path | None = None) -> list[dict]:
    """Existing site pages used for 'Related' links. A missing file means no links."""
    path = (config_dir or CONFIG_DIR) / "site_index.yaml"
    if not path.is_file():
        return []
    pages = _load_yaml(path).get("pages") or []
    return [p for p in pages if isinstance(p, dict) and p.get("url") and p.get("title")]
