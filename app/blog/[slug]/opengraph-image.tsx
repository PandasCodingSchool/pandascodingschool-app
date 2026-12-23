import { getAllBlogPosts, getBlogPost } from "@/lib/content";
import { OG_SIZE, renderBrandOgImage } from "@/lib/og";
import { siteConfig } from "@/lib/config";

export const alt = "Article on Panda Coding School";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllBlogPosts().map((post) => ({ slug: post.slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);

  return renderBrandOgImage({
    title: post?.title ?? siteConfig.name,
    category: post?.category ?? "Engineering Blog",
    footerLeft: post ? `${post.readingTime} · Blog` : "pandascodingschool.com",
  });
}
