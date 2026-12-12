"""Optional LLM step. Off by default; the pipeline never needs it.

The model only sees the extracted source text and may only fill wording slots. Any number
it writes that is not in the source text is flagged for review.
"""

from __future__ import annotations

import json
import logging
import os
import re
from typing import Any, Protocol

import httpx

from .config import LLMSettings
from .validate import find_unverified_numbers

log = logging.getLogger("ainews.llm")

TASK_HELP = {
    "summary_short": "one plain sentence, 20 to 280 characters, saying what happened",
    "tldr": "one sentence takeaway for busy developers",
    "what_happened": "2 to 4 sentences, original wording, covering the key facts",
    "why_it_matters": "2 to 3 sentences on what this changes in practice for software developers",
}
SYSTEM_PROMPT = (
    "You write short, factual summaries for a developer news site. "
    "Use ONLY the SOURCE TEXT provided. Do not use outside knowledge. "
    "Never invent numbers, names, prices or dates, and never state anything the source does not support. "
    "Write in your own words; do not copy sentences from the source. "
    "Reply with a single JSON object and nothing else."
)
REQUEST_TIMEOUT = 180.0


class LLMError(Exception):
    """The model call failed or returned something unusable."""


class LLMClient(Protocol):
    def complete(self, system: str, user: str) -> str: ...


class OllamaClient:
    def __init__(self, cfg: LLMSettings, client: httpx.Client | None = None) -> None:
        self.cfg = cfg
        self.client = client or httpx.Client(timeout=REQUEST_TIMEOUT)

    def complete(self, system: str, user: str) -> str:
        payload = {
            "model": self.cfg.model,
            "stream": False,
            "format": "json",
            "options": {"temperature": self.cfg.temperature},
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        }
        try:
            resp = self.client.post(f"{self.cfg.base_url.rstrip('/')}/api/chat", json=payload)
            resp.raise_for_status()
            return resp.json()["message"]["content"]
        except (httpx.HTTPError, KeyError, ValueError) as exc:
            raise LLMError(f"Ollama request failed: {exc}") from exc


class OpenAICompatibleClient:
    def __init__(self, cfg: LLMSettings, client: httpx.Client | None = None) -> None:
        self.cfg = cfg
        self.client = client or httpx.Client(timeout=REQUEST_TIMEOUT)
        self.api_key = os.environ.get(cfg.api_key_env, "")
        if not self.api_key:
            raise LLMError(f"environment variable {cfg.api_key_env} is not set")

    def complete(self, system: str, user: str) -> str:
        payload = {
            "model": self.cfg.model,
            "temperature": self.cfg.temperature,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        }
        try:
            resp = self.client.post(
                f"{self.cfg.base_url.rstrip('/')}/chat/completions",
                json=payload,
                headers={"Authorization": f"Bearer {self.api_key}"},
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]
        except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
            # Never include headers or the key in the message.
            raise LLMError(f"chat completion request failed: {type(exc).__name__}") from exc


def build_client(cfg: LLMSettings) -> LLMClient:
    if cfg.provider == "ollama":
        return OllamaClient(cfg)
    return OpenAICompatibleClient(cfg)


def build_prompt(title: str, source_text: str, tasks: list[str], max_chars: int) -> str:
    fields = "\n".join(f'- "{t}": {TASK_HELP[t]}' for t in tasks)
    return (
        f"HEADLINE: {title}\n\nSOURCE TEXT:\n{source_text[:max_chars]}\n\n"
        f"Return a JSON object with exactly these keys:\n{fields}"
    )


def parse_json_object(raw: str) -> dict[str, Any]:
    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if not match:
        raise LLMError("model reply contained no JSON object")
    try:
        data = json.loads(match.group(0))
    except json.JSONDecodeError as exc:
        raise LLMError(f"model reply was not valid JSON: {exc}") from exc
    if not isinstance(data, dict):
        raise LLMError("model reply JSON was not an object")
    return data


def enrich_record(
    record: dict[str, Any], source_text: str, client: LLMClient, cfg: LLMSettings
) -> dict[str, Any]:
    """Fill the LLM slots of `record` in place and return it.

    Slots the model leaves empty or gets wrong stay None, so the render fallbacks apply.
    """
    tasks = [t for t in cfg.tasks if t in TASK_HELP]
    reply = parse_json_object(client.complete(SYSTEM_PROMPT, build_prompt(record["title"], source_text, tasks, cfg.max_input_chars)))

    produced: dict[str, str] = {}
    for task in tasks:
        value = reply.get(task)
        if isinstance(value, str) and value.strip():
            produced[task] = value.strip()
    if "summary_short" in produced and not 20 <= len(produced["summary_short"]) <= 300:
        del produced["summary_short"]

    allowed_extra = " ".join([record["title"], record.get("date", ""), *record.get("key_facts", [])])
    unverified: list[str] = []
    for text in produced.values():
        for number in find_unverified_numbers(text, source_text, allowed_extra):
            if number not in unverified:
                unverified.append(number)

    record.update(produced)
    flags = record.setdefault("flags", {})
    if unverified:
        flags["needs_review"] = True
        flags["unverified_numbers"] = unverified
        log.warning("%s: numbers not found in source: %s", record["slug"], ", ".join(unverified))
    flags["llm_used"] = True
    return record
