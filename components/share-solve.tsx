"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/config";

interface ShareSolveProps {
  slug: string;
  title: string;
  streak: number;
  elapsedMinutes?: number;
}

/** Draws a square-friendly "I solved it" image the visitor can attach to a post */
function downloadCard({ slug, title, streak }: ShareSolveProps) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext("2d");
  if (!context) return;

  context.fillStyle = "#0d1512";
  context.fillRect(0, 0, 1200, 630);
  context.fillStyle = "#3cc283";
  context.fillRect(0, 0, 1200, 12);
  context.font = "600 36px sans-serif";
  context.fillText("I solved a coding challenge", 80, 130);

  context.fillStyle = "#ffffff";
  context.font = "700 64px sans-serif";
  const lines: string[] = [""];
  for (const word of title.split(" ")) {
    const line = `${lines[lines.length - 1]} ${word}`.trim();
    if (context.measureText(line).width > 1040 && lines[lines.length - 1]) {
      lines.push(word);
    } else {
      lines[lines.length - 1] = line;
    }
  }
  lines.slice(0, 3).forEach((line, i) => context.fillText(line, 80, 250 + i * 80));

  context.fillStyle = "#adbac7";
  context.font = "400 32px sans-serif";
  if (streak > 0) context.fillText(`${streak} day streak`, 80, 500);
  context.fillText(`${siteConfig.name}  |  ${new URL(siteConfig.url).host}`, 80, 560);

  const link = document.createElement("a");
  link.download = `solved-${slug}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function ShareSolve(props: ShareSolveProps) {
  const { slug, title, elapsedMinutes } = props;
  const [copied, setCopied] = useState(false);
  const url = `${siteConfig.url}/challenges/${slug}`;
  const timePart =
    typeof elapsedMinutes === "number" && elapsedMinutes > 0
      ? ` in ${elapsedMinutes} ${elapsedMinutes === 1 ? "minute" : "minutes"}`
      : "";
  const text = `I solved "${title}"${timePart} on ${siteConfig.name}.`;

  function open(network: "linkedin" | "x") {
    const target =
      network === "linkedin"
        ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
        : `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(target, "_blank", "noopener,noreferrer");
    track("challenge_share", { slug, network });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
    } catch {
      window.prompt("Copy this text", `${text} ${url}`);
    }
  }

  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
        <Share2 className="h-4 w-4 text-primary" /> Share your win
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => open("linkedin")}>
          LinkedIn
        </Button>
        <Button variant="outline" size="sm" onClick={() => open("x")}>
          X
        </Button>
        <Button variant="outline" size="sm" onClick={copy}>
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Share result"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            downloadCard(props);
            track("challenge_share", { slug, network: "image" });
          }}
        >
          <Download /> Download card
        </Button>
      </div>
    </div>
  );
}
