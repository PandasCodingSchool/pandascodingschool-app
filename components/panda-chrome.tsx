"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Compass,
  EyeOff,
  Mail,
  Moon,
  Sparkles,
  Sun,
  Terminal,
  Wrench,
} from "lucide-react";

/**
 * Munder-Difflin-inspired global chrome:
 * 1. Top golden scroll-progress bar + walking tiny Pixel Panda sprite
 * 2. IntersectionObserver blur-up [data-reveal] observer
 * 3. Bottom-right blinking "Pocket Panda" companion pill with quick-nav menu
 */
export function PandaChrome() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [scrollRatio, setScrollRatio] = useState(0);
  const [showBuddy, setShowBuddy] = useState(false);
  const [hiddenByUser, setHiddenByUser] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const progressEl = document.getElementById("panda-progress");

    const revealEls = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!reduced) {
      document.documentElement.classList.add("panda-anim-ready");
    }

    const revealVisible = () => {
      const vh = window.innerHeight || 900;
      for (const el of revealEls) {
        if (el.getBoundingClientRect().top < vh + 60) {
          el.setAttribute("data-reveal", "in");
        }
      }
    };

    const onScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / max));
      setScrollRatio(ratio);
      setShowBuddy(window.scrollY > 360);
      if (progressEl) {
        progressEl.style.transform = `scaleX(${ratio})`;
      }
      if (!reduced) revealVisible();
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    let io: IntersectionObserver | null = null;
    if (reduced) {
      revealEls.forEach((el) => el.setAttribute("data-reveal", "in"));
    } else if ("IntersectionObserver" in window && revealEls.length > 0) {
      revealVisible();
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.setAttribute("data-reveal", "in");
              io?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.05, rootMargin: "0px 0px 80px 0px" }
      );
      revealEls.forEach((el) => {
        if (el.getAttribute("data-reveal") !== "in") io?.observe(el);
      });
    } else {
      revealEls.forEach((el) => el.setAttribute("data-reveal", "in"));
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.documentElement.classList.remove("panda-anim-ready");
      io?.disconnect();
    };
  }, [pathname]);

  const isDark = resolvedTheme === "dark";

  return (
    <>
      {/* Top golden scroll progress bar */}
      <div id="panda-progress" className="panda-progress" aria-hidden="true" />

      {/* Walking mini Panda sprite riding the scroll bar */}
      {scrollRatio > 0.01 && (
        <div
          aria-hidden="true"
          style={{ left: `calc(${Math.min(98, scrollRatio * 100).toFixed(2)}% - 10px)` }}
          className="pointer-events-none fixed top-[3px] z-[91] hidden sm:block"
        >
          <svg viewBox="0 0 12 14" shapeRendering="crispEdges" className="h-3.5 w-3">
            <rect x="2" y="0" width="2" height="2" fill="#17150E" />
            <rect x="8" y="0" width="2" height="2" fill="#17150E" />
            <rect x="2" y="2" width="8" height="6" fill="#FFFFFF" />
            <rect x="3" y="4" width="2" height="2" fill="#17150E" />
            <rect x="7" y="4" width="2" height="2" fill="#17150E" />
            <rect x="3" y="8" width="6" height="4" fill="#17150E" />
            <rect x="3" y="12" width="2" height="2" fill="#FFC94F" />
            <rect x="7" y="12" width="2" height="2" fill="#FFC94F" />
          </svg>
        </div>
      )}

      {/* Floating Bottom-Right Pocket Panda Companion */}
      {!hiddenByUser && showBuddy && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2">
          {menuOpen && (
            <div className="flex flex-col items-end gap-1.5 pb-1">
              {[
                { label: "Blog Deep Dives", href: "/blog", icon: BookOpen },
                { label: "System Design", href: "/system-design", icon: Compass },
                { label: "Architecture Explorer", href: "/devops/architecture-explorer", icon: Sparkles },
                { label: "AI Tools", href: "/tools", icon: Wrench },
                { label: "Challenges", href: "/challenges", icon: Terminal },
                { label: "Newsletter", href: "/newsletter", icon: Mail },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex items-center gap-2 rounded-full border border-[#DEDBD2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1A1916] shadow-md transition-transform hover:-translate-x-1 dark:border-[#3A3832] dark:bg-[#1D1C19] dark:text-[#F2EFE7]"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#9E6300] dark:text-[#FFC94F]" />
                    {item.label}
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => setTheme(isDark ? "light" : "dark")}
                className="inline-flex items-center gap-2 rounded-full border border-[#DEDBD2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1A1916] shadow-md transition-transform hover:-translate-x-1 dark:border-[#3A3832] dark:bg-[#1D1C19] dark:text-[#F2EFE7]"
              >
                {isDark ? <Sun className="h-3.5 w-3.5 text-[#FFC94F]" /> : <Moon className="h-3.5 w-3.5 text-[#9E6300]" />}
                {isDark ? "Light paper mode" : "Dark slate mode"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setHiddenByUser(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#DEDBD2] bg-[#ECEAE3] px-3.5 py-1.5 text-xs font-medium text-[#6B685F] shadow-sm transition-transform hover:-translate-x-1 dark:border-[#3A3832] dark:bg-[#2A2824] dark:text-[#9D988C]"
              >
                <EyeOff className="h-3.5 w-3.5" />
                Hide panda
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label="Open Pocket Panda quick menu"
            className="group relative inline-flex h-12 items-center gap-2.5 rounded-full border border-[#17150E] bg-[#FFC94F] px-4 text-[#17150E] shadow-[0_8px_24px_rgba(26,25,22,0.22)] transition-transform duration-200 hover:scale-105 active:scale-95"
          >
            {/* Panda Ears */}
            <span className="absolute -top-1.5 left-3 h-3 w-3 rounded-full bg-[#17150E]" aria-hidden="true" />
            <span className="absolute -top-1.5 left-9 h-3 w-3 rounded-full bg-[#17150E]" aria-hidden="true" />
            {/* Blinking Panda Eyes */}
            <span className="flex items-center gap-2" aria-hidden="true">
              <span className="panda-eye-blink h-3.5 w-1 rounded-full bg-[#17150E]" />
              <span className="panda-eye-blink h-3.5 w-1 rounded-full bg-[#17150E]" />
            </span>
            <span className="font-mono text-xs font-bold tracking-tight">
              {menuOpen ? "Close" : "Ask Panda"}
            </span>
          </button>
        </div>
      )}
    </>
  );
}
