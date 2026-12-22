import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, Layers, Network } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  getAllSystemDesignPosts,
  getBlogPostsByCategory,
} from "@/lib/content";
import { siteConfig } from "@/lib/config";
import { getBreadcrumbJsonLd, getWebPageJsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: "System Design - Distributed Systems, Caching & CDNs",
  description:
    "In-depth system design guides on Content Delivery Networks (CDNs), caching, load balancing, messaging queues, and production cloud architectures.",
  keywords: [
    "system design",
    "content delivery network",
    "cdn",
    "distributed systems",
    "caching",
    "architecture",
    ...siteConfig.keywords,
  ].slice(0, 15),
  alternates: {
    canonical: `${siteConfig.url}/system-design`,
  },
  openGraph: {
    title: "System Design - Distributed Systems & Architectures | Panda Coding School",
    description:
      "In-depth system design guides on CDNs, caching, load balancing, event-driven architecture, and scalable backends.",
    type: "website",
    url: `${siteConfig.url}/system-design`,
    siteName: siteConfig.name,
  },
};

export default function SystemDesignPage() {
  const posts = getAllSystemDesignPosts();
  const architecturePosts = getBlogPostsByCategory("Architecture");

  const breadcrumbItems = [
    { name: "Home", url: "/" },
    { name: "System Design", url: "/system-design" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getWebPageJsonLd(
              "System Design - Distributed Systems, Caching & CDNs",
              "In-depth system design guides on CDNs, caching, distributed messaging, and scalable backend infrastructure.",
              "/system-design",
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
          <Network className="h-3.5 w-3.5" />
          System Design &amp; Scale
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          System Design
        </h1>
        <p className="mt-3 max-w-3xl text-lg text-muted-foreground">
          In-depth breakdowns of how global web and AI systems stay fast and
          resilient—covering edge CDNs, caching strategies, load balancing, and
          distributed messaging.
        </p>
      </div>

      {/* Primary System Design Guides */}
      {posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">
            No system design guides published yet.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/system-design/${post.slug}`}
              className="group"
            >
              <Card className="flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5">
                {post.image && (
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-[#0B1220]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.image}
                      alt={post.imageAlt || post.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                )}
                <CardContent className="flex flex-1 flex-col p-6">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      {post.category}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="border-primary/30 text-xs text-primary"
                    >
                      {post.difficulty}
                    </Badge>
                    <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {post.readingTime}
                    </span>
                  </div>

                  <h2 className="text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                    {post.title}
                  </h2>

                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {post.excerpt}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(post.date), "MMM d, yyyy")}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      Read deep dive
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Related Architecture & Interactive Explorers */}
      {architecturePosts.length > 0 && (
        <section className="mt-16 border-t border-border pt-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                <Layers className="h-3.5 w-3.5" />
                Distributed Systems &amp; Messaging
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                More Architecture Guides
              </h2>
            </div>
            <Link
              href="/devops/architecture-explorer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Open Interactive Architecture Explorer
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {architecturePosts.map((post) => (
              <Link key={post.slug} href={`/blog/${post.slug}`} className="group">
                <Card className="h-full transition-colors hover:border-primary/50">
                  <CardContent className="flex h-full flex-col p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {post.category}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {post.readingTime}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {post.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted-foreground">
                      {post.excerpt}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
