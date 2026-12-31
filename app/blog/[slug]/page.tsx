import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Calendar, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { NewsletterInline } from "@/components/newsletter-inline";
import { ReadingProgress } from "@/components/reading-progress";
import { BackToTop } from "@/components/back-to-top";
import { TableOfContents } from "@/components/table-of-contents";
import { ArticleShare } from "@/components/article-share";
import { AuthorBio } from "@/components/author-bio";
import { ArticleChallenges } from "@/components/article-challenges";
import { Comments } from "@/components/comments";
import { FaqAccordion } from "@/components/faq-accordion";
import { ArticleThumbnail } from "@/components/article-thumbnail";
import {
  getBlogPost,
  getAllBlogPosts,
  getRelatedPosts,
  isPlaceholderBlogPost,
} from "@/lib/content";
import {
  extractTocHeadings,
  parseReadingMinutes,
  renderMDX,
  splitMdxAtMidpoint,
} from "@/lib/mdx";
import { siteConfig } from "@/lib/config";
import { format } from "date-fns";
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
  const posts = getAllBlogPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};

  const ogImage = resolveOgImage(
    post.ogImage || post.image,
    `/blog/${post.slug}/opengraph-image`
  );
  const canonicalUrl = `${siteConfig.url}/blog/${post.slug}`;
  const title = buildPageTitle(post.title, post.seoTitle);
  const fullTitle = getRenderedTitle(post.title, post.seoTitle);
  const description = fitMetaDescription(
    post.excerpt,
    `Practical ${post.category} guide by ${siteConfig.name}.`
  );
  const isPlaceholder = isPlaceholderBlogPost(
    { status: post.status, draft: post.draft },
    post.content
  );

  return {
    title,
    description,
    ...(isPlaceholder ? { robots: { index: false, follow: true } } : {}),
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
          alt: post.title,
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

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);

  if (!post) notFound();

  const [topSource, bottomSource] = splitMdxAtMidpoint(post.content, 1 / 3);
  const [topContent, bottomContent] = await Promise.all([
    renderMDX(topSource),
    bottomSource ? renderMDX(bottomSource) : Promise.resolve(null),
  ]);
  const showToc = parseReadingMinutes(post.readingTime) > 5;
  const tocHeadings = showToc ? extractTocHeadings(post.content) : [];
  const hasToc = showToc && tocHeadings.length > 0;
  const articleUrl = `${siteConfig.url}/blog/${post.slug}`;
  const relatedPosts = getRelatedPosts(slug, 3);

  // Breadcrumb structured data
  const breadcrumbItems = [
    { name: "Home", url: "/" },
    { name: "Blog", url: "/blog" },
    {
      name: post.category,
      url: `/blog/category/${post.category.toLowerCase().replace(/\s+/g, "-")}`,
    },
    { name: post.title, url: `/blog/${post.slug}` },
  ];

  return (
    <article
      className={`mx-auto px-4 py-16 sm:px-6 ${
        hasToc ? "max-w-6xl" : "max-w-4xl"
      }`}
    >
      <ReadingProgress />
      <BackToTop />
      {/* Article Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getArticleJsonLd(post)),
        }}
      />
      {/* Breadcrumb Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getBreadcrumbJsonLd(breadcrumbItems)),
        }}
      />
      <Link
        href="/blog"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Blog
      </Link>

      <header className="mb-10">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Link
            href={`/blog/category/${post.category.toLowerCase().replace(/\s+/g, "-")}`}
          >
            <Badge variant="secondary">{post.category}</Badge>
          </Link>
          {post.tags.map((tag) => (
            <Link
              key={tag}
              href={`/blog/tag/${tag.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <Badge variant="outline" className="text-xs">
                {tag}
              </Badge>
            </Link>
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
          {post.updated && post.updated.slice(0, 10) !== post.date.slice(0, 10) && (
            <span className="text-xs text-muted-foreground">
              Last updated {format(new Date(post.updated), "MMMM d, yyyy")}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {post.readingTime}
          </span>
        </div>

        <div className="mt-5">
          <ArticleShare title={post.title} url={articleUrl} />
        </div>

        <div
          className={`mt-8 w-full overflow-hidden rounded-[22px] border border-border shadow-md ${
            post.thumbnail ? "aspect-video bg-[#F5F4EF]" : "aspect-[16/7] min-h-[210px]"
          }`}
        >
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
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(getFAQJsonLd(post.faqs)),
            }}
          />
          <h2
            id="article-faq-heading"
            className="mb-4 text-2xl font-semibold tracking-tight text-foreground"
          >
            Frequently Asked Questions
          </h2>
          <FaqAccordion faqs={post.faqs} />
        </section>
      )}

      <ArticleChallenges postSlug={post.slug} />

      <Separator className="my-12" />

      {/* Author bio */}
      <AuthorBio />

      <Separator className="my-12" />

      <NewsletterInline
        title="Enjoyed this article?"
        description="Get more AI engineering insights delivered to your inbox."
      />

      <Comments />

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <div className="mt-12">
          <h3 className="mb-6 text-xl font-semibold text-foreground">
            Related Articles
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            {relatedPosts.map((related) => (
              <Link key={related.slug} href={`/blog/${related.slug}`}>
                <Card className="group h-full overflow-hidden transition-colors hover:border-primary/50">
                  {related.thumbnail && (
                    <div className="aspect-video w-full overflow-hidden border-b border-border bg-[#F5F4EF]">
                      <ArticleThumbnail
                        slug={related.slug}
                        title={related.title}
                        category={related.category}
                        tags={related.tags}
                        thumbnail={related.thumbnail}
                        thumbnailAlt={related.thumbnailAlt}
                        thumbnailWidth={related.thumbnailWidth}
                        thumbnailHeight={related.thumbnailHeight}
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                  )}
                  <CardContent className="p-4">
                    <Badge variant="secondary" className="mb-2 text-xs">
                      {related.category}
                    </Badge>
                    <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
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
