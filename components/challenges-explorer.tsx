"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Flame, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { useProgress } from "@/lib/progress";
import {
  CHALLENGE_DIFFICULTIES,
  LANGUAGES,
  type ChallengeSummary,
  type Language,
} from "@/types";

export function ChallengesExplorer({
  challenges,
}: {
  challenges: ChallengeSummary[];
}) {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language | null>(null);
  const [topic, setTopic] = useState<string | null>(null);
  const { solved, streak } = useProgress();

  const topics = Array.from(
    new Set(challenges.flatMap((c) => c.tags))
  ).sort();

  const normalized = query.trim().toLowerCase();
  const filtered = challenges.filter(
    (c) =>
      (!difficulty || c.difficulty === difficulty) &&
      (!language || c.language === language) &&
      (!topic || c.tags.includes(topic)) &&
      [c.title, c.excerpt, ...c.tags].join(" ").toLowerCase().includes(normalized)
  );
  const solvedCount = challenges.filter((c) => solved[c.slug]).length;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          {solvedCount} of {challenges.length} solved
        </span>
        <span className="flex items-center gap-1.5">
          <Flame className="h-4 w-4 text-orange-500" />
          {streak} day streak
        </span>
      </div>
      <p className="mb-6 text-xs text-muted-foreground">
        Progress is saved locally in your browser (localStorage). Clearing
        browser data resets it.
      </p>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search challenges..."
          aria-label="Search challenges"
          className="h-11 pl-9 text-base"
        />
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {[null, ...(Object.keys(LANGUAGES) as Language[])].map((option) => (
          <button
            key={option ?? "all"}
            type="button"
            aria-pressed={language === option}
            onClick={() => setLanguage(option)}
          >
            <Badge variant={language === option ? "default" : "outline"}>
              {option ? LANGUAGES[option] : "All languages"}
            </Badge>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {[null, ...CHALLENGE_DIFFICULTIES].map((level) => (
          <button
            key={level ?? "All"}
            type="button"
            aria-pressed={difficulty === level}
            onClick={() => setDifficulty(level)}
          >
            <Badge variant={difficulty === level ? "default" : "outline"}>
              {level ?? "All levels"}
            </Badge>
          </button>
        ))}
      </div>

      {topics.length > 0 && (
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <label
            htmlFor="challenge-topic-filter"
            className="text-xs font-medium text-muted-foreground"
          >
            Topic:
          </label>
          <select
            id="challenge-topic-filter"
            value={topic ?? ""}
            onChange={(e) => setTopic(e.target.value || null)}
            className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
          >
            <option value="">All topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 text-center text-muted-foreground">
          No challenges match. Try a different search or filter.
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((challenge) => (
            <li key={challenge.slug}>
              <Link
                href={`/challenges/${challenge.slug}`}
                className="group flex items-start gap-3 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50"
              >
                {solved[challenge.slug] ? (
                  <CheckCircle2 aria-label="Solved" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                ) : (
                  <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full border border-border" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-foreground group-hover:text-primary">
                      {challenge.title}
                    </h2>
                    <DifficultyBadge difficulty={challenge.difficulty} />
                    <Badge variant="outline" className="text-xs">
                      {LANGUAGES[challenge.language]}
                    </Badge>
                    <Badge variant="outline" className="text-xs text-muted-foreground">
                      {challenge.hintCount} {challenge.hintCount === 1 ? "hint" : "hints"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {challenge.excerpt}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {challenge.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
