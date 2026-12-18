import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorkspaceClientLoader } from "@/components/explorer/workspace-loader";
import {
  getAllArchitectures,
  getArchitectureBySlug,
} from "@/lib/architectures";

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
  return {
    title: `${arch.title} — Panda Architecture Explorer`,
    description: arch.description,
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
