import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Calendar, Clock } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { NewsletterForm } from "@/components/newsletter-form";
import { ReadingProgress } from "@/components/reading-progress";
import { AuthorBio } from "@/components/author-bio";
import { Comments } from "@/components/comments";
import { FaqAccordion } from "@/components/faq-accordion";
import {
  getAllSystemDesignPosts,
  getBlogPostsByCategory,
  getCourseLessonNavigation,
  getRelatedSystemDesignPosts,
  getSystemDesignPost,
} from "@/lib/content";
import { renderMDX } from "@/lib/mdx";
import { siteConfig } from "@/lib/config";
import {
  getArticleJsonLd,
  getBreadcrumbJsonLd,
  getFAQJsonLd,
} from "@/lib/json-ld";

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

  const ogImage = post.image || "/assets/best-ai-tools.png";
  const canonicalUrl = `${siteConfig.url}/system-design/${post.slug}`;
  const fullOgImage = ogImage.startsWith("http")
    ? ogImage
    : `${siteConfig.url}${ogImage}`;

  return {
    title: post.title,
    description: post.description || post.excerpt,
    keywords: [...post.tags, post.category, ...siteConfig.keywords].slice(
      0,
      12,
    ),
    authors: [{ name: post.author }],
    creator: post.author,
    publisher: siteConfig.name,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: post.title,
      description: post.description || post.excerpt,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated || post.date,
      authors: [post.author],
      url: canonicalUrl,
      siteName: siteConfig.name,
      images: [
        {
          url: fullOgImage,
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
      title: post.title,
      description: post.description || post.excerpt,
      images: [fullOgImage],
    },
  };
}

function formatScheduledBadge(iso: string | null): string {
  if (!iso) return "Coming soon";
  const [y, m, d] = iso.split("-").map(Number);
  return `Coming ${format(new Date(Date.UTC(y, m - 1, d)), "MMM d")}`;
}

export default async function SystemDesignPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getSystemDesignPost(slug);

  if (!post) notFound();

  const content = await renderMDX(post.content);
  const courseNav = getCourseLessonNavigation(slug);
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
    <article className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <ReadingProgress />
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
            {format(new Date(post.date), "MMMM d, yyyy")}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {post.readingTime}
          </span>
        </div>
      </header>

      <Separator className="mb-10" />

      <div className="prose-custom">{content}</div>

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
              <Card className="h-full border-dashed opacity-75">
                <CardContent className="p-5 text-right">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                    Next · Lesson {courseNav.next.lessonNumber} (
                    {formatScheduledBadge(courseNav.next.scheduledDate)})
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

      <div className="rounded-xl border border-border/60 bg-card p-6 text-center sm:p-8">
        <h3 className="text-lg font-semibold text-foreground">
          Enjoyed this deep dive?
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Get weekly system design and AI engineering breakdowns in your inbox.
        </p>
        <div className="mx-auto mt-4 max-w-sm">
          <NewsletterForm />
        </div>
      </div>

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
