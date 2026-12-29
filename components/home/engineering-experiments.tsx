"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Play, Terminal } from "lucide-react";
import type { Challenge } from "@/types";

const EXPERIMENTS = [
  {
    id: "rag",
    label: "rag-chunker.ts",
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
    <section className="paper-surface border-t border-border py-20 lg:py-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div
          data-reveal=""
          className="rounded-[24px] border border-border bg-card p-6 shadow-[var(--sh1)] sm:p-10"
        >
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <div className="flex items-center gap-2.5">
                <span className="panda-num-badge">05</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  <Terminal className="h-3.5 w-3.5" />
                  HANDS-ON CHALLENGES
                </span>
              </div>
              <h2 className="mt-4 text-[clamp(30px,4vw,48px)] font-extrabold leading-[1.02] tracking-[-0.04em] text-foreground">
                From reading to running real code.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Solve AI &amp; backend challenges directly in your browser—from RAG chunkers and agent guards to SQL &amp; rate limiters.
              </p>

              {featuredChallenges.length > 0 && (
                <div className="mt-6 space-y-2">
                  {featuredChallenges.map((c) => (
                    <Link
                      key={c.slug}
                      href={`/challenges/${c.slug}`}
                      className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm transition-colors hover:border-[#1A1916] hover:bg-[#FFF3D2] dark:hover:bg-[#2A2517]"
                    >
                      <span className="font-semibold text-foreground">{c.title}</span>
                      <span className="font-mono text-xs font-semibold text-[var(--acc-text)]">
                        {c.language} · {c.difficulty}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/challenges"
                  className="btn-panda-yellow inline-flex items-center gap-2 rounded-[11px] px-5 py-3 text-sm font-bold"
                >
                  Try Challenges
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/playground"
                  className="btn-panda-ink inline-flex items-center gap-2 rounded-[11px] px-5 py-3 text-sm font-semibold"
                >
                  Open Playground
                </Link>
              </div>
            </div>

            {/* Dark Terminal Snippet Card */}
            <div className="min-w-0 lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border-2 border-[#1A1916] bg-[#131317] text-[#ECEAE6] shadow-[var(--sh2)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#34333C] px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {EXPERIMENTS.map((exp, idx) => (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                          idx === activeIdx
                            ? "bg-[#FFC94F] text-[#17150E]"
                            : "text-[#B3B0AC] hover:text-white"
                        }`}
                      >
                        {exp.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setRanId(current.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC94F] px-3.5 py-1 font-mono text-xs font-bold text-[#17150E] transition-transform hover:scale-105 active:scale-95"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Run
                  </button>
                </div>

                <div className="border-b border-[#34333C] bg-[#1B1B21] px-5 py-2 font-mono text-xs text-[#8E8A96]">
                  $ {current.cmd}
                </div>

                <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed text-[#ECEAE6]">
                  {current.code}
                </pre>

                <div className="border-t border-[#34333C] bg-[#1B1B21] px-5 py-3 font-mono text-xs">
                  {ranId === current.id ? (
                    <span className="font-semibold text-[#4ADE80]">{current.output}</span>
                  ) : (
                    <span className="text-[#B3B0AC]">
                      Click &quot;Run&quot; to test or open all problems in{" "}
                      <Link href="/challenges" className="text-[#FFC94F] underline">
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
      </div>
    </section>
  );
}
