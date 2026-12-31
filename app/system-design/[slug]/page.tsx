import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Calendar, Clock } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { NewsletterInline } from "@/components/newsletter-inline";
import { ReadingProgress } from "@/components/reading-progress";
import { BackToTop } from "@/components/back-to-top";
import { TableOfContents } from "@/components/table-of-contents";
import { ArticleShare } from "@/components/article-share";
import { AuthorBio } from "@/components/author-bio";
import { Comments } from "@/components/comments";
import { FaqAccordion } from "@/components/faq-accordion";
import { ArticleThumbnail } from "@/components/article-thumbnail";
import {
  getAllSystemDesignPosts,
  getBlogPostsByCategory,
  getChallenge,
  getCourseLessonNavigation,
  getRelatedSystemDesignPosts,
  getSystemDesignPost,
} from "@/lib/content";
import { getLessonLinks } from "@/content/lesson-links";
import {
  extractTocHeadings,
  parseReadingMinutes,
  renderMDX,
  splitMdxAtMidpoint,
} from "@/lib/mdx";
import { siteConfig } from "@/lib/config";
import {
  getArticleJsonLd,
  getBreadcrumbJsonLd,
  getFAQJsonLd,
} from "@/lib/json-ld";
import {
  buildPageTitle,
  fitMetaDescription,
  getRenderedTitle,
  resolveOgImage,
} from "@/lib/seo";

export async function generateStaticParams() {
  const posts = getAllSystemDesignPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getSystemDesignPost(slug);
  if (!post) return {};

  const canonicalUrl = `${siteConfig.url}/system-design/${post.slug}`;
  const ogImage = resolveOgImage(
    post.ogImage || post.image,
    `/system-design/${post.slug}/opengraph-image`
  );
  const title = buildPageTitle(post.title, post.seoTitle);
  const fullTitle = getRenderedTitle(post.title, post.seoTitle);
  const description = fitMetaDescription(
    post.description || post.excerpt,
    "Beginner system design lesson with diagrams and interview answer."
  );

  return {
    title,
    description,
    authors: [{ name: post.author }],
    creator: post.author,
    publisher: siteConfig.name,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: fullTitle,
      description,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated || post.date,
      authors: [post.author],
      url: canonicalUrl,
      siteName: siteConfig.name,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: post.imageAlt || post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@pandacodingschool",
      creator: "@pandacodingschool",
      title: fullTitle,
      description,
      images: [ogImage],
    },
  };
}

function formatScheduledBadge(iso: string | null): string {
  if (!iso) return "Coming soon";
  const [y, m, d] = iso.split("-").map(Number);
  return `Coming ${format(new Date(Date.UTC(y, m - 1, d)), "EEE, d MMM yyyy")}`;
}

export default async function SystemDesignPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getSystemDesignPost(slug);

  if (!post) notFound();

  const [topSource, bottomSource] = splitMdxAtMidpoint(post.content, 1 / 3);
  const [topContent, bottomContent] = await Promise.all([
    renderMDX(topSource),
    bottomSource ? renderMDX(bottomSource) : Promise.resolve(null),
  ]);
  const showToc = parseReadingMinutes(post.readingTime) > 5;
  const tocHeadings = showToc ? extractTocHeadings(post.content) : [];
  const hasToc = showToc && tocHeadings.length > 0;
  const lessonUrl = `${siteConfig.url}/system-design/${post.slug}`;
  const courseNav = getCourseLessonNavigation(slug);
  const lessonLinks = getLessonLinks(slug);
  const practiceChallenges = lessonLinks.challenges
    .map((cSlug) => getChallenge(cSlug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const relatedSystemDesign = getRelatedSystemDesignPosts(slug, 3);
  const relatedArchitecture =
    relatedSystemDesign.length === 0
      ? getBlogPostsByCategory("Architecture").slice(0, 3)
      : [];

  const breadcrumbItems = [
    { name: "Home", url: "/" },
    { name: "System Design", url: "/system-design" },
    { name: post.title, url: `/system-design/${post.slug}` },
  ];

  return (
    <article
      className={`mx-auto px-4 py-16 sm:px-6 ${
        hasToc ? "max-w-6xl" : "max-w-4xl"
      }`}
    >
      <ReadingProgress />
      <BackToTop />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getArticleJsonLd(post, "/system-design")),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getBreadcrumbJsonLd(breadcrumbItems)),
        }}
      />
      {post.faqs && post.faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getFAQJsonLd(post.faqs)),
          }}
        />
      )}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/system-design"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Course Index
        </Link>

        {courseNav.current && (
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/10 font-mono text-xs text-primary"
          >
            Lesson {courseNav.current.lessonNumber} of {courseNav.totalLessons}{" "}
            · Part {courseNav.current.part}: {courseNav.current.partTitle}
          </Badge>
        )}
      </div>

      <header className="mb-10">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{post.category}</Badge>
          <Badge variant="outline" className="border-primary/30 text-primary">
            {post.difficulty}
          </Badge>
          {post.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              #{tag}
            </Badge>
          ))}
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          {post.title}
        </h1>

        {post.excerpt && (
          <p className="mt-4 text-lg text-muted-foreground">{post.excerpt}</p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{post.author}</span>
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {format(new Date(post.date), "EEE, d MMM yyyy")}
          </span>
          {post.updated && post.updated.slice(0, 10) !== post.date.slice(0, 10) && (
            <span className="text-xs text-muted-foreground">
              Last updated {format(new Date(post.updated), "d MMM yyyy")}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {post.readingTime}
          </span>
        </div>

        <div className="mt-5">
          <ArticleShare title={post.title} url={lessonUrl} />
        </div>

        {post.thumbnail && (
          <div className="mt-8 aspect-video w-full overflow-hidden rounded-[22px] border border-border bg-[#F5F4EF] shadow-md">
            <ArticleThumbnail
              slug={post.slug}
              title={post.title}
              category={post.category}
              tags={post.tags}
              thumbnail={post.thumbnail}
              thumbnailAlt={post.thumbnailAlt}
              thumbnailWidth={post.thumbnailWidth}
              thumbnailHeight={post.thumbnailHeight}
              variant="hero"
              priority
            />
          </div>
        )}
      </header>

      <Separator className="mb-10" />

      <div
        className={
          hasToc
            ? "lg:grid lg:grid-cols-[minmax(0,1fr)_240px] lg:items-start lg:gap-10"
            : ""
        }
      >
        <div className="min-w-0">
          {hasToc && (
            <div className="lg:hidden">
              <TableOfContents headings={tocHeadings} />
            </div>
          )}
          <div className="prose-custom">{topContent}</div>
          {bottomContent && (
            <>
              <NewsletterInline />
              <div className="prose-custom">{bottomContent}</div>
            </>
          )}
        </div>
        {hasToc && (
          <div className="hidden lg:block">
            <TableOfContents headings={tocHeadings} />
          </div>
        )}
      </div>

      {post.faqs && post.faqs.length > 0 && (
        <section className="mt-12" aria-labelledby="article-faq-heading">
          <h2
            id="article-faq-heading"
            className="mb-4 text-2xl font-semibold tracking-tight text-foreground"
          >
            Frequently Asked Questions
          </h2>
          <FaqAccordion faqs={post.faqs} />
        </section>
      )}

      {/* Practice this */}
      {practiceChallenges.length > 0 && (
        <section
          className="mt-12 rounded-2xl border border-primary/25 bg-primary/5 p-6"
          aria-labelledby="practice-this-heading"
        >
          <h2
            id="practice-this-heading"
            className="text-lg font-semibold text-foreground"
          >
            Practice this
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Apply what you learned in this lesson with hands-on coding
            challenges:
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {practiceChallenges.map((ch) => (
              <Link
                key={ch.slug}
                href={`/challenges/${ch.slug}`}
                className="group rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground group-hover:text-primary">
                    {ch.title}
                  </span>
                  <ArrowRight className="h-4 w-4 text-primary transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ch.difficulty} · {ch.language}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Course Previous / Next Navigation */}
      {courseNav.current && (
        <nav
          aria-label="Course lesson navigation"
          className="mt-12 grid gap-4 sm:grid-cols-2"
        >
          {courseNav.prev ? (
            courseNav.prev.published ? (
              <Link
                href={`/system-design/${courseNav.prev.slug}`}
                className="group"
              >
                <Card className="h-full transition-colors hover:border-primary/50">
                  <CardContent className="p-5">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Previous · Lesson {courseNav.prev.lessonNumber}
                    </span>
                    <p className="mt-1.5 font-semibold text-foreground transition-colors group-hover:text-primary">
                      {courseNav.prev.title}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ) : (
              <Card className="h-full border-dashed opacity-75">
                <CardContent className="p-5">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Previous · Lesson {courseNav.prev.lessonNumber} (
                    {formatScheduledBadge(courseNav.prev.scheduledDate)})
                  </span>
                  <p className="mt-1.5 font-medium text-muted-foreground">
                    {courseNav.prev.title}
                  </p>
                </CardContent>
              </Card>
            )
          ) : (
            <div />
          )}

          {courseNav.next ? (
            courseNav.next.published ? (
              <Link
                href={`/system-design/${courseNav.next.slug}`}
                className="group"
              >
                <Card className="h-full transition-colors hover:border-primary/50">
                  <CardContent className="p-5 text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      Next · Lesson {courseNav.next.lessonNumber}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                    <p className="mt-1.5 font-semibold text-foreground transition-colors group-hover:text-primary">
                      {courseNav.next.title}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ) : (
              <Card
                aria-disabled="true"
                className="h-full cursor-not-allowed border-dashed opacity-75"
              >
                <CardContent className="p-5 text-right">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                    Next (Locked) · Lesson {courseNav.next.lessonNumber} · Unlocks{" "}
                    {formatScheduledBadge(courseNav.next.scheduledDate)}
                  </span>
                  <p className="mt-1.5 font-medium text-muted-foreground">
                    {courseNav.next.title}
                  </p>
                </CardContent>
              </Card>
            )
          ) : (
            <div />
          )}
        </nav>
      )}

      <Separator className="my-12" />

      <AuthorBio />

      <Separator className="my-12" />

      <NewsletterInline
        title="Enjoyed this lesson?"
        description="Get weekly system design and AI engineering breakdowns in your inbox."
      />

      <Comments />

      {relatedSystemDesign.length > 0 && (
        <div className="mt-12">
          <h3 className="mb-6 text-xl font-semibold text-foreground">
            Related System Design Guides
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            {relatedSystemDesign.map((related) => (
              <Link
                key={related.slug}
                href={`/system-design/${related.slug}`}
              >
                <Card className="group h-full transition-colors hover:border-primary/50">
                  <CardContent className="p-4">
                    <Badge variant="secondary" className="mb-2 text-xs">
                      {related.difficulty}
                    </Badge>
                    <h4 className="text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                      {related.title}
                    </h4>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {related.readingTime}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {relatedArchitecture.length > 0 && (
        <div className="mt-12">
          <h3 className="mb-6 text-xl font-semibold text-foreground">
            Related Architecture Articles
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            {relatedArchitecture.map((related) => (
              <Link key={related.slug} href={`/blog/${related.slug}`}>
                <Card className="group h-full transition-colors hover:border-primary/50">
                  <CardContent className="p-4">
                    <Badge variant="secondary" className="mb-2 text-xs">
                      {related.category}
                    </Badge>
                    <h4 className="text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                      {related.title}
                    </h4>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {related.readingTime}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
