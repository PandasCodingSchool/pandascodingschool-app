"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";

interface TopicItem {
  label: string;
  href: string;
}

export function CinemaStrip({ topics }: { topics: TopicItem[] }) {
  const [speed, setSpeed] = useState<"slow" | "normal">("normal");
  const [reverse, setReverse] = useState(false);
  const [paused, setPaused] = useState(false);

  const items = [...topics, ...topics];
  const style = {
    "--strip-dur": speed === "slow" ? "44s" : "24s",
    "--strip-dir": reverse ? "reverse" : "normal",
    "--strip-play": paused ? "paused" : "running",
  } as CSSProperties;

  return (
    <section
      data-reveal=""
      className="overflow-hidden border-b border-border py-6"
      style={style}
    >
      <div className="cinema-strip-viewport mx-auto max-w-7xl px-6 sm:px-8">
        <div className="cinema-strip-track items-center gap-4 py-1 font-mono text-[15px] text-muted-foreground">
          {items.map((topic, idx) => (
            <Link
              key={`${topic.label}-${idx}`}
              href={topic.href}
              data-cursor="Explore"
              className="cinema-strip-item inline-flex shrink-0 items-center gap-3 rounded-full border border-border bg-card px-5 py-2.5 text-muted-foreground hover:border-primary/50 hover:text-foreground"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {topic.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-3 flex max-w-7xl items-center justify-end gap-1.5 px-6 font-mono text-[11px] sm:px-8">
        <button
          type="button"
          onClick={() => setSpeed((s) => (s === "slow" ? "normal" : "slow"))}
          data-cursor="button"
          className={`rounded-full border px-2.5 py-1 transition-colors ${
            speed === "slow"
              ? "border-primary text-primary"
              : "border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          {speed === "slow" ? "Slow" : "Normal"}
        </button>
        <button
          type="button"
          onClick={() => setReverse((r) => !r)}
          data-cursor="button"
          className={`rounded-full border px-2.5 py-1 transition-colors ${
            reverse
              ? "border-primary text-primary"
              : "border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          Reverse
        </button>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          data-cursor="button"
          className={`rounded-full border px-2.5 py-1 transition-colors ${
            paused
              ? "border-primary text-primary"
              : "border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          {paused ? "Resume" : "Pause"}
        </button>
      </div>
    </section>
  );
}
