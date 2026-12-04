import { ImageResponse } from "next/og";
import { getAllChallenges, getChallenge } from "@/lib/content";
import { siteConfig } from "@/lib/config";
import { LANGUAGES } from "@/types";

export const alt = "Coding challenge on Panda Coding School";
export const size = { width: 1200, height: 630 };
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

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0d1512",
          borderTop: "12px solid #3cc283",
          padding: 80,
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, color: "#3cc283" }}>
          Coding Challenge
        </div>
        <div style={{ display: "flex", fontSize: 72, lineHeight: 1.15 }}>
          {challenge?.title ?? siteConfig.name}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, color: "#adbac7" }}>
          <div style={{ display: "flex" }}>
            {challenge ? `${challenge.difficulty} · ${LANGUAGES[challenge.language]}` : ""}
          </div>
          <div style={{ display: "flex" }}>{siteConfig.name}</div>
        </div>
      </div>
    ),
    size
  );
}
