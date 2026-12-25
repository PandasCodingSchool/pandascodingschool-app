import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorkspaceClientLoader } from "@/components/explorer/workspace-loader";
import {
  getAllArchitectures,
  getArchitectureBySlug,
} from "@/lib/architectures";
import { siteConfig } from "@/lib/config";
import {
  buildPageTitle,
  fitMetaDescription,
  getRenderedTitle,
} from "@/lib/seo";

export async function generateStaticParams() {
  return getAllArchitectures().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const arch = getArchitectureBySlug(slug);
  if (!arch) return {};

  const withSuffix = `${arch.title} - Architecture Explorer`;
  const rawTitle = withSuffix.length <= 38 ? withSuffix : arch.title;
  const title = buildPageTitle(rawTitle);
  const fullTitle = getRenderedTitle(rawTitle);
  const description = fitMetaDescription(
    arch.description,
    "Interactive architecture diagram with live traffic flow simulation."
  );
  const url = `${siteConfig.url}/devops/architecture-explorer/${slug}`;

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
  };
}

export default async function ArchitectureWorkspacePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const arch = getArchitectureBySlug(slug);
  if (!arch) notFound();

  return <WorkspaceClientLoader architecture={arch} />;
}
