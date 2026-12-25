---
title: "GitHub Copilot SDK: Embed Copilot's Agent Loop in Any App"
seoTitle: "GitHub Copilot SDK: Copilot CLI Agent for 6 Languages"
description: "The GitHub Copilot SDK embeds the Copilot CLI agent runtime in Node.js, Python, .NET, Go, Rust and Java apps, with MCP tools, permission hooks and BYOK."
excerpt: "Six language SDKs, MCP tools, permission hooks, and BYOK routing—how GitHub Copilot SDK works and what it costs."
answer: |
  - The GitHub Copilot SDK exposes the GitHub Copilot CLI agent runtime as a library, so you can embed Copilot's agent loop in your own apps, bots and services.
  - It supports six languages: Node.js/TypeScript, Python, .NET, Go, Rust and Java.
  - It supports custom tools, permission hooks that approve, deny or modify tool calls, and MCP servers over Stdio and HTTP/SSE.
  - Billing uses GitHub AI Credits at $0.01 per credit, or you can bring your own key (BYOK).
date: "2026-01-22"
updated: "2026-12-16"
category: "AI News"
type: "tool"
importance: 82.0
tags: ["ai-agents", "github-copilot", "sdk", "mcp", "developer-tools"]
primaryKeyword: "GitHub Copilot SDK"
secondaryKeywords:
  [
    "GitHub Copilot SDK languages",
    "GitHub Copilot SDK BYOK pricing",
    "GitHub Copilot SDK MCP servers",
    "GitHub Copilot SDK vs Copilot CLI",
    "GitHub AI Credits pricing",
  ]
sources:
  - name: "GitHub Blog — Build an agent into any app with the GitHub Copilot SDK"
    url: "https://github.blog/2026-01-22-build-an-agent-into-any-app-with-the-github-copilot-sdk/"
  - name: "GitHub — github/copilot-sdk"
    url: "https://github.com/github/copilot-sdk"
canonicalUrl: "https://pandascodingschool.com/news/github-copilot-sdk-guide"
faqs:
  - question: "Which languages does the GitHub Copilot SDK support?"
    answer: "The GitHub Copilot SDK officially supports six ecosystems: Node.js/TypeScript (@github/copilot-sdk), Python (github-copilot-sdk), .NET/C# (GitHub.Copilot.SDK), Go (github.com/github/copilot-sdk/go), Rust (github-copilot-sdk), and Java (com.github:copilot-sdk-java)."
  - question: "How does the GitHub Copilot SDK handle tools and MCP servers?"
    answer: "It exposes the Copilot CLI agent runtime programmatically, supporting custom first-party tools, permission handlers that approve, deny, or modify tool calls before execution, and Model Context Protocol (MCP) servers over both local Stdio subprocesses and remote HTTP/SSE."
  - question: "What does the GitHub Copilot SDK cost to run?"
    answer: "Requests billed through GitHub use your plan's monthly GitHub AI Credits ($0.01 USD per credit across Copilot Free, Pro, Pro+, Max, Business, and Enterprise), with optional hard budget caps. You can also use Bring Your Own Key (BYOK) to route requests through your own API keys or local models like Ollama outside GitHub's credit pool."
  - question: "Do all language SDKs bundle the Copilot CLI runtime automatically?"
    answer: "No. Node.js, Python, and .NET packages manage or bundle the underlying native CLI runtime automatically, whereas Go and Java packages expect the runtime binary to be available on your system PATH or configured separately."
---

## TL;DR

The **GitHub Copilot SDK** exposes the core agentic runtime behind **GitHub Copilot CLI** as a programmable library across six languages—Node.js/TypeScript, Python, .NET, Go, Rust, and Java—with native **MCP** support, tool permission hooks, and **Bring Your Own Key (BYOK)** routing.

## What happened

GitHub introduced the **GitHub Copilot SDK** in technical preview on January 22, 2026, via the [GitHub Blog](https://github.blog/2026-01-22-build-an-agent-into-any-app-with-the-github-copilot-sdk/) and published the SDK source and examples under [github/copilot-sdk](https://github.com/github/copilot-sdk).

Instead of limiting Copilot's planning, file editing, and command execution loop to IDE chat panes or interactive terminal sessions, the SDK lets engineering teams embed that same execution engine inside custom CLIs, internal developer platforms, CI bots, and backend services.

Following its initial preview, the SDK expanded to six language ecosystems and integrated into GitHub's token-based **AI Credits** billing model alongside **BYOK** provider support.

## How does the GitHub Copilot SDK work?

Rather than asking you to write a tool-calling loop, context manager, and permission layer from scratch, the SDK wraps the **GitHub Copilot CLI** runtime behind language-native APIs:

- **Multi-turn agent sessions:** Manage persistent conversations, streaming responses, and custom system personas from your own application code.
- **Custom tools and permission hooks:** Register application-specific functions and intercept every proposed tool call with permission handlers that can approve, deny, or modify actions before execution.
- **Native MCP support:** Connect **Model Context Protocol (MCP)** servers using either local **Stdio** subprocesses (`stdin`/`stdout`) for local scripts and files, or remote **HTTP/SSE** endpoints for shared cloud tools.
- **Managed vs. PATH runtimes:** The Node.js, Python, and .NET packages bundle or manage the native CLI dependency automatically, while Go and Java expect the runtime component on `PATH` or configured explicitly.

## At a glance

| Detail | Value |
|---|---|
| Announced | January 22, 2026 (Technical Preview) |
| Last verified | December 16, 2026 |
| Repository | `github/copilot-sdk` |
| Supported languages | Node.js/TypeScript, Python, .NET/C#, Go, Rust, Java |
| Tooling standard | Custom tools, permission hooks, MCP (Stdio & HTTP/SSE) |
| Billing model | GitHub AI Credits (`$0.01` per credit) or BYOK |

## How does GitHub Copilot SDK compare to alternatives?

| Option | Primary runtime | Best fit | Auth / billing |
|---|---|---|---|
| **GitHub Copilot SDK** | Embedded Copilot CLI runtime | Adding coding & repo agents into apps across 6 languages | GitHub AI Credits or BYOK (Ollama, Azure, OpenAI, Anthropic) |
| **Claude Managed Agents** | Managed AWS Bedrock + AgentCore microVMs | Serverless cloud-hosted Claude agents with IAM & CloudTrail | Bedrock tokens + AgentCore compute/storage |
| **LangGraph** | Self-hosted Python/JS state graphs | Full custom control over graph nodes, memory, and routing | Any LLM provider API you wire in |

For cloud-managed AWS orchestration, see our breakdown of [Claude Managed Agents on Bedrock](https://pandascodingschool.com/news/claude-managed-agents-bedrock-preview-guide). If you want to build custom graph state machines from scratch in Python, see our [LangGraph stateful AI agent tutorial](https://pandascodingschool.com/blog/langgraph-tutorial-build-stateful-ai-agent).

## Cost and limits

When using GitHub's managed models, SDK and Copilot CLI agent runs draw from **GitHub AI Credits** (`$0.01 USD` per credit), tracked by input, output, and cached tokens:

| Plan | Monthly price | Included AI Credits |
|---|---|---|
| **Copilot Free** | `$0` | Limited credit allowance |
| **Copilot Pro** | `$10` / month | ~`1,500` credits |
| **Copilot Pro+** | `$39` / month | ~`7,000` credits |
| **Copilot Max** | `$100` / month | ~`20,000` credits |
| **Copilot Business** | `$19` / user / month | `1,900` credits / user (pooled) |
| **Copilot Enterprise** | `$39` / user / month | `3,900` credits / user (pooled) |

**Controls and unknowns:**

- **Hard budget caps:** Paid plans accrue metered overages once included credits run out unless you set a billing budget cap (including `$0` to hard-stop overages).
- **BYOK bypass:** Configuring **Bring Your Own Key** routes requests directly to your own keys or local Ollama endpoints outside GitHub's credit pool.
- **Runtime parity:** Check [github/copilot-sdk](https://github.com/github/copilot-sdk) before adopting Go or Java in containers, since those runtimes require the underlying CLI binary on `PATH`.

## Why it matters for builders

- **Stop re-implementing the agent loop:** Embedding Copilot's tested planning, file-editing, and retry loop saves weeks of boilerplate compared to building raw tool-calling wrappers—the same shift toward managed runtimes seen in [OpenAI Skydive](https://pandascodingschool.com/news/openai-skydive-macos-computer-use-guide) for desktop GUIs.
- **Inline permission hooks keep automation safe:** Programmatic approve/deny hooks give backend services deterministic control over destructive commands before they touch disk or production APIs.
- **BYOK eliminates vendor lock-in:** Teams can prototype against GitHub AI Credits and switch to Azure OpenAI, Anthropic, or local **Ollama** weights without rewriting application logic.

## Getting started

Install the package for your stack (for example `@github/copilot-sdk` on npm, `github-copilot-sdk` on PyPI, or `GitHub.Copilot.SDK` on NuGet), ensure you have an active Copilot plan or BYOK provider configured, and follow the quickstart examples in [github/copilot-sdk](https://github.com/github/copilot-sdk).

## FAQ

### Which languages does the GitHub Copilot SDK support?

The GitHub Copilot SDK officially supports six ecosystems: Node.js/TypeScript (`@github/copilot-sdk`), Python (`github-copilot-sdk`), .NET/C# (`GitHub.Copilot.SDK`), Go (`github.com/github/copilot-sdk/go`), Rust (`github-copilot-sdk`), and Java (`com.github:copilot-sdk-java`).

### How does the GitHub Copilot SDK handle tools and MCP servers?

It exposes the Copilot CLI agent runtime programmatically, supporting custom first-party tools, permission handlers that approve, deny, or modify tool calls before execution, and Model Context Protocol (MCP) servers over both local Stdio subprocesses and remote HTTP/SSE.

### What does the GitHub Copilot SDK cost to run?

Requests billed through GitHub use your plan's monthly GitHub AI Credits (`$0.01 USD` per credit across Copilot Free, Pro, Pro+, Max, Business, and Enterprise), with optional hard budget caps. You can also use Bring Your Own Key (BYOK) to route requests through your own API keys or local models like Ollama outside GitHub's credit pool.

### Do all language SDKs bundle the Copilot CLI runtime automatically?

No. Node.js, Python, and .NET packages manage or bundle the underlying native CLI runtime automatically, whereas Go and Java packages expect the runtime binary to be available on your system PATH or configured separately.

## Our Take

Shipping the Copilot CLI runtime as an embeddable SDK across six languages is one of the smartest moves GitHub has made for builders. Most teams do not want to maintain yet another tool-calling loop, file-patcher, and MCP client—they just want an agent runtime they can constrain with permission hooks and plug into CI, triage bots, or internal tools.

The catch to watch is runtime and billing hygiene: Go and Java services still need the native CLI binary managed in your container image, and token-based AI Credits can burn quickly on multi-step agent runs if you do not set a hard budget cap or switch heavy workloads to BYOK.

## Sources

- [GitHub Blog — Build an agent into any app with the GitHub Copilot SDK](https://github.blog/2026-01-22-build-an-agent-into-any-app-with-the-github-copilot-sdk/) (2026-01-22)
- [GitHub — github/copilot-sdk](https://github.com/github/copilot-sdk)
