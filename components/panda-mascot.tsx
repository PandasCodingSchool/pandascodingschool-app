"use client";

import { useState } from "react";

export type PandaVariant =
  | "glasses"
  | "headphones"
  | "coffee"
  | "cap"
  | "hoodie"
  | "bamboo"
  | "laptop"
  | "wizard";

const ACCENT_BY_VARIANT: Record<PandaVariant, string> = {
  glasses: "#FFC94F",
  headphones: "#4F9FD9",
  coffee: "#E0803A",
  cap: "#E060A8",
  hoodie: "#3FB8C4",
  bamboo: "#3F8F5E",
  laptop: "#9482D3",
  wizard: "#FFC94F",
};

/**
 * Crisp 16-bit style Pixel Panda character SVG.
 * Inspired by Munder Difflin's character sprites — built cleanly as inline SVG.
 */
export function PandaSprite({
  variant = "glasses",
  className = "",
  label,
}: {
  variant?: PandaVariant;
  className?: string;
  label?: string;
}) {
  const accent = ACCENT_BY_VARIANT[variant];

  return (
    <svg
      viewBox="0 0 24 32"
      shapeRendering="crispEdges"
      className={className}
      aria-label={label ?? `Panda ${variant}`}
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : true}
    >
      {/* Ears */}
      <rect x="4" y="2" width="4" height="4" fill="#17150E" />
      <rect x="16" y="2" width="4" height="4" fill="#17150E" />

      {/* Optional headwear */}
      {variant === "headphones" && (
        <>
          <rect x="5" y="1" width="14" height="2" fill={accent} />
          <rect x="3" y="6" width="2" height="5" fill={accent} />
          <rect x="19" y="6" width="2" height="5" fill={accent} />
        </>
      )}
      {variant === "cap" && (
        <>
          <rect x="6" y="1" width="12" height="3" fill={accent} />
          <rect x="6" y="3" width="15" height="2" fill={accent} />
        </>
      )}
      {variant === "bamboo" && (
        <>
          <rect x="5" y="4" width="14" height="2" fill={accent} />
          <rect x="19" y="3" width="3" height="2" fill={accent} />
        </>
      )}
      {variant === "wizard" && (
        <>
          <rect x="8" y="0" width="8" height="2" fill={accent} />
          <rect x="6" y="2" width="12" height="2" fill="#17150E" />
        </>
      )}

      {/* Head */}
      <rect x="5" y="4" width="14" height="10" fill="#FFFFFF" />
      <rect x="4" y="5" width="1" height="8" fill="#17150E" />
      <rect x="19" y="5" width="1" height="8" fill="#17150E" />
      <rect x="5" y="3" width="14" height="1" fill="#17150E" />
      <rect x="5" y="14" width="14" height="1" fill="#17150E" />

      {/* Eye patches */}
      <rect x="7" y="7" width="4" height="4" fill="#17150E" />
      <rect x="13" y="7" width="4" height="4" fill="#17150E" />
      {/* Eyes */}
      <rect x="8" y="8" width="2" height="2" fill="#FFFFFF" />
      <rect x="14" y="8" width="2" height="2" fill="#FFFFFF" />
      {/* Glasses */}
      {variant === "glasses" && (
        <>
          <rect x="6" y="7" width="6" height="1" fill={accent} />
          <rect x="12" y="7" width="6" height="1" fill={accent} />
          <rect x="11" y="8" width="2" height="1" fill={accent} />
        </>
      )}

      {/* Nose & smile */}
      <rect x="11" y="11" width="2" height="1" fill="#17150E" />
      <rect x="10" y="12" width="4" height="1" fill="#44423C" />

      {/* Body / Hoodie */}
      <rect x="6" y="15" width="12" height="10" fill="#17150E" />
      <rect x="8" y="16" width="8" height="7" fill={variant === "hoodie" ? accent : "#FFFFFF"} />
      {/* Badge / tie */}
      <rect x="11" y="16" width="2" height="5" fill={variant === "hoodie" ? "#17150E" : accent} />

      {/* Arms */}
      <rect x="3" y="16" width="3" height="7" fill="#17150E" />
      <rect x="18" y="16" width="3" height="7" fill="#17150E" />

      {/* Coffee prop */}
      {variant === "coffee" && (
        <>
          <rect x="19" y="19" width="4" height="4" fill={accent} />
          <rect x="20" y="17" width="1" height="1" fill="#B3B0AC" />
        </>
      )}
      {/* Laptop prop */}
      {variant === "laptop" && (
        <rect x="7" y="21" width="10" height="4" fill={accent} />
      )}

      {/* Legs / feet */}
      <rect x="6" y="25" width="5" height="5" fill="#17150E" />
      <rect x="13" y="25" width="5" height="5" fill="#17150E" />
      <rect x="5" y="29" width="6" height="2" fill="#44423C" />
      <rect x="13" y="29" width="6" height="2" fill="#44423C" />
    </svg>
  );
}

/**
 * Interactive headline sprite with hover/click speech bubble + wiggle animation.
 */
export function HeroPandaSprite({
  variant,
  quip,
  delay = "0s",
}: {
  variant: PandaVariant;
  quip: string;
  delay?: string;
}) {
  const [speaking, setSpeaking] = useState(false);

  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={`Panda character says: ${quip}`}
      onClick={() => setSpeaking((s) => !s)}
      onMouseEnter={() => setSpeaking(true)}
      onMouseLeave={() => setSpeaking(false)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setSpeaking((s) => !s);
        }
      }}
      style={{ "--bd": delay } as React.CSSProperties}
      className={`panda-hav group relative mx-[0.06em] inline-flex cursor-pointer items-center justify-center align-baseline select-none ${
        speaking ? "is-speaking" : ""
      }`}
    >
      <PandaSprite variant={variant} className="h-full w-full drop-shadow-xs" />
      <span
        aria-hidden={!speaking}
        className={`pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1A1916] px-2.5 py-1 font-mono text-[11px] font-medium tracking-normal text-white shadow-md transition-all duration-200 ${
          speaking ? "scale-100 opacity-100 -translate-y-1" : "scale-90 opacity-0"
        }`}
      >
        {quip}
        <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#1A1916]" />
      </span>
    </span>
  );
}

/**
 * Navbar 34x34 yellow rounded brand icon with crisp pixel panda face.
 */
export function PandaNavTile({ className = "" }: { className?: string }) {
  return (
    <span
      className={`panda-nav-tile inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] border border-[#E7B43E] bg-[#FFC94F] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ${className}`}
    >
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="h-5 w-5" aria-hidden="true">
        <rect x="2" y="2" width="3" height="3" fill="#17150E" />
        <rect x="11" y="2" width="3" height="3" fill="#17150E" />
        <rect x="3" y="4" width="10" height="9" fill="#FFFFFF" />
        <rect x="2" y="5" width="1" height="7" fill="#17150E" />
        <rect x="13" y="5" width="1" height="7" fill="#17150E" />
        <rect x="3" y="3" width="10" height="1" fill="#17150E" />
        <rect x="3" y="13" width="10" height="1" fill="#17150E" />
        <rect x="4" y="6" width="3" height="3" fill="#17150E" />
        <rect x="9" y="6" width="3" height="3" fill="#17150E" />
        <rect x="5" y="7" width="1" height="1" fill="#FFFFFF" />
        <rect x="10" y="7" width="1" height="1" fill="#FFFFFF" />
        <rect x="7" y="10" width="2" height="1" fill="#17150E" />
        <rect x="6" y="11" width="4" height="1" fill="#44423C" />
      </svg>
    </span>
  );
}

const LINEUP_PANDAS: Array<{ name: string; role: string; variant: PandaVariant }> = [
  { name: "Kai", role: "Systems", variant: "glasses" },
  { name: "Mochi", role: "Agents", variant: "headphones" },
  { name: "Boba", role: "DevOps", variant: "coffee" },
  { name: "Koda", role: "RAG", variant: "cap" },
  { name: "Pip", role: "Frontend", variant: "hoodie" },
  { name: "Nori", role: "K8s", variant: "bamboo" },
  { name: "Taro", role: "Infra", variant: "laptop" },
  { name: "Yuzu", role: "Architect", variant: "wizard" },
];

/**
 * Interactive hopping Panda squad standing on the groundline above the dark footer.
 */
export function PandaSquadLineup() {
  return (
    <div className="mx-auto flex max-w-[920px] items-end justify-center gap-2 px-4 sm:gap-5">
      {LINEUP_PANDAS.map((p) => (
        <div
          key={p.name}
          className="panda-lineup-item group relative flex flex-col items-center cursor-pointer"
        >
          <span className="pointer-events-none absolute -top-9 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#17150E] bg-[#1A1916] px-2 py-0.5 font-pixel text-[8px] text-[#FFC94F] opacity-0 shadow-sm transition-all duration-200 group-hover:-top-11 group-hover:opacity-100">
            {p.name} · {p.role}
          </span>
          <PandaSprite
            variant={p.variant}
            label={`${p.name} (${p.role})`}
            className="h-[52px] w-[40px] sm:h-[68px] sm:w-[52px]"
          />
        </div>
      ))}
    </div>
  );
}
