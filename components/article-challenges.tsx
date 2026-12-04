import Link from "next/link";
import { ArrowRight, Code2 } from "lucide-react";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { getAllChallenges } from "@/lib/content";

/** Challenges that name this article in their relatedPost field */
export function ArticleChallenges({ postSlug }: { postSlug: string }) {
  const challenges = getAllChallenges().filter((c) => c.relatedPost === postSlug);
  if (challenges.length === 0) return null;

  return (
    <aside className="mt-12 rounded-xl border border-primary/30 bg-primary/5 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
        <Code2 className="h-5 w-5 text-primary" /> Practice what you just read
      </h2>
      <ul className="mt-4 space-y-2">
        {challenges.map((challenge) => (
          <li key={challenge.slug}>
            <Link
              href={`/challenges/${challenge.slug}`}
              className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 hover:border-primary/50"
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-foreground">{challenge.title}</span>
                <DifficultyBadge difficulty={challenge.difficulty} />
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
