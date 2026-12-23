import { OG_SIZE, renderBrandOgImage } from "@/lib/og";
import { siteConfig } from "@/lib/config";

export const alt = `${siteConfig.name} — Learn to Build AI Systems That Ship`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderBrandOgImage({
    title: "Learn to Build AI & Distributed Systems That Ship",
    category: "AI Engineering & System Design",
  });
}
