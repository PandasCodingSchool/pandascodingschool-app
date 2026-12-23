"use client";

import type { ReactNode, MouseEvent } from "react";
import { cn } from "@/lib/utils";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
}

export function SpotlightCard({ children, className }: SpotlightCardProps) {
  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--mx", `${x}px`);
    e.currentTarget.style.setProperty("--my", `${y}px`);
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      className={cn(
        "spotlight-card rounded-2xl border border-border/70 bg-card/75 backdrop-blur-md",
        className
      )}
    >
      {children}
    </div>
  );
}
