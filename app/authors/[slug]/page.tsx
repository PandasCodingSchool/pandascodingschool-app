import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Clock, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  getAllAuthors,
  getAuthorBySlug,
  resolvePostAuthor,
} from "@/data/authors";
import {
  getAllBlogPosts,
  getAllNewsPosts,
  getAllSystemDesignPosts,
} from "@/lib/content";
import { siteConfig } from "@/lib/config";
import { getBreadcrumbJsonLd, getPersonJsonLd } from "@/lib/json-ld";
import { buildPageTitle, fitMetaDescription, getRenderedTitle } from "@/lib/seo";

interface AuthorPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllAuthors().map((author) => ({ slug: author.slug }));
}

export async function generateMetadata({
  params,
}: AuthorPageProps): Promise<Metadata> {
  const { slug } = await params;
  const author = getAuthorBySlug(slug);
  if (!author) return {};

  const titleMeta = buildPageTitle(author.name);
  const titleStr = getRenderedTitle(author.name);
  const description = fitMetaDescription(
    `${author.name} (${author.role}) writes practical AI engineering guides, system design lessons, and tool reviews at Panda Coding School.`
  );
  const url = `${siteConfig.url}/authors/${author.slug}`;

  return {
    title: titleMeta,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: titleStr,
      description,
      type: "profile",
      url,
      siteName: siteConfig.name,
      images: [
        {
          url: `${siteConfig.url}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: author.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: titleStr,
      description,
      images: [`${siteConfig.url}/opengraph-image`],
    },
  };
}

export default async function AuthorProfilePage({ params }: AuthorPageProps) {
  const { slug } = await params;
  const author = getAuthorBySlug(slug);
  if (!author) notFound();

  const blogPosts = getAllBlogPosts()
    .filter((p) => resolvePostAuthor(p.author).slug === author.slug)
    .map((p) => ({
      title: p.title,
      slug: `/blog/${p.slug}`,
      date: p.date,
      readingTime: p.readingTime,
      excerpt: p.excerpt,
      kind: "Article",
    }));

  const lessons = getAllSystemDesignPosts()
    .filter((p) => resolvePostAuthor(p.author).slug === author.slug)
    .map((p) => ({
      title: p.title,
      slug: `/system-design/${p.slug}`,
      date: p.date,
      readingTime: p.readingTime,
      excerpt: p.excerpt,
      kind: "System Design",
    }));

  const newsPosts = getAllNewsPosts()
    .filter(() => resolvePostAuthor().slug === author.slug)
    .map((p) => ({
      title: p.title,
      slug: `/news/${p.slug}`,
      date: p.date,
      readingTime: p.readingTime,
      excerpt: p.excerpt,
      kind: "AI News",
    }));

  const allAuthored = [...blogPosts, ...lessons, ...newsPosts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getPersonJsonLd(author)),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getBreadcrumbJsonLd([
              { name: "Home", url: "/" },
              { name: "About", url: "/about" },
              { name: author.name, url: `/authors/${author.slug}` },
            ])
          ),
        }}
      />

      <Link
        href="/blog"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to articles
      </Link>

      <header className="flex flex-col items-start gap-6 rounded-2xl border border-border/60 bg-card p-6 sm:flex-row sm:items-center sm:p-8">
        <Image
          src={author.photo}
          alt={author.name}
          width={96}
          height={96}
          className="h-24 w-24 shrink-0 rounded-2xl object-cover ring-2 ring-primary/20"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-primary">
            Author Profile
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {author.name}
          </h1>
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            {author.role}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {author.bio}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            <strong className="text-foreground">Background:</strong>{" "}
            {author.credentials}
          </p>
          <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium">
            <a
              href={author.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              LinkedIn
            </a>
            <a
              href={author.github}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              GitHub
            </a>
            <a
              href={author.x}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              X
            </a>
            <a
              href={`mailto:${author.email}`}
              className="text-primary hover:underline"
            >
              {author.email}
            </a>
          </div>
        </div>
      </header>

      <section className="mt-12" aria-labelledby="author-posts-heading">
        <h2
          id="author-posts-heading"
          className="text-xl font-bold tracking-tight text-foreground"
        >
          Published Work ({allAuthored.length})
        </h2>
        <div className="mt-6 grid gap-4">
          {allAuthored.map((item) => (
            <Link key={item.slug} href={item.slug} className="group">
              <Card className="transition-colors hover:border-primary/50">
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">{item.kind}</Badge>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(item.date), "MMM d, yyyy")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {item.readingTime}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                    {item.title}
                  </h3>
                  {item.excerpt && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {item.excerpt}
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
