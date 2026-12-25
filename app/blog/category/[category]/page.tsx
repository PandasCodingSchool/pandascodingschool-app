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
  const categories = new Set(
    posts.map((p) => p.category.toLowerCase().replace(/\s+/g, "-")),
  );
  return Array.from(categories).map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const decodedCategory = decodeURIComponent(category);
  const label = decodedCategory.replace(/-/g, " ");
  const rawTitle = `${label.charAt(0).toUpperCase() + label.slice(1)} Articles`;
  const title = buildPageTitle(rawTitle);
  const fullTitle = getRenderedTitle(rawTitle);
  const description = fitMetaDescription(
    `Browse all ${label} articles, tutorials, and practical engineering breakdowns published on ${siteConfig.name}.`,
    "Practical code, architecture diagrams, and real-world lessons."
  );
  const url = `${siteConfig.url}/blog/category/${decodedCategory}`;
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

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const decodedCategory = decodeURIComponent(category);
  const posts = getAllBlogPosts().filter(
    (post) =>
      post.category.toLowerCase().replace(/\s+/g, "-") === decodedCategory,
  );

  if (posts.length === 0) notFound();

  const label = decodedCategory.replace(/-/g, " ");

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
        <h1 className="text-3xl font-bold tracking-tight text-foreground capitalize sm:text-4xl">
          {label}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {posts.length} article{posts.length !== 1 ? "s" : ""} in this
          category.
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
