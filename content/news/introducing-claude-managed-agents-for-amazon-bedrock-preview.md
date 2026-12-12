---
title: "Introducing Claude Managed Agents for Amazon Bedrock (preview)"
description: "AWS opened a preview of Claude Managed Agents on Bedrock: a hosted agent loop with tools, permissions and audit trails kept in your own account."
excerpt: "Anthropic's agent loop now runs as a managed AWS service in preview, with IAM access and tools in your account."
date: "2026-12-11"
category: "AI News"
type: "release"
importance: 50.6
tags: ["ai-agents", "aws", "llm"]
sources:
  - name: "AWS Machine Learning Blog"
    url: "https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview"
canonicalUrl: "https://pandascodingschool.com/news/introducing-claude-managed-agents-for-amazon-bedrock-preview"
---

> **TL;DR:** Teams building Claude agents on AWS can now hand the agent loop, session state and memory to a managed service and focus on tools and goals, though it is a preview limited to select Regions.

## What Happened

Amazon Bedrock now has a preview of **Claude Managed Agents**. It takes the part of an agent that every team ends up rebuilding (calling the model, running tools safely, remembering the conversation between steps, streaming progress back) and offers it as an AWS service tuned for Claude models.

The AWS post says the preview was announced on December 1 and walks through how it works and how to set up a first agent. AWS runs the service and acts as the data processor. Your tools execute in an environment you control, and your application talks to the service with AWS credentials instead of a separate API key.

On cost, there is no separate fee for the managed agents service itself. Claude model usage is billed at normal Bedrock prices, and any AWS resources an agent uses, such as AgentCore runtime or S3, are billed at their usual rates. Two things keep billing even when no session is running: the container image stored in Amazon ECR and the logs stored in CloudWatch, until you delete them.

## How It Works

The service is built from a few pieces:

- **Agent:** the definition, made of a Claude model, a system prompt and a list of tools. Each configuration change creates a new version.
- **Environment:** where the tools execute, either an Amazon Bedrock AgentCore runtime or compute you run yourself.
- **Session:** one conversation with one agent. It keeps its own history, so you start one per task.
- **Events:** the messages exchanged with a session, including each tool call and reply. You can stream them live or list them later.
- **Tool runner:** the process inside your environment that actually executes commands and file edits. It connects out to the service, so you open no inbound ports.
- **Agent role:** the IAM identity, living in your account, under which sessions execute by default. It needs the tag `ManagedAgentsExecutionRole` set to `enabled`.

**Where tools run.** On AgentCore runtime, each session gets its own fresh container in your account. If you prefer, you can run the tool runner yourself on EC2, ECS, EKS, Lambda MicroVMs or even a laptop, which suits agents that need files or tools that only exist on that machine. In both cases the tool runner does not limit what a command can do, so scope its files, network reach and credentials to what the task truly requires.

**What agents can use.** Three kinds of tools are supported: built-in, custom and Model Context Protocol (MCP) tools. MCP tools are reached through AgentCore Gateway in your account; each call is signed using the agent's role, which removes the need to keep client secrets around. For built-in and MCP tools you pick an access mode: Auto (the default, where a Claude model reviews each call first), Always ask, Always allow or Always deny. Agents can also load skills, which are folders of instructions stored in the tool runner or in an S3 folder.

**Multiple agents and memory.** One agent can act as a coordinator and call up to 20 others, which work inside the same session. Agents on that list cannot delegate any further. A memory store holds text files that carry over between sessions, and the agent decides when to save something.

## At a Glance

| Detail | Value |
|---|---|
| Announced | December 1, 2026 (preview) |
| Status | Preview, select AWS Regions |
| Available on | Amazon Bedrock |
| Extra charge for the service | None; model and AWS resource usage billed at existing rates |
| Authentication | IAM roles with AWS Signature Version 4, no separate API key |
| Tool runner location | AgentCore runtime or compute you run |
| Coordinator fan-out | Up to 20 agents |

## Why It Matters for Builders

- **Less plumbing to maintain.** The post's central point is that the loop, sandbox and session-state code is the same for every agent and keeps needing upkeep as models change. Moving it to a managed service leaves you with the agent's instructions, its tools and what counts as a good result.
- **Familiar access control.** Callers must be IAM roles, and policies can be narrowed to individual agents or sessions. Model calls run as the session's role, so they appear in CloudTrail, and every tool call and reply is stored as a session event you can review.
- **Data stays until you remove it.** Transcripts, events and memory stores stay in place until you remove them, and stored content is encrypted at rest. You can use your own KMS key if you set it before the first agent, session or memory store in a project.
- **Safety is still your job.** Because the tool runner does not restrict commands, the scope of what an agent can touch is decided by the files, network and credentials you give its environment.
- **Check availability first.** It is a preview, offered in select Regions. The model is set with a Bedrock inference profile ID, for example `us.anthropic.claude-sonnet-5-5`, with `eu.` and `global.` variants.

To try it, the post describes a guided console setup in three steps (configure the agent, configure the session, review and create). The prerequisites are an AWS account in a supported Region, an IAM role with the required permissions, and a container image for the tool runner pushed to a private ECR repository. You can then send tasks from code using the Anthropic SDK's Bedrock client, authenticated with your AWS credentials.

## Our Take

_TODO: add your own take or a caveat (optional but recommended)._

## Sources

- [AWS Machine Learning Blog](https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview) (2026-12-11)

<sub>Summarized from the sources above. Details may change; check the original announcements. Last updated 2026-12-11.</sub>
