import type { Metadata } from "next";
import { BlogSearch } from "@/components/blog-search";
import { getAllBlogPosts, getAllBlogCategories } from "@/lib/content";
import { siteConfig } from "@/lib/config";
import { getBreadcrumbJsonLd, getWebPageJsonLd } from "@/lib/json-ld";

const title = "Blog - AI Engineering & Architecture Guides";
const description =
  "Deep dives into AI engineering, developer tools, cloud infrastructure, and real-world system architectures for builders who ship.";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: `${siteConfig.url}/blog`,
  },
  openGraph: {
    title: `${title} | ${siteConfig.name}`,
    description,
    type: "website",
    url: `${siteConfig.url}/blog`,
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
    site: "@pandacodingschool",
    creator: "@pandacodingschool",
    title: `${title} | ${siteConfig.name}`,
    description,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const initialQuery = q ?? "";

  // Strip heavy content fields to keep the client search payload small
  const posts = getAllBlogPosts().map((post) => ({
    ...post,
    content: "",
    faqs: undefined,
  }));
  const categories = getAllBlogCategories();

  // Structured data
  const breadcrumbItems = [
    { name: "Home", url: "/" },
    { name: "Blog", url: "/blog" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      {/* WebPage Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getWebPageJsonLd(
              "Blog - AI Engineering Tutorials & Reviews",
              "Deep dives into AI engineering, tools, architectures, and build-in-public stories.",
              "/blog",
            ),
          ),
        }}
      />
      {/* Breadcrumb Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getBreadcrumbJsonLd(breadcrumbItems)),
        }}
      />
      <div className="mb-12">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Blog
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          AI engineering, tools, architectures, and build-in-public stories.
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">
            No articles yet. Check back soon!
          </p>
        </div>
      ) : (
        <BlogSearch
          key={initialQuery}
          posts={posts}
          categories={categories}
          initialQuery={initialQuery}
        />
      )}
    </div>
  );
}
