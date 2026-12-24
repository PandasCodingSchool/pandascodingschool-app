import type { Metadata } from "next";
import Link from "next/link";
import { Calendar, ExternalLink, Newspaper } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getAllNewsPosts } from "@/lib/content";
import { siteConfig } from "@/lib/config";
import { getBreadcrumbJsonLd, getWebPageJsonLd } from "@/lib/json-ld";

const title = "AI News - Daily Briefings for Builders";
const description =
  "Curated daily AI news, model releases, research breakthroughs, and developer tool updates—ranked by importance and summarized for builders.";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: `${siteConfig.url}/news`,
  },
  openGraph: {
    title: `${title} | ${siteConfig.name}`,
    description,
    type: "website",
    url: `${siteConfig.url}/news`,
    siteName: siteConfig.name,
    images: [
      {
        url: `${siteConfig.url}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} | ${siteConfig.name}`,
    description,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

export default function NewsPage() {
  const posts = getAllNewsPosts();

  const breadcrumbItems = [
    { name: "Home", url: "/" },
    { name: "AI News", url: "/news" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getWebPageJsonLd(
              "AI News - Daily Briefings for Builders",
              "Curated daily AI news, model releases, and developer tool updates.",
              "/news",
            ),
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getBreadcrumbJsonLd(breadcrumbItems)),
        }}
      />

      <div className="mb-12">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Newspaper className="h-3.5 w-3.5" />
          Curated AI Briefings
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          AI News
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Daily AI releases, research, and engineering updates—ranked by signal
          and summarized for builders.
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">
            No AI news briefings published yet. Add finished posts to{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              content/news/
            </code>{" "}
            to see them here.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link key={post.slug} href={`/news/${post.slug}`}>
              <Card className="group h-full transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5">
                <CardContent className="flex h-full flex-col p-5">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="capitalize text-xs">
                      {post.type}
                    </Badge>
                    {post.importance > 0 && (
                      <Badge
                        variant="outline"
                        className="border-primary/30 text-xs text-primary"
                      >
                        Score {Math.round(post.importance)}
                      </Badge>
                    )}
                    <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(post.date), "MMM d, yyyy")}
                    </span>
                  </div>

                  <h2 className="text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                    {post.title}
                  </h2>

                  <p className="mt-2 line-clamp-3 flex-1 text-sm text-muted-foreground">
                    {post.excerpt}
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.slice(0, 3).map((tag) => (
                        <span key={tag}>#{tag}</span>
                      ))}
                    </div>
                    {post.sources.length > 0 && (
                      <span className="inline-flex shrink-0 items-center gap-1">
                        <ExternalLink className="h-3 w-3" />
                        {post.sources.length}{" "}
                        {post.sources.length === 1 ? "source" : "sources"}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
