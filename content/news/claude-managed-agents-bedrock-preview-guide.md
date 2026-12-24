---
title: "Claude Managed Agents on Bedrock: Preview Guide for Builders"
description: "AWS previewed Claude Managed Agents on Bedrock with no extra service fee, keeping tools in your account under IAM roles. See architecture, limits, and setup."
excerpt: "Hand the Claude agent loop to AWS while keeping tool execution, IAM permissions, and audit trails in your own account."
date: "2026-12-01"
updated: "2026-12-12"
category: "AI News"
type: "release"
importance: 50.6
tags: ["ai-agents", "aws", "amazon-bedrock", "claude", "mcp"]
primaryKeyword: "Claude Managed Agents on Bedrock"
secondaryKeywords:
  [
    "Claude Managed Agents pricing",
    "Amazon Bedrock AgentCore vs Claude Managed Agents",
    "how Claude Managed Agents works",
    "Bedrock ManagedAgentsExecutionRole",
    "Claude Managed Agents preview regions",
  ]
sources:
  - name: "AWS Machine Learning Blog — Introducing Claude Managed Agents for Amazon Bedrock (preview)"
    url: "https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview"
canonicalUrl: "https://pandascodingschool.com/news/claude-managed-agents-bedrock-preview-guide"
faqs:
  - question: "Is Claude Managed Agents on Bedrock free?"
    answer: "There is no extra fee for the managed agents orchestration layer itself. However, you pay standard Amazon Bedrock token rates for Claude calls, AgentCore Runtime compute while sessions run, S3 storage, and ongoing Amazon ECR and CloudWatch Logs storage until deleted."
  - question: "Can I run tools on my own servers instead of AgentCore?"
    answer: "Yes. You can run the tool runner binary or container on Amazon EC2, ECS, EKS, AWS Lambda MicroVMs, or a local machine, using an IAM role scoped solely to bedrock:CreateAnthropicSessionConnection to open an outbound connection without exposing inbound ports."
  - question: "How does it differ from Amazon Bedrock AgentCore?"
    answer: "AgentCore provides the underlying serverless microVM runtime, gateway, memory, and observability primitives for any framework. Claude Managed Agents builds a complete, Claude-tuned agent loop on top of Bedrock and AgentCore so you do not have to write the orchestrator yourself."
  - question: "What happens to session data and transcripts?"
    answer: "AWS stores session transcripts, events, and memory stores encrypted at rest until you explicitly delete them, and your existing Bedrock data retention settings apply to model inputs and outputs. You can configure a customer-managed AWS KMS key on a project before creating its first agent, session, or memory store."
---

## TL;DR

**Claude Managed Agents on Bedrock** runs Anthropic's Claude agent loop, session history, and cross-session memory as a managed AWS service in preview, while tool execution, IAM permissions, and logs stay inside your own AWS account.

## What happened

AWS announced the preview of **Claude Managed Agents on Bedrock** on December 1, 2026, during the AWS re:Invent 2026 cycle, and published a full architecture and setup walkthrough on the [AWS Machine Learning Blog](https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview) on December 11, 2026.

Until now, teams building production agents had to maintain their own loop code, sandboxing, conversation state, and streaming logic—plumbing that looks similar across every project. With this release, AWS operates the managed agent loop as a data processor, while your application signs requests with standard AWS credentials rather than a separate API key.

The launch arrives alongside a broader December wave of AWS agent tooling—including **Amazon Bedrock AgentCore Continuous Insights** (rolled out December 10) for tracking recurring production failures and AWS's open-weight coding model, covered in our [Amazon Ergo review](https://pandascodingschool.com/tools/amazon-ergo).

## How Claude Managed Agents on Bedrock works

The service splits responsibilities across two zones: **AWS runs the loop and stores session state**, while **your account or compute runs the tools**.

```text
Your App ──(IAM / SigV4)──► Claude Managed Agents (AWS)
                                  │
                    ┌─────────────┴─────────────┐
                    ▼                           ▼
         Bedrock Claude Model          Tool Runner (Your Side)
         (Prompt caching + logs)       (AgentCore Runtime or EC2/ECS/EKS/Laptop)
```

According to the [AWS Machine Learning Blog walkthrough](https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview), you work with four core resources and two execution pieces:

- **Agent:** Defines the Claude model, system prompt, and allowed tools; each edit creates a new version.
- **Environment:** Specifies where tools run—either an Amazon Bedrock AgentCore Runtime container or your own compute (EC2, ECS, EKS, Lambda MicroVMs, or a local laptop).
- **Session:** One conversation with one agent, preserving history across follow-up messages.
- **Events:** Messages sent to a session and progress streamed back, including each tool call and reply.
- **Tool runner:** A process inside your environment that connects *outbound* to the service (no open inbound ports required) to run shell commands and file edits.
- **Agent role:** An IAM role in your account tagged `ManagedAgentsExecutionRole=enabled` that sessions assume to invoke Claude on Bedrock and launch the tool runner.

Agents can use built-in tools, custom tools, Model Context Protocol (MCP) tools via **AgentCore Gateway** (authenticated with the agent's IAM role, removing static client secrets), and **skills** (folders of instructions stored in the tool runner or Amazon S3). One coordinator agent can also fan out to up to 20 sub-agents within the same session, and memory stores let agents carry text files across sessions.

## At a glance

| Detail | Value |
|---|---|
| Announced | December 1, 2026 (walkthrough published December 11, 2026) |
| Status | Public preview |
| Availability | 14 select AWS Regions (North America, South America, Europe, Asia Pacific) |
| Extra service fee | None for the managed agents orchestrator |
| Authentication | IAM roles with AWS Signature Version 4 (no separate API key) |
| Tool runner options | Amazon Bedrock AgentCore Runtime or self-managed compute |
| Multi-agent limit | Coordinator can call up to 20 agents (no nested sub-delegation) |
| Encryption & retention | Encrypted at rest (optional customer KMS key); persists until deleted |

## How does it compare with AgentCore and self-managed loops?

Developers often confuse **Claude Managed Agents on Bedrock** with **Amazon Bedrock AgentCore** or framework-based loops like LangGraph. Here is how they differ:

| Option | Who runs the agent loop | Tool isolation & compute | Auth & secrets | Best fit |
|---|---|---|---|---|
| **Claude Managed Agents on Bedrock** | AWS + Anthropic (tuned for Claude) | AgentCore Runtime or your own EC2/ECS/EKS/Lambda | IAM roles + SigV4; AgentCore Gateway signs MCP calls | Teams standardized on Claude wanting zero loop boilerplate |
| **Amazon Bedrock AgentCore (standalone)** | Your own framework/orchestrator | AgentCore Runtime microVMs (per-second CPU/memory) | IAM + AgentCore Identity | Multi-model or custom orchestrator setups |
| **Self-managed framework (e.g. LangGraph)** | Your application code | Self-managed containers or workers | Self-managed API keys & secrets | Full control over custom graphs and non-AWS models |

If you want to build custom stateful graphs across different model providers yourself, see our [LangGraph tutorial for stateful AI agents in Python](https://pandascodingschool.com/blog/langgraph-tutorial-build-stateful-ai-agent).

## What does it cost and what are the limits?

AWS states there is **no separate platform charge** for Claude Managed Agents itself. Instead, your bill comes from three underlying meters:

1. **Claude model tokens:** Billed at standard Amazon Bedrock rates (with built-in prompt caching). Using `Auto` tool approval—where a Claude model checks tool calls before execution—also consumes model tokens.
2. **Compute and storage while running:** Active sessions on AgentCore Runtime and files in Amazon S3 are billed at their standard service rates.
3. **Idle storage that keeps billing:** Even when zero sessions are running, your tool runner container image in **Amazon ECR** and logs in **Amazon CloudWatch Logs** continue accruing storage charges until deleted.

**What is still unknown or limited:** The AWS walkthrough notes preview availability is restricted to select Regions (14 global Regions per the broader launch materials), and exact preview concurrency quotas or GA pricing changes have not been published yet.

## Why it matters for builders

- **Eliminates undifferentiated agent plumbing:** You no longer have to maintain retry loops, streaming event buses, and conversation state machinery just to run multi-step Claude workflows.
- **Cleaner AWS security boundaries:** Every model call runs under the session's IAM role and appears in **AWS CloudTrail**, while **AgentCore Gateway** removes the need to store client secrets for MCP servers.
- **The tool runner is still unrestricted inside its sandbox:** AWS explicitly warns that the tool runner does not restrict what commands can do inside its environment—least-privilege filesystem, network, and IAM scoping remain your responsibility.
- **Predictable data lifecycle:** Transcripts, events, and memory stores persist until you delete them, and you can attach your own AWS KMS key if set before creating a project's first resource.

## Getting started

The [AWS Machine Learning Blog walkthrough](https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview) outlines a three-step console setup once you have an AWS account in a supported Region, an IAM role tagged `ManagedAgentsExecutionRole=enabled`, and a tool runner container image pushed to a private Amazon ECR repository:

1. Open **Agent solutions > Claude Managed Agents** in the Amazon Bedrock console and choose **Create agent and session**.
2. Pick a starter template (such as *Technical writer*), select a regional Bedrock inference profile ID (for example `us.anthropic.claude-sonnet-5-5`, or `eu.` / `global.` variants), and attach your IAM role.
3. Configure a session name, choose **AgentCore Runtime** (or *Quick create runtime*), and launch the session—then use the **View invocation code** snippet with the Anthropic SDK's Bedrock client in Python, TypeScript, or Java to stream replies from your app.

Full IAM policy requirements and SDK examples are in the official Amazon Bedrock Claude Managed Agents documentation.

## Frequently asked questions

### Is Claude Managed Agents on Bedrock free?
There is no extra fee for the managed agents orchestration layer itself. However, you pay standard Amazon Bedrock token rates for Claude calls, AgentCore Runtime compute while sessions run, S3 storage, and ongoing Amazon ECR and CloudWatch Logs storage until deleted.

### Can I run tools on my own servers instead of AgentCore?
Yes. You can run the tool runner binary or container on Amazon EC2, ECS, EKS, AWS Lambda MicroVMs, or a local machine, using an IAM role scoped solely to `bedrock:CreateAnthropicSessionConnection` to open an outbound connection without exposing inbound ports.

### How does it differ from Amazon Bedrock AgentCore?
AgentCore provides the underlying serverless microVM runtime, gateway, memory, and observability primitives for any framework. Claude Managed Agents builds a complete, Claude-tuned agent loop on top of Bedrock and AgentCore so you do not have to write the orchestrator yourself.

### What happens to session data and transcripts?
AWS stores session transcripts, events, and memory stores encrypted at rest until you explicitly delete them, and your existing Bedrock data retention settings apply to model inputs and outputs. You can configure a customer-managed AWS KMS key on a project before creating its first agent, session, or memory store.

## Our take

_TODO: add your own take or a caveat._

## Sources

- [AWS Machine Learning Blog — Introducing Claude Managed Agents for Amazon Bedrock (preview)](https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview) (Published 2026-12-11; preview announced 2026-12-01)
- [Panda Coding School — Amazon Ergo review](https://pandascodingschool.com/tools/amazon-ergo)
- [Panda Coding School — LangGraph Tutorial: Build a Stateful AI Agent in Python](https://pandascodingschool.com/blog/langgraph-tutorial-build-stateful-ai-agent)

<sub>Last verified: 2026-12-12. Update trigger: refresh region list, quotas, and pricing when Claude Managed Agents for Amazon Bedrock reaches General Availability (GA).</sub>
