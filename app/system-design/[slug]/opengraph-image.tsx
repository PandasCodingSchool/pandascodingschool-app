import {
  getAllSystemDesignPosts,
  getCourseLessonNavigation,
  getSystemDesignPost,
} from "@/lib/content";
import { OG_SIZE, renderBrandOgImage } from "@/lib/og";
import { siteConfig } from "@/lib/config";

export const alt = "System Design Lesson on Panda Coding School";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllSystemDesignPosts().map((post) => ({ slug: post.slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getSystemDesignPost(slug);
  const nav = getCourseLessonNavigation(slug);

  return renderBrandOgImage({
    title: post?.title ?? siteConfig.name,
    category: nav.current
      ? `Lesson ${nav.current.lessonNumber} of ${nav.totalLessons} · System Design`
      : "System Design",
    footerLeft: post ? `${post.difficulty} · ${post.readingTime}` : "pandascodingschool.com",
  });
}
