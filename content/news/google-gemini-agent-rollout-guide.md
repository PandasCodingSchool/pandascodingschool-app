---
title: "Google Gemini Agent Rollout: Features, Countries, and Limits"
seoTitle: "Google Gemini Agent Rollout: Countries & Date (Dec 2026)"
description: "Google's Gemini agent launched Dec 14, 2026 in the U.S., Canada, Australia and South Korea. More countries are planned next year, with no dates yet."
excerpt: "One persistent thread across Gmail, Calendar, Drive, and phone calls—plus how it differs from Google's other agents."
answer: |
  - Google began rolling out the Gemini agent, a dedicated Agent tab, on December 14, 2026.
  - It launched in four countries: Australia, Canada, South Korea and the United States, on Android, iOS, web, macOS and Windows.
  - Google says more regions are planned for next year, but no country list or dates have been published.
  - The sources do not specify separate pricing, usage caps or a developer SDK for the Agent tab.
date: "2026-12-14"
updated: "2026-12-15"
category: "AI News"
type: "release"
importance: 55.4
tags: ["ai-agents", "google-gemini", "llm", "voice-ai", "ucp"]
primaryKeyword: "Google Gemini agent"
secondaryKeywords:
  [
    "Gemini agent countries availability",
    "Gemini agent vs Gemini Live",
    "Universal Commerce Protocol UCP Gemini",
    "Google Gemini agent Google Messages connector",
    "Google Gemini agent vs Tasks and Minis",
  ]
sources:
  - name: "Google — Gemini Agent Overview"
    url: "https://gemini.google/overview/agent"
  - name: "TechCrunch — Google's new Gemini agent takes on Muse and Instinct"
    url: "https://techcrunch.com/2026/12/14/googles-new-gemini-agent-takes-on-muse-and-instinct"
canonicalUrl: "https://pandascodingschool.com/news/google-gemini-agent-rollout-guide"
faqs:
  - question: "Where is the new Google Gemini agent available?"
    answer: "TechCrunch reports that the rollout covers four initial markets—Australia, Canada, South Korea, and the United States—supporting web, macOS, Windows, iOS, and Android. Google expects to reach more regions next year, though no country list or schedule has been shared."
  - question: "What can the Google Gemini agent do across Google apps?"
    answer: "Inside the new Agent tab, it connects to Gmail, Calendar, Drive, Docs, Sheets, and the web to run multi-step tasks from a single prompt, research or monitor products, and place orders using the Universal Commerce Protocol (UCP). It can also place phone calls to businesses to check stock, ask for pricing, or book appointments, and keep running in the background when your phone is locked."
  - question: "How is Gemini agent different from Gemini Live, Minis, and Tasks?"
    answer: "Gemini agent is a persistent, single-thread workspace for multi-step background tasks across connected apps. Gemini Live is Google's real-time voice and video conversation feature (now updated across more than 70 languages on iOS and Android), while Minis are Gemini-powered avatars with email addresses and Tasks (formerly Sparks) targets work automation."
  - question: "Is there a developer API or separate subscription price for Gemini agent?"
    answer: "Neither the TechCrunch report nor the launch summary specifies separate pricing tiers, usage caps, or a public developer SDK for the consumer Agent tab. Developers should check Google's official Gemini overview page for updated plan limits and UCP integration details."
---

## TL;DR

Google is rolling out **Google Gemini agent**, a persistent single-thread Agent tab across Android, iOS, web, macOS, and Windows in four countries, connecting Workspace apps, Google Messages, voice calling, and Universal Commerce Protocol (UCP) ordering while running tasks in the background.

## What happened

On December 14, 2026, Google began rolling out its new **Google Gemini agent** alongside updates to **Gemini Live**, according to [TechCrunch](https://techcrunch.com/2026/12/14/googles-new-gemini-agent-takes-on-muse-and-instinct) and the [official Gemini Agent overview](https://gemini.google/overview/agent).

Rather than starting fresh chats for every request, the new product places users in a dedicated **Agent** tab with one continuous thread that carries context forward from earlier messages. TechCrunch compares this single-thread model to competing personal agents such as **Instinct**, **Muse**, and **OpenAI's Dot**.

The initial launch reaches four markets—**Australia, Canada, South Korea, and the United States**—supporting desktop (macOS, Windows), web, and mobile (Android, iOS), with wider geographic expansion slated for next year. Separately, Google expanded **Gemini Live** across more than 70 languages on iOS and Android with live video understanding for tasks like identifying items on screen, building shopping lists, or helping store managers update inventory.

## How does the Google Gemini agent work?

The agent combines persistent conversation memory with app connectors, background execution, and Google's newer voice models:

- **Single persistent thread:** Context carries forward in one dedicated Agent tab instead of scattered chat sessions.
- **Workspace and web connectors:** Similar to Gemini in Chrome, the agent links to **Gmail, Calendar, Drive, Docs, Sheets**, and the web so a single request can trigger multiple parallel tasks.
- **Google Messages connector (U.S., Android):** A new connector lets the agent read details from text messages, summarize conversations, and assist with drafting and sending replies.
- **Commerce and voice calling:** Using the **Universal Commerce Protocol (UCP)**—an emerging standard for agent-initiated checkout—the agent can research products, track availability, and place orders. Powered by Google's newer voice models, it can also call businesses directly to check store stock, request service pricing, or book appointments, then report back with a task summary.
- **Background execution and mid-task steering:** Users can redirect the agent while speaking, and tasks keep running even after the phone is locked, sending notifications as updates arrive.

## At a glance

| Detail | Value |
|---|---|
| Announced | December 14, 2026 |
| Last verified | December 15, 2026 |
| Availability | U.S., Canada, Australia, South Korea (more countries planned next year) |
| Platforms | Android, iOS, web, macOS, Windows |
| Connected apps | Gmail, Calendar, Drive, Docs, Sheets, web; Google Messages (Android, U.S. only) |
| Commerce protocol | Universal Commerce Protocol (UCP) |
| Companion update | Gemini Live video and task features in 70+ languages (iOS and Android) |

## How does Google Gemini agent compare to Google's other agents?

TechCrunch notes that Google's agent lineup now has substantial overlap, making it easy to confuse which product does what:

| Product | Primary focus | Where it fits |
|---|---|---|
| **Gemini agent (consumer)** | Single persistent thread, Workspace + Messages connectors, UCP ordering, phone calls, background tasks | Dedicated "Agent" tab on Android, iOS, web, macOS, Windows |
| **Gemini agent (enterprise)** | Earlier enterprise-focused rollout of Gemini agent capabilities | Enterprise environments (separate rollout) |
| **Gemini Live** | Real-time voice and live video conversation (70+ languages) | Live camera Q&A, shopping lists, store inventory updates on iOS/Android |
| **Minis** | Gemini-powered avatars with their own email addresses | Launched earlier in December 2026 |
| **Tasks (formerly Sparks)** | Automated work routines inside Gemini | Scheduled or repeatable work automation |

## Cost and limits

- **What is known:** Google is making the Agent tab available across four initial countries (Australia, Canada, South Korea, and the United States), while the Google Messages integration is restricted to Android devices in the U.S.
- **What is unknown:** The sources do not state whether voice calling, UCP checkout, or background task concurrency have daily quotas, nor whether certain capabilities require a paid Gemini plan. Specific countries and launch dates for next year's expansion are also undisclosed.

## Why it matters for builders

- **Persistent state is becoming the default UX:** Moving from disposable chat sessions to one long-running thread mirrors what developers are building with stateful frameworks—see our [LangGraph tutorial for stateful AI agents](https://pandascodingschool.com/blog/langgraph-tutorial-build-stateful-ai-agent) and our coverage of [Claude Managed Agents on Bedrock](https://pandascodingschool.com/news/claude-managed-agents-bedrock-preview-guide).
- **Asynchronous execution changes UX expectations:** Users increasingly expect agents to keep running when a screen locks and push progress notifications, rather than blocking on a synchronous HTTP response.
- **Standardized commerce protocols matter:** Adopting the **Universal Commerce Protocol (UCP)** signals that consumer agents are shifting from fragile browser scraping toward structured checkout endpoints.
- **Voice-to-real-world actions raise reliability stakes:** Letting an agent call businesses for pricing and appointments introduces new failure modes—wrong numbers, misheard quotes, or unintended bookings—that require clear human confirmation and concise audit summaries.

## Getting started

No developer SDK or API endpoint was documented in the December 14 announcement. If you are in the U.S., Canada, Australia, or South Korea, open the Gemini app on Android, iOS, web, macOS, or Windows and look for the new **Agent** tab, or review current feature details on the [official Gemini Agent overview](https://gemini.google/overview/agent).

## FAQ

### Where is the new Google Gemini agent available?

TechCrunch reports that the rollout covers four initial markets—Australia, Canada, South Korea, and the United States—supporting web, macOS, Windows, iOS, and Android. Google expects to reach more regions next year, though no country list or schedule has been shared.

### What can the Google Gemini agent do across Google apps?

Inside the new Agent tab, it connects to Gmail, Calendar, Drive, Docs, Sheets, and the web to run multi-step tasks from a single prompt, research or monitor products, and place orders using the Universal Commerce Protocol (UCP). It can also place phone calls to businesses to check stock, ask for pricing, or book appointments, and keep running in the background when your phone is locked.

### How is Gemini agent different from Gemini Live, Minis, and Tasks?

Gemini agent is a persistent, single-thread workspace for multi-step background tasks across connected apps. Gemini Live is Google's real-time voice and video conversation feature (now updated across more than 70 languages on iOS and Android), while Minis are Gemini-powered avatars with email addresses and Tasks (formerly Sparks) targets work automation.

### Is there a developer API or separate subscription price for Gemini agent?

Neither the TechCrunch report nor the launch summary specifies separate pricing tiers, usage caps, or a public developer SDK for the consumer Agent tab. Developers should check Google's official Gemini overview page for updated plan limits and UCP integration details.

## Our Take

_TODO: add your own take or a caveat._

## Sources

- [Google — Gemini Agent Overview](https://gemini.google/overview/agent) (Primary source)
- [TechCrunch — Google's new Gemini agent takes on Muse and Instinct](https://techcrunch.com/2026/12/14/googles-new-gemini-agent-takes-on-muse-and-instinct) (December 14, 2026)

<sub>Last verified December 15, 2026. Update when Google publishes global rollout dates, plan quotas, or developer UCP documentation.</sub>
