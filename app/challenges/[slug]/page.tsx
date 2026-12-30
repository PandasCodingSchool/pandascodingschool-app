import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ChallengeWorkspace } from "@/components/challenge-workspace";
import { DifficultyBadge } from "@/components/difficulty-badge";
import {
  getAllChallenges,
  getBlogPost,
  getChallenge,
  getSystemDesignPost,
} from "@/lib/content";
import { getLessonSlugForChallenge } from "@/content/lesson-links";
import { renderMDX } from "@/lib/mdx";
import { siteConfig } from "@/lib/config";
import { getBreadcrumbJsonLd, getChallengeJsonLd } from "@/lib/json-ld";
import { Comments } from "@/components/comments";
import { LANGUAGES } from "@/types";
import {
  buildPageTitle,
  fitMetaDescription,
  getRenderedTitle,
} from "@/lib/seo";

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
  const rawTitle = `${challenge.title} - Coding Challenge`;
  const title = buildPageTitle(rawTitle);
  const fullTitle = getRenderedTitle(rawTitle);
  const baseExcerpt = challenge.excerpt.replace(/\s+/g, " ").trim().replace(/\.$/, "");
  const langName = LANGUAGES[challenge.language];
  const descCandidates = [
    `${baseExcerpt}. Practice this ${challenge.difficulty} ${langName} challenge in your browser with tests and hints.`,
    `${baseExcerpt}. Solve this ${langName} challenge in your browser with tests.`,
    `${baseExcerpt}. Interactive browser coding challenge with tests.`,
  ];
  const description =
    descCandidates.find((c) => c.length >= 120 && c.length <= 155) ??
    fitMetaDescription(challenge.excerpt, `Solve this ${langName} challenge in-browser with tests.`);
  const ogImage = `${siteConfig.url}/challenges/${challenge.slug}/opengraph-image`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      siteName: siteConfig.name,
      title: fullTitle,
      description,
      url,
      images: [{ url: ogImage, width: 1200, height: 630, alt: challenge.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage],
    },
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
  const relatedChallenges = challenges
    .filter((c) => c.slug !== challenge.slug)
    .map((c) => ({
      c,
      score:
        c.tags.filter((t) => challenge.tags.includes(t)).length * 2 +
        (c.language === challenge.language ? 1 : 0),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.c.order - b.c.order)
    .slice(0, 3)
    .map(({ c }) => c);
  const relatedPost = challenge.relatedPost
    ? getBlogPost(challenge.relatedPost)
    : null;
  const mappedLessonSlug = getLessonSlugForChallenge(challenge.slug);
  const mappedLesson = mappedLessonSlug
    ? getSystemDesignPost(mappedLessonSlug)
    : null;
  const [statement, solution, explanation] = await Promise.all([
    renderMDX(challenge.content),
    renderMDX(`\`\`\`${challenge.language}\n${challenge.solution.trimEnd()}\n\`\`\``),
    challenge.explanation ? renderMDX(challenge.explanation) : Promise.resolve(null),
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
          __html: JSON.stringify(getChallengeJsonLd(challenge)),
        }}
      />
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
            <Badge variant="outline" className="text-xs text-muted-foreground">
              {challenge.hints.length}{" "}
              {challenge.hints.length === 1 ? "hint" : "hints"}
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
          <section className="mt-8">
            <h2 className="text-lg font-semibold text-foreground">
              Test cases your solution must pass
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The checker runs {challenge.tests.length} tests against your{" "}
              {LANGUAGES[challenge.language]} solution.
            </p>
            <ul className="mt-3 space-y-2 text-sm text-foreground">
              {challenge.tests.map((test) => (
                <li key={test.name} className="rounded-lg border border-border p-3">
                  <span className="font-medium">{test.name}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    — expected{" "}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">
                      {JSON.stringify(test.expected).slice(0, 200)}
                    </code>
                  </span>
                </li>
              ))}
            </ul>
          </section>
          {challenge.hints.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-foreground">Hints</h2>
              <div className="mt-2 space-y-2">
                {challenge.hints.map((hint, i) => (
                  <details
                    key={i}
                    className="rounded-lg border border-border p-3 text-sm"
                  >
                    <summary className="cursor-pointer font-medium text-foreground">
                      Hint {i + 1}
                    </summary>
                    <p className="mt-2 text-muted-foreground">{hint}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
          {relatedChallenges.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-foreground">
                Related challenges
              </h2>
              <ul className="mt-2 space-y-2">
                {relatedChallenges.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/challenges/${c.slug}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm hover:border-primary/50"
                    >
                      <span>
                        <span className="block font-medium text-foreground">
                          {c.title}
                        </span>
                        <span className="block text-muted-foreground">
                          {c.excerpt}
                        </span>
                      </span>
                      <DifficultyBadge difficulty={c.difficulty} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {mappedLesson ? (
            <Link
              href={`/system-design/${mappedLesson.slug}`}
              className="mt-6 flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 hover:border-primary/60"
            >
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span className="text-sm">
                <span className="block text-xs font-semibold uppercase tracking-wide text-primary">
                  Learn the concept
                </span>
                <span className="font-medium text-foreground">
                  {mappedLesson.title}
                </span>
              </span>
            </Link>
          ) : (
            relatedPost &&
            !relatedPost.draft && (
              <Link
                href={`/blog/${relatedPost.slug}`}
                className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary/50"
              >
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="text-sm">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-primary">
                    Learn the concept
                  </span>
                  <span className="font-medium text-foreground">
                    {relatedPost.title}
                  </span>
                </span>
              </Link>
            )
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
          explanation={explanation}
          next={next && { slug: next.slug, title: next.title }}
        />
      </div>
      <Comments />
    </div>
  );
}
