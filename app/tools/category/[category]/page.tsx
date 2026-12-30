import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getAllTools } from "@/lib/content";
import { siteConfig } from "@/lib/config";
import { buildPageTitle, fitMetaDescription, getRenderedTitle } from "@/lib/seo";

export async function generateStaticParams() {
  const tools = getAllTools();
  const categories = new Set(
    tools.map((t) => t.category.toLowerCase().replace(/\s+/g, "-"))
  );
  return Array.from(categories).map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const matches = getAllTools().filter(
    (tool) => tool.category.toLowerCase().replace(/\s+/g, "-") === category
  );
  const label = category.replace(/-/g, " ");
  const rawTitle = `${label.charAt(0).toUpperCase() + label.slice(1)} AI Tools`;
  const title = buildPageTitle(rawTitle);
  const fullTitle = getRenderedTitle(rawTitle);
  const description = fitMetaDescription(
    `Browse honest reviews and pricing comparisons of the best ${label} tools for software developers and AI builders.`,
    "Curated by Panda Coding School."
  );
  const url = `${siteConfig.url}/tools/category/${category}`;
  return {
    title,
    description,
    ...(matches.length < 2 ? { robots: { index: false, follow: true } } : {}),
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
  };
}

export default async function ToolCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const tools = getAllTools().filter(
    (tool) => tool.category.toLowerCase().replace(/\s+/g, "-") === category
  );

  if (tools.length === 0) notFound();

  const label = category.replace(/-/g, " ");

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Link
        href="/tools"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Tools
      </Link>

      <div className="mb-12">
        <h1 className="text-3xl font-bold tracking-tight text-foreground capitalize sm:text-4xl">
          {label} Tools
        </h1>
        <p className="mt-3 text-muted-foreground">
          {tools.length} tool{tools.length !== 1 ? "s" : ""} in this category.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <Link key={tool.slug} href={`/tools/${tool.slug}`}>
            <Card className="group h-full transition-colors hover:border-primary/50">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                      {tool.name}
                    </h2>
                    <Badge variant="outline" className="mt-1 text-xs">
                      {tool.category}
                    </Badge>
                  </div>
                  {tool.rating > 0 && (
                    <span className="text-sm font-medium text-yellow-500">
                      ★ {tool.rating}
                    </span>
                  )}
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                  {tool.excerpt || tool.description}
                </p>
                <div className="mt-3 text-xs text-muted-foreground">
                  {tool.pricing}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
