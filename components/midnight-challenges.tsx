"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

const BULLETS = [
  "JavaScript, TypeScript, Python or SQL in your browser",
  "Instant test results, expected vs. actual",
  "Step-by-step hints and a full solution when stuck",
  "Track solved problems and keep a daily streak",
];

export function MidnightChallenges({ count }: { count: number }) {
  const [solved, setSolved] = useState(false);

  return (
    <section
      id="challenges"
      className="mx-auto max-w-7xl px-6 py-24 sm:px-8 lg:py-32"
    >
      <div className="flex flex-wrap items-center gap-16">
        <div data-reveal="" className="min-w-0 flex-1 basis-[420px]">
          <div className="font-mono text-xs font-medium tracking-wider text-primary">
            NEW / CODING CHALLENGES
          </div>
          <h2 className="mt-5 text-[clamp(40px,5.6vw,80px)] font-semibold leading-[0.98] tracking-[-0.04em] text-foreground">
            Don&apos;t just read it. Code it.
          </h2>
          <p className="mt-6 max-w-[480px] text-lg leading-relaxed text-muted-foreground">
            Solve {count} real engineering problems, from rate limiters to RAG
            pipelines. Free, with no signup or setup.
          </p>

          <div className="mt-8 flex flex-col gap-3.5 text-[17px]">
            {BULLETS.map((item) => (
              <div key={item} className="flex items-center gap-3.5">
                <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/challenges"
              data-magnetic=""
              data-cursor="button"
              className="rounded-full bg-primary px-7 py-4 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Start solving
            </Link>
            <Link
              href="/playground"
              data-magnetic=""
              data-cursor="button"
              className="rounded-full border border-input px-7 py-4 text-base font-medium text-foreground transition-colors hover:border-foreground/50"
            >
              Open the playground
            </Link>
          </div>
        </div>

        <div
          data-reveal=""
          data-tilt=""
          data-tilt-max="7"
          data-cursor="Explore"
          style={{ ["--rd" as string]: "120ms" }}
          className="min-w-0 flex-1 basis-[460px] overflow-hidden rounded-[24px] border border-border bg-card transition-colors hover:border-primary/40"
        >
          <div className="flex items-center justify-between border-b border-border px-5 py-4 font-mono text-[13px] text-muted-foreground">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-input" />
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-input" />
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-input" />
              <span className="ml-3">rate-limiter.js</span>
            </div>
            <button
              type="button"
              onClick={() => setSolved((s) => !s)}
              className="rounded-full border border-border px-3 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              {solved ? "Reset" : "Run solution"}
            </button>
          </div>

          <pre className="overflow-x-auto px-6 py-7 font-mono text-[15px] leading-[1.7] text-foreground">
            {solved ? (
              <>
                {`function createRateLimiter(limit, windowMs, now) {
  const hits = new Map();
  return function allow(userId) {
    const t = now();
    const recent = (hits.get(userId) ?? []).filter(x => t - x < windowMs);
    if (recent.length >= limit) return false;
    hits.set(userId, [...recent, t]);
    return true;
  };
}`}
              </>
            ) : (
              <>
                {`function createRateLimiter(limit, windowMs, now) {
  return function allow(userId) {
    `}
                <span className="text-muted-foreground">
                  {"// Your code here"}
                </span>
                {`
  };
}`}
              </>
            )}
          </pre>

          <div className="flex flex-col gap-3 border-t border-border px-6 py-5 font-mono text-sm">
            <div className="flex justify-between text-foreground">
              <span>Allows requests up to the limit</span>
              <span className="text-primary">pass</span>
            </div>
            <div className="flex justify-between text-foreground">
              <span>Tracks users separately</span>
              <span className="text-primary">pass</span>
            </div>
            <div className="flex justify-between text-foreground">
              <span>The window slides</span>
              <motion.span
                key={solved ? "pass" : "fail"}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className={solved ? "text-primary" : "text-destructive"}
              >
                {solved ? "pass" : "fail"}
              </motion.span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
