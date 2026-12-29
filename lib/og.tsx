import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/config";

export const OG_SIZE = { width: 1200, height: 630 };

let cachedLogoDataUri: string | null = null;

function getLogoDataUri(): string | null {
  if (cachedLogoDataUri) return cachedLogoDataUri;
  try {
    const logoPath = path.join(process.cwd(), "public", "favicon.png");
    const buf = fs.readFileSync(logoPath);
    cachedLogoDataUri = `data:image/png;base64,${buf.toString("base64")}`;
    return cachedLogoDataUri;
  } catch {
    return null;
  }
}

export function renderBrandOgImage({
  title,
  category,
  footerLeft = siteConfig.host,
}: {
  title: string;
  category: string;
  footerLeft?: string;
}) {
  const logoSrc = getLogoDataUri();
  const cleanTitle = title.length > 96 ? `${title.slice(0, 93).trimEnd()}...` : title;
  const fontSize = cleanTitle.length > 62 ? 52 : cleanTitle.length > 42 ? 60 : 68;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F5F4EF",
          borderTop: "12px solid #FFC94F",
          padding: "64px 76px",
          color: "#1A1916",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Row: Category Badge + Site Brand */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              border: "2px solid #E7B43E",
              background: "#FFC94F",
              color: "#17150E",
              borderRadius: 999,
              padding: "10px 24px",
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            {category}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 28,
              fontWeight: 700,
              color: "#1A1916",
            }}
          >
            {logoSrc && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoSrc}
                alt={siteConfig.name}
                width={44}
                height={44}
                style={{ borderRadius: 10 }}
              />
            )}
            <span>{siteConfig.name}</span>
          </div>
        </div>

        {/* Center Title (2-3 lines max, no overflow) */}
        <div
          style={{
            display: "flex",
            fontSize,
            fontWeight: 800,
            lineHeight: 1.16,
            letterSpacing: "-0.02em",
            color: "#1A1916",
            maxHeight: 260,
            overflow: "hidden",
          }}
        >
          {cleanTitle}
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #DEDBD2",
            paddingTop: 24,
            fontSize: 24,
            color: "#44423C",
          }}
        >
          <div style={{ display: "flex", color: "#8A5A00", fontWeight: 700 }}>
            {footerLeft}
          </div>
          <div style={{ display: "flex" }}>@pandacodingschool</div>
        </div>
      </div>
    ),
    OG_SIZE
  );
}
