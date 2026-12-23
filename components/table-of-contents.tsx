"use client";

import { useEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export function TableOfContents({ headings }: { headings: TocHeading[] }) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (headings.length === 0) return;

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      {
        rootMargin: "-80px 0px -70% 0px",
        threshold: 0.1,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  const list = (
    <ul className="space-y-1.5 text-sm">
      {headings.map((h) => {
        const isActive = activeId === h.id;
        return (
          <li key={h.id} className={h.level === 3 ? "pl-3" : ""}>
            <a
              href={`#${h.id}`}
              onClick={() => setMobileOpen(false)}
              className={`block rounded-md px-2 py-1 leading-snug transition-colors ${
                isActive
                  ? "bg-primary/10 font-medium text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {h.text}
            </a>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {/* Mobile collapsible TOC */}
      <div className="mb-8 rounded-xl border border-border/60 bg-card lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-foreground"
        >
          <span className="inline-flex items-center gap-2">
            <List className="h-4 w-4 text-primary" />
            Table of contents
          </span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${
              mobileOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {mobileOpen && (
          <nav
            aria-label="Table of contents"
            className="border-t border-border/60 px-4 py-3"
          >
            {list}
          </nav>
        )}
      </div>

      {/* Desktop sticky sidebar TOC */}
      <aside className="hidden lg:block">
        <nav
          aria-label="Table of contents"
          className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto rounded-xl border border-border/60 bg-card p-4"
        >
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-foreground">
            <List className="h-3.5 w-3.5 text-primary" />
            On this page
          </p>
          {list}
        </nav>
      </aside>
    </>
  );
}
