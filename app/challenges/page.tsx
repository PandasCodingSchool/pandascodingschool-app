import type { Metadata } from "next";
import Link from "next/link";
import { ChallengesExplorer } from "@/components/challenges-explorer";
import { DailyChallenge } from "@/components/daily-challenge";
import { getAllChallenges } from "@/lib/content";
import { siteConfig } from "@/lib/config";

const title = "Real-World Coding Challenges";
const description =
  "Solve practical engineering problems in your browser: retries, rate limiting, RAG chunking, caching and more. Free, with hints and solutions.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteConfig.url}/challenges` },
  openGraph: {
    siteName: siteConfig.name,
    title: `${title} | ${siteConfig.name}`,
    description,
    url: `${siteConfig.url}/challenges`,
    images: [{ url: `${siteConfig.url}/opengraph-image`, width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} | ${siteConfig.name}`,
    description,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

export default function ChallengesPage() {
  // Send only what the list needs to the browser, not tests and solutions
  const challenges = getAllChallenges().map(
    ({ slug, title, excerpt, language, difficulty, tags, order, hintCount }) => ({
      slug,
      title,
      excerpt,
      language,
      difficulty,
      tags,
      order,
      hintCount,
    })
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-muted-foreground">
          Problems you actually meet at work. Write JavaScript, TypeScript,
          Python or SQL in the browser, run the tests and learn from the hints.
          No signup needed.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Just want to experiment?{" "}
          <Link href="/playground" className="font-medium text-primary hover:text-primary/80">
            Open the playground
          </Link>
          .
        </p>
      </div>
      <DailyChallenge challenges={challenges} />
      <ChallengesExplorer challenges={challenges} />
    </div>
  );
}
