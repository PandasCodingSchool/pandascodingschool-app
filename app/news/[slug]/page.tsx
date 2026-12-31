import { ArticleThumbnail } from "@/components/article-thumbnail";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Calendar, Clock, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { FaqAccordion } from "@/components/faq-accordion";
import { NewsletterForm } from "@/components/newsletter-form";
import { ReadingProgress } from "@/components/reading-progress";
import { getAllNewsPosts, getNewsPost } from "@/lib/content";
import { renderMDX } from "@/lib/mdx";
import { siteConfig } from "@/lib/config";
import {
  getBreadcrumbJsonLd,
  getFAQJsonLd,
  getNewsArticleJsonLd,
} from "@/lib/json-ld";
import {
  buildPageTitle,
  fitMetaDescription,
  getRenderedTitle,
} from "@/lib/seo";

export async function generateStaticParams() {
  const posts = getAllNewsPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getNewsPost(slug);
  if (!post) return {};

  const canonicalUrl = post.canonicalUrl || `${siteConfig.url}/news/${post.slug}`;
  const ogImage = `${siteConfig.url}/news/${post.slug}/opengraph-image`;
  const title = buildPageTitle(post.title, post.seoTitle);
  const fullTitle = getRenderedTitle(post.title, post.seoTitle);
  const description = fitMetaDescription(
    post.description || post.excerpt,
    "Daily AI engineering briefing from Panda Coding School."
  );

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: fullTitle,
      description,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated || post.date,
      url: canonicalUrl,
      siteName: siteConfig.name,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage],
    },
  };
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getNewsPost(slug);

  if (!post) notFound();

  const [content, answerContent] = await Promise.all([
    renderMDX(post.content),
    post.answer ? renderMDX(post.answer) : Promise.resolve(null),
  ]);
  const hasFaqInBody = /\n##\s+(?:faq|frequently asked questions)\b/i.test(
    post.content
  );

  const breadcrumbItems = [
    { name: "Home", url: "/" },
    { name: "AI News", url: "/news" },
    { name: post.title, url: `/news/${post.slug}` },
  ];

  return (
    <article className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <ReadingProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getNewsArticleJsonLd(post)),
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

      <Link
        href="/news"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to AI News
      </Link>

      <header className="mb-10">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="capitalize">
            {post.type}
          </Badge>
          {post.importance > 0 && (
            <Badge variant="outline" className="border-primary/30 text-primary">
              Importance {Math.round(post.importance)}
            </Badge>
          )}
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
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {format(new Date(post.date), "MMMM d, yyyy")}
          </span>
          {post.updated && post.updated.slice(0, 10) !== post.date.slice(0, 10) && (
            <span className="text-xs text-muted-foreground">
              Updated {format(new Date(post.updated), "MMMM d, yyyy")}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {post.readingTime}
          </span>
          {post.sources.length > 0 && (
            <span className="flex items-center gap-1.5">
              <ExternalLink className="h-3.5 w-3.5" />
              {post.sources.map((source, idx) => (
                <span key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline underline-offset-4 hover:text-primary/80"
                  >
                    {source.name}
                  </a>
                  {idx < post.sources.length - 1 ? ", " : ""}
                </span>
              ))}
            </span>
          )}
        </div>
      </header>

      <Separator className="mb-10" />
      {post.thumbnail && (
        <div className="mb-10 aspect-video overflow-hidden rounded-xl border">
          <ArticleThumbnail {...post} variant="hero" priority />
        </div>
      )}

      {answerContent && (
        <section
          aria-labelledby="news-at-a-glance"
          className="mb-10 rounded-xl border border-primary/30 bg-primary/5 p-6"
        >
          <p
            id="news-at-a-glance"
            className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary"
          >
            At a glance
          </p>
          <div className="prose-custom text-sm [&>ul]:mb-0 [&>p:last-child]:mb-0">
            {answerContent}
          </div>
        </section>
      )}

      <div className="prose-custom">{content}</div>

      {post.faqs && post.faqs.length > 0 && !hasFaqInBody && (
        <section className="mt-12">
          <h2 className="mb-5 text-2xl font-bold tracking-tight text-foreground">
            Frequently Asked Questions
          </h2>
          <FaqAccordion faqs={post.faqs} />
        </section>
      )}

      <Separator className="my-12" />

      <div className="rounded-xl border border-border/60 bg-card p-6 text-center sm:p-8">
        <h3 className="text-lg font-semibold text-foreground">
          Stay ahead of AI engineering news
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Get curated AI briefings and engineering deep-dives in your inbox.
        </p>
        <div className="mx-auto mt-4 max-w-sm">
          <NewsletterForm />
        </div>
      </div>
    </article>
  );
}
