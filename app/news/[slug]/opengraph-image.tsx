import { getAllNewsPosts, getNewsPost } from "@/lib/content";
import { OG_SIZE, renderBrandOgImage } from "@/lib/og";
import { siteConfig } from "@/lib/config";

export const alt = "AI News Briefing on Panda Coding School";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllNewsPosts().map((post) => ({ slug: post.slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getNewsPost(slug);

  return renderBrandOgImage({
    title: post?.title ?? siteConfig.name,
    category: post?.category ?? "AI News",
    footerLeft: post ? `${post.readingTime} · AI News` : "pandascodingschool.com",
  });
}
