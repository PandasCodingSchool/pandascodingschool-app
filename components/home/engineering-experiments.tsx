"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Play, Terminal } from "lucide-react";
import type { Challenge } from "@/types";

const EXPERIMENTS = [
  {
    id: "rag",
    label: "rag-chunker.ts",
    title: "Overlap Chunking for RAG",
    cmd: "npx tsx rag-chunker.ts --overlap=64",
    code: `export function chunkText(text: string, size = 400, overlap = 64) {
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += size - overlap) {
    chunks.push(text.slice(i, i + size));
  }
  return chunks;
}`,
    output: "✓ 4 chunks indexed • 0 context drops • 1.8ms",
  },
  {
    id: "agent",
    label: "agent-guard.py",
    title: "Bounded Autonomous Tool Loop",
    cmd: "python agent_guard.py --max-steps=5",
    code: `def run_agent_step(state, tools, max_steps=5):
    for step in range(max_steps):
        action = plan_next(state)
        if action.done:
            return action.result
        state = tools.execute(action)
    raise RuntimeError("Step budget exceeded")`,
    output: "✓ Converged in 3 steps • 0 infinite loops • verified",
  },
  {
    id: "rate",
    label: "rate-limiter.js",
    title: "Sliding Window Limiter",
    cmd: "node --test rate-limiter.test.js",
    code: `function createRateLimiter(limit, windowMs, now) {
  const hits = new Map();
  return (id) => {
    const recent = (hits.get(id) ?? []).filter((t) => now() - t < windowMs);
    if (recent.length >= limit) return false;
    hits.set(id, [...recent, now()]);
    return true;
  };
}`,
    output: "✓ 3/3 assertions passed • O(n) sliding window",
  },
];

export function EngineeringExperiments({
  challenges,
}: {
  challenges: Challenge[];
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [ranId, setRanId] = useState<string | null>(null);
  const current = EXPERIMENTS[activeIdx];
  const featuredChallenges = challenges.slice(0, 3);

  return (
    <section className="border-t border-border/80 bg-card/25">
      <div className="mx-auto max-w-[1260px] px-6 py-20 sm:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.16em] text-primary">
              <Terminal className="h-3.5 w-3.5" />
              Engineering Experiments
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              From experimentation to production.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Test real engineering patterns directly in your browser—from RAG
              chunkers and agent loops to distributed rate limiters.
            </p>

            {featuredChallenges.length > 0 && (
              <div className="mt-6 space-y-2.5">
                {featuredChallenges.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/challenges/${c.slug}`}
                    className="flex items-center justify-between rounded-xl border border-border bg-card/80 px-4 py-3 text-sm transition-colors hover:border-primary/50"
                  >
                    <span className="font-medium text-foreground">
                      {c.title}
                    </span>
                    <span className="font-mono text-xs text-primary">
                      {c.language} • {c.difficulty}
                    </span>
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/challenges"
                data-magnetic=""
                data-cursor="button"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Try Coding Challenges
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/playground"
                data-magnetic=""
                data-cursor="button"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/50"
              >
                Open Playground
              </Link>
            </div>
          </div>

          {/* Terminal Code Card */}
          <div className="min-w-0 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-border bg-[#121212] shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <div className="ml-2 flex flex-wrap gap-1">
                    {EXPERIMENTS.map((exp, idx) => (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors ${
                          idx === activeIdx
                            ? "bg-primary/15 text-primary"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {exp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setRanId(current.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 font-mono text-xs font-medium text-primary transition hover:bg-primary/20"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Run
                </button>
              </div>

              <div className="border-b border-border/60 bg-background/40 px-5 py-2 font-mono text-xs text-muted-foreground">
                $ {current.cmd}
              </div>

              <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed text-foreground">
                {current.code}
              </pre>

              <div className="border-t border-border bg-background/60 px-5 py-3 font-mono text-xs">
                {ranId === current.id ? (
                  <span className="text-primary">{current.output}</span>
                ) : (
                  <span className="text-muted-foreground">
                    Click &quot;Run&quot; to simulate execution or open full suite in{" "}
                    <Link href="/challenges" className="text-primary underline">
                      /challenges
                    </Link>
                    .
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
