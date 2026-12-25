import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { BlogCard } from "@/components/blog-card";
import { getAllBlogPosts } from "@/lib/content";
import { siteConfig } from "@/lib/config";
import { buildPageTitle, fitMetaDescription, getRenderedTitle } from "@/lib/seo";

export async function generateStaticParams() {
  const posts = getAllBlogPosts();
  const tags = new Set<string>();
  posts.forEach((p) =>
    p.tags.forEach((t) => tags.add(t.toLowerCase().replace(/\s+/g, "-"))),
  );
  return Array.from(tags).map((tag) => ({ tag }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const { tag } = await params;
  const label = tag.replace(/-/g, " ");
  const rawTitle = `#${label} Articles`;
  const title = buildPageTitle(rawTitle);
  const fullTitle = getRenderedTitle(rawTitle);
  const description = fitMetaDescription(
    `Browse all engineering tutorials, architecture guides, and deep dives tagged with ${label} on ${siteConfig.name}.`,
    "Practical guides for AI and software builders."
  );
  const url = `${siteConfig.url}/blog/tag/${tag}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      siteName: siteConfig.name,
      title: fullTitle,
      description,
      url,
      images: [{ url: `${siteConfig.url}/opengraph-image`, width: 1200, height: 630, alt: fullTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [`${siteConfig.url}/opengraph-image`],
    },
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = await params;
  const decodedTag = decodeURIComponent(tag);
  const posts = getAllBlogPosts().filter((post) =>
    post.tags
      .map((t) => t.toLowerCase().replace(/\s+/g, "-"))
      .includes(decodedTag),
  );

  if (posts.length === 0) notFound();

  const label = decodedTag.replace(/-/g, " ");

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Link
        href="/blog"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Articles
      </Link>

      <div className="mb-12">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          #{label}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {posts.length} article{posts.length !== 1 ? "s" : ""} with this tag.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {posts.map((post) => (
          <BlogCard key={post.slug} post={post} showDate />
        ))}
      </div>
    </div>
  );
}
