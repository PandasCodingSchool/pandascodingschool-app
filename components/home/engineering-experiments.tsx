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
    <section className="border-t border-border bg-[#EAF2FA] transition-colors dark:bg-[#111D30]">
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
                    className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm shadow-2xs transition-colors hover:border-primary/50 hover:bg-accent/50"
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
            {/* Intentionally dark embedded developer terminal */}
            <div className="overflow-hidden rounded-2xl border border-[#273449] bg-[#0B1220] text-[#F8FAFC] shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#273449] px-4 py-3">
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
                            ? "bg-[#38BDF8]/15 text-[#38BDF8]"
                            : "text-[#A8B4C7] hover:text-[#F8FAFC]"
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3 py-1 font-mono text-xs font-medium text-[#38BDF8] transition hover:bg-[#38BDF8]/20"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Run
                </button>
              </div>

              <div className="border-b border-[#273449]/70 bg-[#111D30]/60 px-5 py-2 font-mono text-xs text-[#A8B4C7]">
                $ {current.cmd}
              </div>

              <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed text-[#F8FAFC]">
                {current.code}
              </pre>

              <div className="border-t border-[#273449] bg-[#111D30]/80 px-5 py-3 font-mono text-xs">
                {ranId === current.id ? (
                  <span className="text-[#38BDF8]">{current.output}</span>
                ) : (
                  <span className="text-[#A8B4C7]">
                    Click &quot;Run&quot; to simulate execution or open full suite in{" "}
                    <Link href="/challenges" className="text-[#38BDF8] underline">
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
