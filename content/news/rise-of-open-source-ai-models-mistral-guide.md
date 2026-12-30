---
title: "The Rise of Open-Source AI Models: Mistral 5 Nano & Flash and How to Use Them"
seoTitle: "Mistral 5 Nano & Flash: Parameters, Open Weights, License"
description: "Mistral 5 Nano (~95B, ~7B active) & Flash (~422B, 24B active) are open-weight MoE models under a modified MIT license. See sizes, hardware and API prices."
excerpt: "Mistral's 5 Nano and Flash open-weight MoE models target China's lead with 1M context and $0.21/1M input pricing."
answer: |
  - Mistral 5 Nano and Flash are open-weight Mixture-of-Experts (MoE) models released in preview on December 17, 2026.
  - Nano has about 95B total and about 7B active parameters. Flash has about 422B total and 24B active parameters.
  - License: Mistral Ecosystem Open-Weight 5, a modified MIT license. It is free for most developers, but hosting the models as a managed service or earning over roughly $1B a year needs a separate agreement.
  - Nano fits on a single Nvidia H100 or H200. Flash needs 8x H100, 4x H200 or 2x B200/B300.
date: "2026-12-17"
category: "AI News"
type: "release"
importance: 79.1
tags: ["mistral", "open-weights", "nvidia", "mixture-of-experts", "llm-api"]
sources:
  - name: "Mistral AI"
    url: "https://mistral.ai/news/mistral-5/"
  - name: "TechCrunch"
    url: "https://techcrunch.com/2026/12/17/mistral-takes-aim-at-chinas-open-ai-dominance-with-two-new-models/"
  - name: "The Next Web"
    url: "https://thenextweb.com/news/mistral-5-nano-flash-open-weight-nvidia"
  - name: "MarkTechPost"
    url: "https://www.marktechpost.com/2026/12/18/mistral-5-flash-nano-open-weight-moe/"
canonicalUrl: "https://pandascodingschool.com/news/rise-of-open-source-ai-models-mistral-guide"
faqs:
  - question: "Are Mistral 5 Nano and Flash completely free for commercial use?"
    answer: "They use the Mistral Ecosystem Open-Weight 5 (modified MIT) license, which is free for most developers and businesses. However, hosting them as a managed service or operating above roughly $1B in annual revenue requires a separate agreement."
  - question: "What hardware do I need to self-host Mistral 5 Nano?"
    answer: "Mistral 5 Nano (~95B total, ~7B active) fits on a single Nvidia H100 or H200 GPU. Mistral 5 Flash (~422B total, 24B active) requires 8x H100, 4x H200, or 2x B200/B300 GPUs."
---

## TL;DR

On December 17, 2026, Mistral released previews of two open-weight Mixture-of-Experts (MoE) models: **Mistral 5 Nano** (~95B total, ~7B active parameters) and **Mistral 5 Flash** (~422B total, 24B active parameters). Both support text and image inputs with a reported 1-million-token context window and were pre-trained jointly with Nvidia. Nano fits on a single H100 GPU, Flash is priced at `$0.21` per million input tokens, and independent verification of Mistral's benchmark claims is still pending.

## What happened

Open-weight AI has shifted from a research curiosity to a primary battleground against proprietary APIs, with DeepSeek, Moonshot, and Alibaba setting the pace. Mistral's December 17 preview release of **Mistral 5 Nano** and **Mistral 5 Flash** is its direct response—arriving just days after Mistral secured roughly `€229M` (`~$250M`) in debt financing for French data centers.

Both models use a **Mixture-of-Experts (MoE)** architecture so only a fraction of parameters activate per token, keeping inference fast and affordable:

- **Mistral 5 Nano** (`~95B` total, `~7B` active — some launch reports note `6.7B`): Designed for high-volume, low-latency tasks like document analysis; fits on a single Nvidia H100 or H200 GPU.
- **Mistral 5 Flash** (`~422B` total, `24B` active): Built for complex reasoning, agentic coding, finance, and cyber defense; requires cluster-scale hardware (`8x H100`, `4x H200`, or `2x B200/B300`).

Mistral pre-trained both models jointly with Nvidia's Nemotron team on Nvidia's DSX AI Factory platform, while handling post-training independently. On Mistral-reported benchmarks, Flash scores `40.4` on the Artificial Analysis Intelligence Index (close to DeepSeek V4.1 Flash at `40.6`, ahead of Amazon's Ergo, though behind Moonshot's Kimi K3.1 Pro), and Nano ties the top open-model score on Artificial Analysis's cyber index. Because these are preview releases, external verification and safety red-teaming (expected in January) have not yet landed.

## At a glance

| Detail | Mistral 5 Nano | Mistral 5 Flash |
| --- | --- | --- |
| **Total / active parameters** | ~95B / ~7B | ~422B / 24B |
| **Best for** | High-volume, low-latency work | Reasoning, agentic coding, cyber defense |
| **API price (input / output per 1M)** | $0.105 / $0.30 | $0.21 / $0.60 |
| **Self-hosting hardware** | 1x H100 or H200 | 8x H100, 4x H200, or 2x B200/B300 |
| **API model ID** | `mistral-5-nano` | `mistral-5-flash` |
| **Status** | Preview | Preview |

## Why it matters for builders

- **Aggressive API economics:** At `$0.21` input / `$0.60` output per million tokens, Flash undercuts competing models like Amazon Ergo (`$1` / `$3`), while Nano is half of Flash (`$0.105` / `$0.30`). For agent loops and document pipelines making thousands of calls, token cost compounds fast.
- **Single-GPU self-hosting:** Renting a single H100 or H200 by the hour is accessible for startups and teams needing private inference, making Nano practical to host yourself.
- **Read the license carefully:** Both models ship under **Mistral Ecosystem Open-Weight 5**, a modified MIT license. It is free for most developers, but organizations hosting the models as a service or generating over roughly `$1B` in annual revenue require a separate commercial agreement.

## How to use open-source AI models in your stack

### 1. Call via the Mistral API (fastest start)

Create an API key on the Mistral platform (or route through OpenRouter) and target `mistral-5-nano` or `mistral-5-flash`:

```bash
curl https://api.mistral.ai/v1/chat/completions \
  -H "Authorization: Bearer $MISTRAL_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "mistral-5-nano",
    "messages": [{"role": "user", "content": "Summarize this changelog in 3 bullets: ..."}]
  }'
```

### 2. Self-host with Hugging Face and vLLM

Download the weights from Hugging Face and serve them behind an OpenAI-compatible **vLLM** endpoint. Check Mistral's model cards for preview-specific build notes, and use their recommended sampling defaults (`temperature: 1.0`, `top_p: 1.0`).

### 3. Benchmark on your own prompts

Before migrating production traffic, run a 20-to-50 prompt evaluation suite from your actual workload—especially while these models remain in preview.

## Our Take

This release is less about topping every leaderboard and more about **price-to-performance and deployment control**. Flash still trails Kimi K3.1 Pro on the headline Intelligence Index and lags DeepSeek on some early coding-agent reports, so treat benchmark parity claims as something to verify yourself. Still, combining small active-parameter MoE efficiency, `$0.105–$0.21` API pricing, and single-H100 self-hosting makes **Mistral 5 Nano** immediately worth testing this week.

## FAQ

**Are Mistral 5 Nano and Flash completely free for commercial use?**
They use the **Mistral Ecosystem Open-Weight 5** (modified MIT) license, which is free for most developers and businesses. However, hosting them as a managed service or operating above roughly `$1B` in annual revenue requires a separate agreement.

**What hardware do I need to self-host Mistral 5 Nano?**
Mistral 5 Nano (`~95B` total, `~7B` active) fits on a single Nvidia H100 or H200 GPU. Mistral 5 Flash (`~422B` total, `24B` active) requires `8x H100`, `4x H200`, or `2x B200/B300` GPUs.

## Sources

- [Mistral AI](https://mistral.ai/news/mistral-5/) (2026-12-17)
- [TechCrunch](https://techcrunch.com/2026/12/17/mistral-takes-aim-at-chinas-open-ai-dominance-with-two-new-models/) (2026-12-17)
- [The Next Web](https://thenextweb.com/news/mistral-5-nano-flash-open-weight-nvidia) (2026-12-17)
- [MarkTechPost](https://www.marktechpost.com/2026/12/18/mistral-5-flash-nano-open-weight-moe/) (2026-12-18)
