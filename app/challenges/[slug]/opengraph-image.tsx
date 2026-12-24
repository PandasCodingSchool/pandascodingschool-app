import { getAllChallenges, getChallenge } from "@/lib/content";
import { OG_SIZE, renderBrandOgImage } from "@/lib/og";
import { siteConfig } from "@/lib/config";
import { LANGUAGES } from "@/types";

export const alt = "Coding Challenge on Panda Coding School";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllChallenges().map((challenge) => ({ slug: challenge.slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const challenge = getChallenge(slug);

  return renderBrandOgImage({
    title: challenge?.title ?? siteConfig.name,
    category: "Coding Challenge",
    footerLeft: challenge
      ? `${challenge.difficulty} · ${LANGUAGES[challenge.language]}`
      : "pandascodingschool.com",
  });
}
