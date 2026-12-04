"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2 } from "lucide-react";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { useProgress } from "@/lib/progress";
import type { ChallengeSummary } from "@/types";

const subscribe = () => () => {};

/** Number of the visitor's local calendar day, so the pick changes at midnight */
function today() {
  const now = new Date();
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
}

export function DailyChallenge({
  challenges,
}: {
  challenges: Pick<ChallengeSummary, "slug" | "title" | "difficulty">[];
}) {
  // Unknown on the server: pages are prerendered, so the date is read in the browser
  const day = useSyncExternalStore(subscribe, today, () => null);
  const { solved } = useProgress();
  if (day === null || challenges.length === 0) return null;
  const challenge = challenges[day % challenges.length];

  return (
    <Link
      href={`/challenges/${challenge.slug}`}
      className="group mb-8 flex items-center gap-4 rounded-xl border border-primary/30 bg-primary/5 p-5 transition-colors hover:border-primary/60"
    >
      <CalendarDays className="h-6 w-6 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold uppercase tracking-wide text-primary">
          Challenge of the day
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-2">
          <span className="font-semibold text-foreground">{challenge.title}</span>
          <DifficultyBadge difficulty={challenge.difficulty} />
        </span>
      </span>
      {solved[challenge.slug] ? (
        <CheckCircle2 aria-label="Solved" className="h-5 w-5 shrink-0 text-primary" />
      ) : (
        <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
      )}
    </Link>
  );
}
