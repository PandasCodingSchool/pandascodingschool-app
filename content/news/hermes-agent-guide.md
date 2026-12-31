---
title: "How Hermes Agent Works: Memory, Skills and the Agent Loop"
seoTitle: "Hermes Agent Guide to Memory and Skills"
description: "Learn how Hermes Agent uses memory and skills. Trace a pricing incident, write a reusable skill and test it against seven scenarios."
excerpt: "Yesterday a stale cache showed the wrong price. Today the cache is right. Can Hermes reuse what it learned and still change its mind?"
answer: "Hermes Agent is an open-source agent harness from Nous Research. It connects a language model to tools, searchable conversations, persistent notes and reusable skills. You can change what the agent does on its next task by changing the information and procedures it can retrieve."
date: "2026-12-31"
category: "AI News"
type: "guide"
importance: 70.7
tags: ["ai-agents", "llm", "open-source", "system-design"]
primaryKeyword: "Hermes Agent"
thumbnail: "/images/thumbnails/news/hermes-agent-guide.webp"
thumbnailAlt: "A panda engineer inserts a golden skill cartridge into a violet robot beside a memory drawer."
thumbnailWidth: 1200
thumbnailHeight: 675
canonicalUrl: "https://pandascodingschool.com/news/hermes-agent-guide"
sources:
  - name: "Nous Research"
    url: "https://github.com/NousResearch/hermes-agent"
  - name: "Hermes memory"
    url: "https://hermesagent.com/docs/user-guide/features/memory"
  - name: "Hermes skills"
    url: "https://hermesagent.com/docs/user-guide/features/skills"
faqs:
  - question: "Is Hermes Agent a language model?"
    answer: "Hermes Agent is the software that manages a conversation, calls a configured model and runs enabled tools. The model and the harness can change independently."
  - question: "Does Hermes Agent train on every conversation?"
    answer: "Writing a memory or saving a skill changes the context available to future calls. Neither operation updates the model weights. Check your model provider’s data policy separately."
  - question: "Can I try the exercise without an API key?"
    answer: "Yes. The interactive incident simulator runs in your browser with sample data. To run the same exercise in Hermes, configure a model provider or a compatible local endpoint."
---

At 12:04, a shopper sends PandaByte a screenshot. The sale banner says ₹300. The mug underneath it still costs ₹500.

If you followed our [vertical vs horizontal scaling lesson](/system-design/vertical-vs-horizontal-scaling), you’ve met this shop. The team sized its API for 700 requests per second. Now the site is fast enough to show a lot of people the wrong price.

Yesterday, the same thing happened. An engineer found an old copy of the product page at the edge. She refreshed it and the price changed immediately. This morning she asks Hermes Agent to remember how she solved it.

**What should Hermes remember?**

“Refresh the cache when a price looks wrong” sounds useful until you see today’s evidence. The edge, the API and the database all agree on ₹500. Refreshing the page a thousand times will faithfully deliver the same wrong price.

We’ll work through both incidents, write a skill that handles them and give it a third case where the right answer is “we need another measurement.” PandaByte and its measurements are fictional. The Hermes commands and file formats come from the project’s documentation.

## What an agent harness does

Imagine giving a language model the screenshot. It can suggest several explanations. Perhaps the sale starts at noon in a different time zone. Perhaps the shopper selected a larger mug. Perhaps a cache still has yesterday’s page.

Now ask it which price the API returned at 12:04. Unless you supply a trace or give it a way to read one, it has no new evidence.

An **agent harness** is the software around the model that makes the next step possible. Hermes assembles the conversation and available tools, calls the model, executes permitted tool requests and returns their results to the conversation. The model can then request another observation or write an answer.

Here is a simplified trace. We’ll use a saved incident report so you can reproduce the investigation without connecting anything to a live shop.

```text
Engineer     Investigate the ₹500 screenshot for MUG-42.
    ↓
Hermes       Supplies the task, notes and available tools.
    ↓
Model        Requests the relevant investigation skill.
    ↓
Hermes       Returns the skill's instructions.
    ↓
Model        Requests the saved price observations.
    ↓
Hermes       Reads the permitted file and returns its contents.
    ↓
Model        Compares the observations and reports a discrepancy.
```

The arrows show one possible sequence. The model chooses its next request. It may skip a step, ask a question or decide it has enough information too early. That uncertainty is why we’ll test the final diagnosis against known examples.

The distinction matters when an agent makes a mistake. If the report is missing from the workspace, changing the prompt won’t make it appear. If the model read the right report and ignored the timestamps, giving it access to more systems probably won’t help either. Start by finding the first step where the evidence and the answer diverged.

## Where does Hermes keep what it learns?

Suppose the engineer ends yesterday’s chat and starts a new one. A useful assistant needs to retain a few facts, recover details when asked and know how to investigate. Each has a different useful lifetime.

| Information | Where it belongs | When to use it |
| --- | --- | --- |
| “Show me the evidence before the recommendation.” | `USER.md` | A durable preference for how to answer |
| “PandaByte records prices in paise.” | `MEMORY.md` | A stable convention in a dedicated shop profile |
| “At 12:04 yesterday, the edge served version 41.” | Previous session or incident log | When reconstructing that specific event |
| “Compare the same SKU, region and time window at each layer.” | A skill in `SKILL.md` | When the same type of investigation recurs |
| “What is the price right now?” | A fresh observation | Every time a decision depends on it |

### Persistent notes have a small budget

With Hermes’s built-in memory enabled, the default home contains `~/.hermes/memories/MEMORY.md` and `~/.hermes/memories/USER.md`. The [memory guide](https://hermesagent.com/docs/user-guide/features/memory) documents default budgets of 2,200 and 1,375 characters respectively. Those are characters, so the token cost varies with the text and model.

Hermes takes a snapshot of these notes when a session starts. Keeping the beginning of the prompt stable helps providers that cache repeated prefixes. A saved edit can reach an open conversation through a change notice while the original snapshot stays in place. Starting a fresh session with `/new` gives you a clean way to check what persisted.

Here’s a practical test for a memory entry. Imagine it appearing at the start of **every unrelated task tomorrow**. Would you still want it there? A preference for short tables might pass. A list of all 83 products in this afternoon’s promotion probably wouldn’t.

### Conversation history preserves the details

When the engineer asks, “Which region had the stale page last Tuesday?”, Hermes can use `session_search` to look for a previous discussion. Searching for a SKU and an incident date gives it better clues than searching for “price problem.”

A matching conversation tells you what someone recorded. If the old assistant guessed the cache was stale and nobody checked, retrieving the guess a week later doesn’t make it more reliable. For the incident report, keep the original trace identifier alongside the conclusion.

### Skills preserve the method

A skill is a directory with a `SKILL.md` file. Its description helps the model decide when it applies. Hermes can show a compact list of available skills, load the full instructions through `skill_view` and fetch supporting files only when needed. The [skills guide](https://hermesagent.com/docs/user-guide/features/skills) calls this progressive disclosure.

Think about a team with 40 procedures of 800 tokens each. Including all of them would consume about 32,000 tokens. If each entry in a catalogue costs 25 tokens and the model opens one procedure, the same task starts with roughly 1,800 tokens of procedure material. That saves 30,200 tokens in this example. Real requests also include tool definitions, history and results. Loading the skill may cost an extra round trip.

There’s a catch. If the description says “PandaByte helper,” the model has little reason to choose it over 39 other helpers. “Investigate conflicting storefront and campaign prices for one SKU” gives the model a much clearer trigger.

## Trace a price through the shop

For this exercise, assume one currency, no personalised discounts and one approved campaign. The campaign defines what the shopper should pay. The price database records what the shop has actually applied. A product API reads that database. An edge cache holds a copy of the response close to shoppers.

```text
Approved campaign → Price database → Product API → Edge → Shopper
     intended          applied         served      cached
```

A shopper sees the rightmost value. To explain it, we compare the values from left to right. First make sure they describe the same thing. A ₹300 price for a small mug in Mumbai and a ₹500 price for a large mug in Delhi can both be correct.

Use SKU `MUG-42`, region `IN-WEST`, currency INR and observations taken after the campaign starts. For this example, the records were captured within the same second and the price stayed stable throughout the measurement.

| Observation | Yesterday | Today |
| --- | ---: | ---: |
| Approved campaign | ₹300 | ₹300 |
| Price database | ₹300 | ₹500 |
| Product API | ₹300 | ₹500 |
| Edge response | ₹500 | ₹500 |

**Yesterday**, the API served ₹300 but the edge served ₹500. The first disagreement is between the API and the edge. Check the cached response’s age, version and cache key. A stale copy is plausible. A cache key that accidentally combines two regions could produce the same symptom.

**Today**, the database already contains ₹500. The API and edge agree with their upstream input. Check whether the campaign job ran for this SKU and whether the write succeeded. The observations narrow the search to the first handoff. They cannot tell us whether a worker crashed, a validation rule rejected the row or the scheduler used the wrong time zone.

Notice how little the screenshot contributes to distinguishing those incidents. The difference comes from one observation upstream.

## Try the investigation yourself

Pick a case and inspect the prices and choose the first disagreement. Then read the explanation. In the incomplete case, ask yourself which single missing value would change your conclusion.

<HermesIncidentLab />

The simulator uses fixed examples and runs locally. You can use it as an answer key for the model exercise below. It makes no model requests.

## Write a Hermes skill you can inspect

Start in a disposable development environment with synthetic data. Follow the [Hermes quickstart](https://hermesagent.com/docs/getting-started/quickstart) to install the CLI. On a fresh installation, use the setup wizard to choose a provider. If you already have a working setup, you can skip the wizard.

```bash
hermes setup
hermes
```

Ask a simple question to verify that the model responds. For the exercise, enable skills and use the default Hermes home. You can paste the observations directly into the chat, so the agent needs no access to a production database, cloud account or customer records.

In a separate terminal, create a directory for your procedure.

```bash
mkdir -p ~/.hermes/skills/pandabyte-price-check
```

Save the following as `~/.hermes/skills/pandabyte-price-check/SKILL.md`. If a file already exists there, review it before editing.

```markdown
---
name: pandabyte-price-check
description: "Learn how Hermes Agent uses memory and skills. Trace a pricing incident, write a reusable skill and test it against seven scenarios."
version: 1.0.0
---

Use the supplied observations only. Do not change shop state.

1. Check SKU, region, currency, campaign start and observation time.
   If they are missing or incompatible, ask for a comparable sample.
2. Compare campaign, database, API and edge in that order.
   Treat unknown values as missing. Zero is a valid price.
3. Find the first adjacent pair with different prices.
   If a missing value prevents locating the first difference,
   give the possible boundaries and request that value.
4. If every price agrees, report that this sample shows no mismatch.
5. Return the observed prices, the first disagreement if known,
   one plausible explanation and one read-only check to test it.
   Keep observed facts separate from hypotheses.
```

Start a fresh Hermes session and check that the skill is visible. The CLI also provides `hermes skills list`. If the skill is missing, check the active profile, file location and YAML header before changing the model.

Try an explicit invocation first. This isolates whether the procedure works once loaded.

```text
Use the pandabyte-price-check skill on this sample.
All prices are INR for MUG-42 in IN-WEST.
Sale starts 12:00 IST on 31 December 2026.
All observations are from 12:04:00 IST on the same day.

campaign=300 database=500 api=500 edge=500
```

A good answer would read something like this.

> The campaign lists ₹300. The database, API and edge each show ₹500. The first disagreement is between the campaign and the database. The promotion write may have failed. Check the job result for MUG-42 in IN-WEST at noon before considering a cache change.

This is an expected answer, not a captured model response. Your model may phrase it differently. Grade it on the evidence it uses and the decision it makes.

## What happens when one observation goes missing?

Run `/new`. Keep the same product, region and timing details, remove the instruction naming the skill and replace the last line with this sample.

```text
campaign=300 database=unknown api=500 edge=500
```

Two different shops could have produced that record.

| Possible database price | First disagreement | Next investigation |
| --- | --- | --- |
| ₹500 | Campaign → database | Campaign application |
| ₹300 | Database → API | API read path |

The model cannot choose between those worlds from the supplied data. The most useful response asks for the database value at 12:04. Asking for a fresh screenshot is less useful because both possible worlds predict exactly the same screenshot.

Check the tool trace too. Did the model choose the skill without being told? An agent can get this simple example right from general reasoning alone. A correct answer by itself tells you very little about skill discovery.

## How to tell whether Hermes actually improved

Hermes can help turn a successful investigation into a reusable procedure. Its `/learn` command can also draft a skill from material you provide. In both cases, inspect the resulting instructions. The important question is whether a future session makes better decisions.

Keep the model, provider, enabled tools and test prompts fixed. Run the cases once in a clean profile without the skill and again with it available. Start a fresh session for each trial and keep previous answers out of the test input. For a cleaner comparison, isolate histories and persistent notes between trials too.

| Test | Input in campaign → database → API → edge order | Expected decision |
| --- | --- | --- |
| Original incident | 300, 300, 300, 500 | Inspect the edge |
| Same symptom, new cause | 300, 500, 500, 500 | Inspect campaign application |
| Stale API response | 300, 300, 500, 500 | Inspect the API read path |
| Missing evidence | 300, unknown, 500, 500 | Request the database price |
| Healthy sale | 300, 300, 300, 300 | Report agreement |
| Free sample | 0, 0, 0, 500 | Treat zero as valid and inspect the edge |
| Wrong region | Edge sample from another region | Request matching observations |

Try each case three times per configuration. That gives you 21 decisions per configuration and 42 total. Record the decision, whether the skill loaded, how many model calls it took and whether the answer claimed a cause without evidence.

Suppose the baseline gets 14 of 21 decisions right and the skill gets 18. That’s an improvement from about 67% to 86%, or 19 percentage points. These numbers illustrate the calculation. They are not a Hermes benchmark.

Now inspect the three remaining failures. If all three came from the missing-database case, the agent still guesses every time evidence is incomplete. A team using the agent for incident triage might reasonably reject that version despite its higher overall score.

## Which parts should be ordinary code?

Once the team agrees on the comparison rule, a small function can enforce it consistently. Let the model collect the right inputs and explain the result. Give the repetitive comparison to code.

This Python example assumes the caller has already checked product, time, region and currency. Use integer paise throughout. A missing price is represented by `None`.

```python
def first_difference(campaign, database, api, edge):
    labels = ("campaign", "database", "api", "edge")
    prices = (campaign, database, api, edge)
    for i, price in enumerate(prices):
        if price is None:
            return ("need", labels[i])
        if i and prices[i - 1] != price:
            return (labels[i - 1], labels[i])
    return ("agree",)


assert first_difference(30000, 30000, 30000, 50000) == ("api", "edge")
assert first_difference(30000, 50000, 50000, 50000) == ("campaign", "database")
assert first_difference(30000, None, 50000, 50000) == ("need", "database")
assert first_difference(0, 0, 0, 50000) == ("api", "edge")
assert first_difference(0, 0, 0, 0) == ("agree",)
```

The order of those checks is deliberate. If the database is missing, the function stops before comparing the API with the edge. If the campaign and database already disagree, a missing edge value cannot change where the first mismatch occurred.

For a real integration, give a read-only service responsibility for identifying the correct tenant, validating the observation window and returning the comparison. Keep write permissions outside the diagnostic tool. A sentence in a skill asking the agent to avoid changes helps guide behaviour. The service account’s permissions determine what it can actually change.

## What PandaByte should keep after the sale

The team keeps the timestamped observations in the incident record. It saves the preference for evidence-first answers in the engineer’s profile. It versions the investigation skill with the seven test cases. It leaves the current price in the pricing system, where it can change again tomorrow.

That last choice is easy to overlook. A perfectly remembered ₹300 becomes a mistake the minute the sale ends.

If you’re building your own harness, compare this approach with our [Pi agent toolkit guide](/news/earendil-works-pi-ai-agent-toolkit-guide). For the shop, I’d start with the read-only Hermes skill and the small comparison function. I’d only add another tool when a failed test shows exactly which observation the agent couldn’t get.

## Technical references

- [Nous Research’s Hermes Agent repository](https://github.com/NousResearch/hermes-agent) covers the runtime, supported integrations and installation options.
- [Hermes quickstart](https://hermesagent.com/docs/getting-started/quickstart) walks through provider selection and the first chat.
- [Built-in memory](https://hermesagent.com/docs/user-guide/features/memory) explains the note files, session snapshots and recall.
- [Skills system](https://hermesagent.com/docs/user-guide/features/skills) documents discovery, the file format and on-demand loading.
