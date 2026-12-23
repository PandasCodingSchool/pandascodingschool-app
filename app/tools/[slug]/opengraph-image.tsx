import { getAllTools, getTool } from "@/lib/content";
import { OG_SIZE, renderBrandOgImage } from "@/lib/og";
import { siteConfig } from "@/lib/config";

export const alt = "AI Tool Review on Panda Coding School";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllTools().map((tool) => ({ slug: tool.slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = getTool(slug);

  return renderBrandOgImage({
    title: tool ? `${tool.name} Review` : siteConfig.name,
    category: tool?.category ?? "AI Tools",
    footerLeft: tool ? `Pricing: ${tool.pricing}` : "pandascodingschool.com",
  });
}
