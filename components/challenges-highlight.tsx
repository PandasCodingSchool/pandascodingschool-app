import Link from "next/link";
import { ArrowRight, CheckCircle2, Flame, Lightbulb, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { Reveal } from "@/components/reveal";
import { DailyChallenge } from "@/components/daily-challenge";
import type { Challenge } from "@/types";

const benefits = [
  { icon: Play, text: "Write JavaScript, TypeScript, Python or SQL in your browser" },
  { icon: CheckCircle2, text: "Instant test results showing expected vs. actual" },
  { icon: Lightbulb, text: "Step-by-step hints and a full solution when stuck" },
  { icon: Flame, text: "Track solved problems and keep a daily streak" },
];

const previewTests = [
  "Allows requests up to the limit",
  "Tracks users separately",
  "The window slides",
];

export function ChallengesHighlight({ challenges }: { challenges: Challenge[] }) {
  if (challenges.length === 0) return null;

  return (
    <section className="border-b border-border/40 bg-linear-to-b from-primary/5 to-transparent py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal className="min-w-0">
            <Badge
              variant="secondary"
              className="mb-4 border-primary/20 bg-primary/10 text-primary"
            >
              New: Coding Challenges
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Don&apos;t just read it. <span className="text-primary">Code it.</span>
            </h2>
            <p className="mt-4 text-muted-foreground">
              Solve {challenges.length} real engineering problems, from rate
              limiters to RAG pipelines. Free, with no signup or setup.
            </p>
            <ul className="mt-6 space-y-3">
              {benefits.map((benefit) => (
                <li key={benefit.text} className="flex items-start gap-3 text-sm text-foreground">
                  <benefit.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {benefit.text}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/challenges">
                <Button size="lg" className="h-12 w-full px-8 text-base">
                  Start solving
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/playground">
                <Button variant="outline" size="lg" className="h-12 w-full px-8 text-base">
                  Open the playground
                </Button>
              </Link>
            </div>
          </Reveal>

          {/* Decorative preview of the challenge editor */}
          <Reveal delay={120} className="min-w-0">
            <div
              aria-hidden="true"
              className="overflow-hidden rounded-xl border border-border bg-[#22272e] shadow-xl shadow-primary/10"
            >
              <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-green-400/80" />
                <span className="ml-3 font-mono text-xs text-[#768390]">rate-limiter.js</span>
              </div>
              <pre className="whitespace-pre-wrap p-4 font-mono text-xs leading-6 text-[#adbac7]">
{`function createRateLimiter(limit, windowMs, now) {
  return function allow(userId) {
    // Your code here
  };
}`}
              </pre>
              <ul className="space-y-2 border-t border-white/10 p-4 text-xs text-[#adbac7]">
                {previewTests.map((test) => (
                  <li key={test} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-400" />
                    {test}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <div className="mt-12">
          <DailyChallenge
            challenges={challenges.map(({ slug, title, difficulty }) => ({
              slug,
              title,
              difficulty,
            }))}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          {challenges.slice(0, 3).map((challenge) => (
            <Link
              key={challenge.slug}
              href={`/challenges/${challenge.slug}`}
              className="group flex flex-col items-start rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-1 hover:border-primary/50"
            >
              <DifficultyBadge difficulty={challenge.difficulty} />
              <h3 className="mt-3 font-semibold text-foreground group-hover:text-primary">
                {challenge.title}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{challenge.excerpt}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
