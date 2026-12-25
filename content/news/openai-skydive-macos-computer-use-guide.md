---
title: "OpenAI Skydive: Real-Time Mac Computer Use, Limits & Speed"
seoTitle: "OpenAI Skydive Usage Limits: Weekly Hours by Plan"
description: "OpenAI Skydive shares your ChatGPT and Codex weekly limit: 5 hrs on Pro 100, 10 on Pro 200, 25 on Pro 500 (2.7 on Fastest), 5 on Business Premium."
excerpt: "OpenAI replaces screenshot loops with live desktop video on macOS—here are the OSWorld speeds, plans, and limits."
answer: |
  - Skydive has no separate add-on fee. It draws from your shared ChatGPT and Codex weekly usage allowance while it is listening or acting.
  - Maximum weekly Skydive time if you spend your whole allowance on it: Pro 100 (Default) 5 hours, Pro 200 (Default) 10 hours, Pro 500 (Default) 25 hours, Pro 500 (Fastest) 2.7 hours, Business Premium (Default) 5 hours.
  - It runs in the ChatGPT desktop app for macOS for Pro users outside the EEA, UK and Switzerland, and for Business Premium users worldwide.
date: "2026-12-14"
updated: "2026-12-16"
category: "AI News"
type: "tool"
importance: 71.5
tags: ["ai-agents", "openai", "computer-use", "macos", "voice-ai"]
primaryKeyword: "OpenAI Skydive"
secondaryKeywords:
  [
    "OpenAI Skydive macOS availability",
    "OpenAI Skydive weekly usage limits",
    "Skydive vs ChatGPT computer use",
    "OpenAI Skydive OSWorld 2.1 benchmark",
    "OpenAI Skydive developer API",
  ]
sources:
  - name: "OpenAI News — Meet Skydive"
    url: "https://openai.com/index/meet-skydive"
  - name: "TechCrunch — OpenAI's Skydive offers high-speed voice-controlled computer use"
    url: "https://techcrunch.com/2026/12/14/openais-skydive-offers-high-speed-voice-controlled-computer-use"
  - name: "The Register — OpenAI Skydive aims to get you jumping into agentic PC ops"
    url: "https://theregister.com/ai-and-ml/2026/12/15/pack-a-parachute-openai-skydive-aims-to-get-you-jumping-into-agentic-pc-ops/5316574"
canonicalUrl: "https://pandascodingschool.com/news/openai-skydive-macos-computer-use-guide"
faqs:
  - question: "Who can use OpenAI Skydive right now?"
    answer: "OpenAI is rolling out Skydive in the ChatGPT desktop app for macOS to ChatGPT Pro subscribers outside the European Economic Area, the United Kingdom, and Switzerland, and to ChatGPT Business Premium users globally. Windows support and Pro access in those European regions are planned, with no release date announced."
  - question: "How much faster is OpenAI Skydive than earlier ChatGPT computer use?"
    answer: "OpenAI reports action response times that are 17× faster on the Default tier and 26× faster on the Fastest tier compared to GPT-6.1 Terra in existing ChatGPT computer use. On the OSWorld 2.1 desktop benchmark, Skydive averaged around 2 minutes per task versus 11 minutes previously, with similar task accuracy."
  - question: "Does OpenAI Skydive have a developer API or SDK?"
    answer: "No. Skydive is currently packaged strictly as an end-user feature inside the ChatGPT macOS desktop client, sharing weekly usage allowances with ChatGPT and Codex. OpenAI has not announced a standalone Skydive API."
  - question: "Does OpenAI store screenshots or audio from Skydive sessions?"
    answer: "OpenAI states that images, desktop video, and microphone audio from the Skydive app are never stored or retained. However, if real-time safety checks flag a concern, OpenAI may retain a prompt or speech transcript, a text-based summary of on-screen content, and a record of Skydive's actions."
---

## TL;DR

**OpenAI Skydive** is a real-time desktop computer-use interface inside the ChatGPT macOS app that replaces slow screenshot loops with live desktop video and voice streaming, cutting OSWorld 2.1 task times from 11 minutes to roughly 2 minutes for eligible Pro and Business Premium users.

## What happened

On December 14, 2026, OpenAI launched **OpenAI Skydive**, a voice- and text-controlled computer-use interface built directly into the ChatGPT desktop app for macOS, according to [OpenAI's official announcement](https://openai.com/index/meet-skydive) and coverage from [TechCrunch](https://techcrunch.com/2026/12/14/openais-skydive-offers-high-speed-voice-controlled-computer-use) and [The Register](https://theregister.com/ai-and-ml/2026/12/15/pack-a-parachute-openai-skydive-aims-to-get-you-jumping-into-agentic-pc-ops/5316574).

Powered by computer-use improvements from the **GPT-6** model family, Skydive watches a user's screen continuously and operates native desktop apps by moving the cursor, clicking, and typing. Users can switch between voice and typed commands inside the same session, steer the agent mid-task, and see on-screen annotations or visual callouts overlaid directly on top of applications.

The rollout starts on macOS for **ChatGPT Pro** subscribers outside the European Economic Area (EEA), the United Kingdom, and Switzerland, as well as **ChatGPT Business Premium** users worldwide. OpenAI says Windows support and Pro availability in those European regions are coming later, without giving dates.

## How does OpenAI Skydive work?

Earlier computer-use agents relied on a stop-and-go cycle: capture a static screenshot, wait for model inference, emit a click or keystroke, and request another screenshot to verify what changed. OpenAI rebuilt both the client connector and its inference stack to remove that bottleneck:

- **Continuous desktop video stream:** Instead of discrete screenshots, Skydive feeds a live video stream of the entire desktop to the model so it can observe UI changes even while actions are still executing.
- **Direct audio-token streaming:** Spoken instructions stream straight into the model as audio tokens, letting Skydive begin the first step of a workflow before a user finishes speaking.
- **Interactive screen overlays:** Beyond clicking and typing, Skydive can draw visuals, highlight UI targets, or show customizable text responses directly over active apps—useful for guided software walkthroughs.
- **Real-time safety and human override:** A parallel safeguard layer inspects planned actions and responses before they execute. Moving the physical mouse immediately overrides the agent, pressing `Escape` twice or clicking Stop ends the session, and Skydive pauses for user review before sensitive actions such as sending messages or permanently deleting files.

## At a glance

| Detail | Value |
|---|---|
| Announced | December 14, 2026 |
| Last verified | December 16, 2026 |
| Status | Rolling out now |
| Platform | ChatGPT desktop app for macOS (Windows planned; no Linux date) |
| Eligible plans | ChatGPT Pro (outside EEA, UK, Switzerland) and Business Premium (global) |
| Model family | GPT-6 family (benchmarked against GPT-6.1 Terra) |
| Action latency | 17× faster (Default) / 26× faster (Fastest) vs. prior ChatGPT computer use |
| OSWorld 2.1 speed | ~2 min/task vs. 11 min previously (over 5× faster; median human: 1.6 hours) |
| Media retention | Screen video/images and mic audio not stored; text logs/summaries retained only if safety flags trigger |

## How does OpenAI Skydive compare to earlier computer use?

OpenAI benchmarked Skydive directly against its previous ChatGPT computer-use implementation using the same underlying model (**GPT-6.1 Terra**) on **OSWorld 2.1**, a benchmark for completing multi-step tasks in real desktop software:

| Dimension | Existing ChatGPT computer use | OpenAI Skydive (Default) | OpenAI Skydive (Fastest) |
|---|---|---|---|
| Screen input | Turn-by-turn screenshots | Continuous live desktop video | Continuous live desktop video |
| Voice input | Turn-by-turn | Direct audio-token stream | Direct audio-token stream |
| Action response speed | Baseline (GPT-6.1 Terra Fast) | 17× faster | 26× faster |
| OSWorld 2.1 time per task | ~11 minutes | ~2 minutes (over 5× faster) | Not separately broken out |
| OSWorld 2.1 accuracy | Baseline | Similar to baseline | Similar to baseline |
| Plan access | Existing ChatGPT tiers | Pro 100/200/500, Business Premium | Pro 500 only |

Unlike consumer cloud-connector agents such as [Google's new Gemini agent](https://pandascodingschool.com/news/google-gemini-agent-rollout-guide)—which relies on API integrations into Gmail, Drive, and UCP checkout—Skydive acts directly on the local desktop GUI, making it usable with legacy or desktop-only tools that expose no API.

## Cost and limits

Skydive does not carry a separate add-on fee, but it draws from your existing shared **ChatGPT and Codex** weekly usage allowance whenever it is actively listening or taking actions. OpenAI published the following maximum weekly hours if you spend your entire allowance on Skydive:

| Plan | Speed tier | Max weekly Skydive allowance |
|---|---|---|
| ChatGPT Pro 100 | Default | 5 hours/week |
| ChatGPT Pro 200 | Default | 10 hours/week |
| ChatGPT Pro 500 | Default | 25 hours/week |
| ChatGPT Pro 500 | Fastest | 2.7 hours/week |
| Business Premium | Default | 5 hours/week |

**What is unknown or limited:**

- **No standalone developer API:** There is no public Skydive API or programmatic SDK for integrating its live video-streaming desktop loop into custom apps.
- **Exact benchmark accuracy omitted:** OpenAI describes OSWorld 2.1 accuracy as "similar" to GPT-6.1 Terra in existing computer use rather than publishing exact pass rates in the blog post (referring readers to the GPT-6.1 Terra system card appendix).
- **Real-world app bottlenecks:** Slow web pages, heavy preview renders, and application rate limits still cap end-to-end execution speed.
- **Missing platforms and regions:** No release dates were given for Windows, Linux, or Pro users in the EEA, UK, and Switzerland.

## Why it matters for builders

- **Streaming video beats polling screenshots:** Moving from request-response screenshot loops to continuous video and audio streams solves the latency wall that made earlier GUI agents painful to watch. Expect streaming multimodal perception to become the baseline architecture for desktop agents.
- **Shared quotas force workflow trade-offs:** Because Skydive shares weekly limits with **Codex**—and the Fastest tier burns through a Pro 500 weekly budget in just 2.7 hours—developers will need to reserve high-speed GUI automation for tasks where CLI tools or APIs do not exist.
- **Safety layers must run inline, not post-hoc:** When an agent clicks and types 17× to 26× faster, human eyeballs alone cannot catch bad actions in time. Inline pre-action checks, physical mouse-takeover priority, and mandatory pauses before destructive actions (deleting files, sending messages) are now minimum design requirements—patterns worth applying whether you build on [Claude Managed Agents on Bedrock](https://pandascodingschool.com/news/claude-managed-agents-bedrock-preview-guide) or custom graphs from our [LangGraph stateful AI agent tutorial](https://pandascodingschool.com/blog/langgraph-tutorial-build-stateful-ai-agent).
- **On-screen overlays unlock interactive teaching UX:** Drawing annotations directly on top of third-party software turns an agent from a black-box macro runner into a live tutor, a pattern developer-tool makers can borrow for onboarding and debugging.

## Getting started

There is no API key or CLI package to install. To try Skydive on macOS with an eligible ChatGPT Pro (outside the EEA, UK, and Switzerland) or Business Premium plan:

1. Update the **ChatGPT desktop app for macOS** to the latest version.
2. Click the new **Skydive icon** in the bottom-left corner of the ChatGPT window (to the right of your profile) to start your first session.
3. Thereafter, launch Skydive from the ChatGPT app, your macOS dock, or your configured keyboard shortcut, and adjust cursor speed in settings if you want to follow each click closely.

For full safety and evaluation notes, check the [OpenAI Skydive announcement](https://openai.com/index/meet-skydive) and the Skydive appendix in the GPT-6.1 Terra system card.

## FAQ

### Who can use OpenAI Skydive right now?

OpenAI is rolling out Skydive in the ChatGPT desktop app for macOS to ChatGPT Pro subscribers outside the European Economic Area, the United Kingdom, and Switzerland, and to ChatGPT Business Premium users globally. Windows support and Pro access in those European regions are planned, with no release date announced.

### How much faster is OpenAI Skydive than earlier ChatGPT computer use?

OpenAI reports action response times that are 17× faster on the Default tier and 26× faster on the Fastest tier compared to GPT-6.1 Terra in existing ChatGPT computer use. On the OSWorld 2.1 desktop benchmark, Skydive averaged around 2 minutes per task versus 11 minutes previously, with similar task accuracy.

### Does OpenAI Skydive have a developer API or SDK?

No. Skydive is currently packaged strictly as an end-user feature inside the ChatGPT macOS desktop client, sharing weekly usage allowances with ChatGPT and Codex. OpenAI has not announced a standalone Skydive API.

### Does OpenAI store screenshots or audio from Skydive sessions?

OpenAI states that images, desktop video, and microphone audio from the Skydive app are never stored or retained. However, if real-time safety checks flag a concern, OpenAI may retain a prompt or speech transcript, a text-based summary of on-screen content, and a record of Skydive's actions.

## Our Take

Moving desktop agents from discrete screenshot polling to continuous video and audio streaming is the right architectural shift—cutting OSWorld 2.1 task times from 11 minutes to roughly 2 minutes finally makes live supervision practical instead of painful to watch.

That said, Skydive is still an end-user macOS feature rather than a developer automation primitive. Because it has no public API, excludes Pro users in the EEA, UK, and Switzerland at launch, and draws from the same weekly quota as Codex (down to 2.7 hours per week on Pro 500 Fastest), most engineering teams should save GUI clicks for legacy software with no CLI or API and wait to see whether OpenAI brings this streaming loop into the Developer API.

## Sources

- [OpenAI News — Meet Skydive](https://openai.com/index/meet-skydive) (2026-12-14)
- [TechCrunch — OpenAI's Skydive offers high-speed voice-controlled computer use](https://techcrunch.com/2026/12/14/openais-skydive-offers-high-speed-voice-controlled-computer-use) (2026-12-14)
- [The Register — OpenAI Skydive aims to get you jumping into agentic PC ops](https://theregister.com/ai-and-ml/2026/12/15/pack-a-parachute-openai-skydive-aims-to-get-you-jumping-into-agentic-pc-ops/5316574) (2026-12-15)
