import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ChallengeWorkspace } from "@/components/challenge-workspace";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { getAllChallenges, getBlogPost, getChallenge } from "@/lib/content";
import { renderMDX } from "@/lib/mdx";
import { siteConfig } from "@/lib/config";
import { getBreadcrumbJsonLd } from "@/lib/json-ld";
import { Comments } from "@/components/comments";
import { LANGUAGES } from "@/types";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllChallenges().map((challenge) => ({ slug: challenge.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const challenge = getChallenge(slug);
  if (!challenge) return {};

  const url = `${siteConfig.url}/challenges/${challenge.slug}`;
  const title = `${challenge.title} - Coding Challenge`;

  return {
    title,
    description: challenge.excerpt,
    keywords: [...challenge.tags, "coding challenge", challenge.language],
    alternates: { canonical: url },
    openGraph: { title, description: challenge.excerpt, url },
    twitter: { card: "summary_large_image", title, description: challenge.excerpt },
  };
}

export default async function ChallengePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const challenges = getAllChallenges();
  const index = challenges.findIndex((c) => c.slug === slug);
  if (index === -1) notFound();

  const challenge = challenges[index];
  const next = challenges[index + 1];
  const relatedPost = challenge.relatedPost
    ? getBlogPost(challenge.relatedPost)
    : null;
  const [statement, solution] = await Promise.all([
    renderMDX(challenge.content),
    renderMDX(`\`\`\`${challenge.language}\n${challenge.solution.trimEnd()}\n\`\`\``),
  ]);

  const breadcrumbs = [
    { name: "Home", url: "/" },
    { name: "Challenges", url: "/challenges" },
    { name: challenge.title, url: `/challenges/${challenge.slug}` },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getBreadcrumbJsonLd(breadcrumbs)),
        }}
      />
      <Link
        href="/challenges"
        className="mb-6 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-1 h-3.5 w-3.5" /> All challenges
      </Link>

      <div className="grid gap-8 lg:grid-cols-2">
        <article className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {challenge.title}
          </h1>
          <div className="mb-6 mt-3 flex flex-wrap gap-2">
            <DifficultyBadge difficulty={challenge.difficulty} />
            <Badge variant="outline" className="text-xs">
              {LANGUAGES[challenge.language]}
            </Badge>
            {challenge.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
          {statement}
          {challenge.setup && (
            <details className="mb-4" open>
              <summary className="cursor-pointer text-sm font-medium text-foreground">
                Database schema and sample data
              </summary>
              <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs text-foreground">
                {challenge.setup.trim()}
              </pre>
            </details>
          )}
          {relatedPost && !relatedPost.draft && (
            <Link
              href={`/blog/${relatedPost.slug}`}
              className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary/50"
            >
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span className="text-sm">
                <span className="block text-muted-foreground">Related article</span>
                <span className="font-medium text-foreground">{relatedPost.title}</span>
              </span>
            </Link>
          )}
        </article>

        {/* The key resets editor state when moving between challenges */}
        <ChallengeWorkspace
          key={challenge.slug}
          slug={challenge.slug}
          title={challenge.title}
          language={challenge.language}
          functionName={challenge.functionName}
          setup={challenge.setup}
          starterCode={challenge.starterCode}
          tests={challenge.tests}
          hints={challenge.hints}
          solution={solution}
          next={next && { slug: next.slug, title: next.title }}
        />
      </div>
      <Comments />
    </div>
  );
}
