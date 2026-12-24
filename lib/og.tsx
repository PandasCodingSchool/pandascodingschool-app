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
  footerLeft = "pandascodingschool.com",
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
          background: "#0A0A0A",
          borderTop: "10px solid #37C080",
          padding: "64px 76px",
          color: "#FFFFFF",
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
              border: "2px solid #37C080",
              background: "rgba(55, 192, 128, 0.14)",
              color: "#37C080",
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
              color: "#E5E7EB",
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
            color: "#FFFFFF",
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
            borderTop: "2px solid #1F2937",
            paddingTop: 24,
            fontSize: 24,
            color: "#9CA3AF",
          }}
        >
          <div style={{ display: "flex", color: "#37C080", fontWeight: 700 }}>
            {footerLeft}
          </div>
          <div style={{ display: "flex" }}>@pandacodingschool</div>
        </div>
      </div>
    ),
    OG_SIZE
  );
}
