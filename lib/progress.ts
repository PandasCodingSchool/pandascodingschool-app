"use client";

import { useMemo } from "react";
import { format, subDays } from "date-fns";
import { readStored, useStoredString, writeStored } from "@/lib/storage";

const PROGRESS_KEY = "pcs:progress";

export interface Progress {
  /** slug -> local date (yyyy-MM-dd) of the first solve */
  solved: Record<string, string>;
  /** local dates with at least one successful submission */
  activeDays: string[];
}

function parse(raw: string | null): Progress {
  try {
    const data = JSON.parse(raw ?? "{}");
    return {
      solved: data?.solved ?? {},
      activeDays: Array.isArray(data?.activeDays) ? data.activeDays : [],
    };
  } catch {
    return { solved: {}, activeDays: [] };
  }
}

const dayKey = (date: Date) => format(date, "yyyy-MM-dd");

/** Consecutive active days ending today, or yesterday if today is still open */
export function getStreak(activeDays: string[], now = new Date()) {
  const days = new Set(activeDays);
  let cursor = days.has(dayKey(now)) ? now : subDays(now, 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor = subDays(cursor, 1);
  }
  return streak;
}

export function recordSolve(slug: string) {
  const progress = parse(readStored(PROGRESS_KEY));
  const today = dayKey(new Date());
  progress.solved[slug] ??= today;
  if (!progress.activeDays.includes(today)) progress.activeDays.push(today);
  writeStored(PROGRESS_KEY, JSON.stringify(progress));
}

export function useProgress() {
  const [raw] = useStoredString(PROGRESS_KEY);
  return useMemo(() => {
    const progress = parse(raw);
    return { ...progress, streak: getStreak(progress.activeDays) };
  }, [raw]);
}
