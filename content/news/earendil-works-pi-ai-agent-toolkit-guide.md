---
title: "Pi (earendil-works/pi): Minimal, Extensible AI Agent Toolkit"
seoTitle: "Pi AI Agent Toolkit Guide"
description: "Pi (earendil-works/pi) is an open-source MIT AI agent toolkit with a unified LLM API, coding agent CLI, TUI, TypeScript SDK, and container isolation patterns."
excerpt: "An extensible MIT-licensed AI agent harness featuring a unified LLM API, agent loop, TUI, coding agent CLI, and TypeScript SDK."
date: "2026-12-25"
category: "AI News"
type: "release"
importance: 91.0
tags: ["ai-agents", "ai-coding", "llm", "typescript", "cli"]
sources:
  - name: "GitHub (earendil-works/pi)"
    url: "https://github.com/earendil-works/pi"
  - name: "arXiv cs.LG"
    url: "https://arxiv.org/abs/2612.40128"
canonicalUrl: "https://pandascodingschool.com/news/earendil-works-pi-ai-agent-toolkit-guide"
faqs:
  - question: "What is earendil-works/pi?"
    answer: "Pi is an MIT-licensed AI agent toolkit and minimal coding agent harness that provides a unified LLM API, agent loop, terminal UI (TUI), coding agent CLI, RPC mode, and TypeScript SDK."
  - question: "Does Pi include sub-agents or plan mode out of the box?"
    answer: "No. Pi intentionally ships with minimal defaults and skips built-in sub-agents and plan mode so developers can add or customize workflows via extensions, skills, prompt templates, and packages."
  - question: "How do you sandbox Pi in production or untrusted repos?"
    answer: "Pi runs with the launching user's permissions by default and has no built-in permission system. The docs outline three isolation patterns: Gondolin (micro-VM for tools while keeping auth on the host), plain Docker, or OpenShell."
---

## TL;DR

**Pi (`earendil-works/pi`)** is an open-source, MIT-licensed AI agent toolkit (`v1.0.0`) designed as a minimal, extensible harness you adapt to your own workflow. It bundles a unified LLM API, agent loop, terminal UI (TUI), coding agent CLI, JSON/RPC automation modes, and a TypeScript SDK—while deliberately leaving out opinionated features like built-in sub-agents and plan mode.

## What happened

Instead of shipping a monolithic coding assistant with fixed workflows, `earendil-works/pi` focuses on composable primitives. Developers can customize Pi with extensions, skills, prompt templates, and themes, bundle them as Pi packages, and share them over `npm` or `git`.

Key technical details from the repository:

- **Multiple execution modes:** Run Pi interactively in the terminal (`pi`), automate it in print or JSON mode, control it over RPC, or embed it via the Pi TypeScript SDK (`@earendil-works/pi-agent-core`, `@earendil-works/pi-durable`).
- **Strict supply-chain hygiene:** Direct external dependencies are pinned to exact versions (`save-exact=true`, `min-release-age=2`), installs use `--ignore-scripts`, and standalone release archives ship with `SHA256SUMS` and offline `--offline-model-data` builds.
- **No built-in permission sandbox:** By default, `pi` runs with the permissions of the user and process that launched it. For untrusted repositories, the project documents three isolation patterns:
  1. **Gondolin extension:** Keeps `pi` and provider credentials on the host while routing built-in tools and `!` shell commands into a local Linux micro-VM.
  2. **Plain Docker:** Runs the entire `pi` process inside a local container.
  3. **OpenShell:** Runs the `pi` process inside a policy-controlled sandbox.

## At a glance

| Detail | Value |
| --- | --- |
| **Project** | `earendil-works/pi` (`v1.0.0`) |
| **License** | MIT |
| **Runtime requirement** | Node.js `22.19` or newer |
| **Interfaces** | Interactive TUI, CLI, Print/JSON mode, RPC, TypeScript SDK |
| **Installers** | `pi.dev` shell/PowerShell installer, `npm`, or `nix` (`ARM64` / `x86-64`) |

## Quick install

```bash
# macOS / Linux (pins transitive dependencies via install-lock)
curl -fsSL https://pi.dev/install.sh | sh

# Or install via npm without running lifecycle scripts
npm install -g --ignore-scripts @earendil-works/pi-coding-agent

# Run in your project directory
cd /path/to/project
pi
```

## Why it matters for builders

Most AI coding CLIs lock you into their prompt loop, tool schema, and UI assumptions. Pi treats the coding agent as a hackable **TypeScript harness** with reproducible dependency pinning and explicit containerization patterns—making it a clean starting point for teams building internal developer agents or custom CI/CD coding workflows.

## Panda's engineering take

Pi's refusal to ship a built-in permission dialog—and instead point engineers directly to **Gondolin micro-VMs, Docker, or OpenShell**—is a pragmatic security stance. Prompt-level confirmation dialogs are easy to misconfigure; OS-level container or micro-VM boundaries give you real isolation when an agent runs arbitrary shell commands.

## Sources

- [GitHub (earendil-works/pi)](https://github.com/earendil-works/pi) (`2026-12-25`)
- [arXiv cs.LG](https://arxiv.org/abs/2612.40128) (`2026-12-25`)
