"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  X,
  Star,
  ArrowUpRight,
  GitCompareArrows,
  Check,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Reveal } from "@/components/reveal";
import type { Tool } from "@/types";

interface ToolsExplorerProps {
  tools: Tool[];
  categories: string[];
}

type SortOption = "rating" | "name" | "recent";

function parseReviewTime(value?: string): number {
  if (!value || value.startsWith("TODO")) return 0;
  const ts = Date.parse(value);
  return Number.isNaN(ts) ? 0 : ts;
}

export function ToolsExplorer({ tools, categories }: ToolsExplorerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>("rating");
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  const filteredTools = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const matched = tools.filter((tool) => {
      const matchesCategory =
        !activeCategory || tool.category === activeCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;

      const haystack = [
        tool.name,
        tool.excerpt,
        tool.description,
        tool.category,
        ...tool.tags,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "rating") {
        return b.rating - a.rating || a.name.localeCompare(b.name);
      }
      if (sortBy === "recent") {
        return (
          parseReviewTime(b.lastReviewed) - parseReviewTime(a.lastReviewed) ||
          a.name.localeCompare(b.name)
        );
      }
      return a.name.localeCompare(b.name);
    });
  }, [tools, query, activeCategory, sortBy]);

  const selectedTools = useMemo(
    () =>
      compareSlugs
        .map((s) => tools.find((t) => t.slug === s))
        .filter((t): t is Tool => Boolean(t)),
    [compareSlugs, tools]
  );

  function toggleCompare(slug: string) {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) {
        const next = prev.filter((s) => s !== slug);
        if (next.length < 2) setShowCompare(false);
        return next;
      }
      if (prev.length >= 3) return prev;
      return [...prev, slug];
    });
  }

  return (
    <div>
      {/* Search + Sort bar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools by name, category, or use case..."
            aria-label="Search AI tools"
            className="h-11 pl-9 pr-9 text-base"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="tools-sort"
            className="text-xs font-medium text-muted-foreground whitespace-nowrap"
          >
            Sort by:
          </label>
          <select
            id="tools-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-11 rounded-md border border-border bg-card px-3 text-sm text-foreground"
          >
            <option value="rating">Rating (high to low)</option>
            <option value="name">Name (A–Z)</option>
            <option value="recent">Recently reviewed</option>
          </select>
        </div>
      </div>

      {/* Category filters + featured comparison link */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setActiveCategory(null)}>
              <Badge variant={activeCategory === null ? "default" : "outline"}>
                All
              </Badge>
            </button>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
              >
                <Badge
                  variant={activeCategory === category ? "default" : "outline"}
                >
                  {category}
                </Badge>
              </button>
            ))}
          </div>
        )}

        <Link
          href="/tools/cursor-vs-windsurf"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <GitCompareArrows className="h-3.5 w-3.5" />
          Cursor vs Windsurf comparison
        </Link>
      </div>

      {/* Compare selection bar */}
      {compareSlugs.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <GitCompareArrows className="h-4 w-4 text-primary" />
            <span className="font-medium text-foreground">
              Compare ({compareSlugs.length}/3):
            </span>
            {selectedTools.map((t) => (
              <Badge key={t.slug} variant="secondary" className="gap-1">
                {t.name}
                <button
                  type="button"
                  onClick={() => toggleCompare(t.slug)}
                  aria-label={`Remove ${t.name} from comparison`}
                  className="ml-0.5 hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {compareSlugs.length >= 2 && (
              <Button
                size="sm"
                onClick={() => setShowCompare((prev) => !prev)}
              >
                {showCompare ? "Hide comparison" : "Compare selected"}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setCompareSlugs([]);
                setShowCompare(false);
              }}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Side-by-side comparison table */}
      {showCompare && selectedTools.length >= 2 && (
        <div className="mb-8 overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="p-4 font-semibold text-foreground">Field</th>
                {selectedTools.map((t) => (
                  <th key={t.slug} className="p-4 font-semibold text-foreground">
                    <Link
                      href={`/tools/${t.slug}`}
                      className="text-primary hover:underline"
                    >
                      {t.name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              <tr>
                <td className="p-4 font-medium text-muted-foreground">Category</td>
                {selectedTools.map((t) => (
                  <td key={t.slug} className="p-4 text-foreground">
                    {t.category}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-muted-foreground">Pricing</td>
                {selectedTools.map((t) => (
                  <td key={t.slug} className="p-4 text-foreground">
                    {t.pricing}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-muted-foreground">Rating</td>
                {selectedTools.map((t) => (
                  <td key={t.slug} className="p-4 text-foreground">
                    {t.rating > 0 ? `${t.rating} / ${t.ratingOutOf}` : "Not reviewed"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-muted-foreground">Best for</td>
                {selectedTools.map((t) => (
                  <td key={t.slug} className="p-4 text-muted-foreground">
                    {t.bestFor || "Not reviewed"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 align-top font-medium text-muted-foreground">Pros</td>
                {selectedTools.map((t) => (
                  <td key={t.slug} className="p-4 align-top text-muted-foreground">
                    {t.pros.length > 0 ? (
                      <ul className="list-disc space-y-1 pl-4">
                        {t.pros.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    ) : (
                      "Not reviewed"
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 align-top font-medium text-muted-foreground">Cons</td>
                {selectedTools.map((t) => (
                  <td key={t.slug} className="p-4 align-top text-muted-foreground">
                    {t.cons.length > 0 ? (
                      <ul className="list-disc space-y-1 pl-4">
                        {t.cons.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    ) : (
                      "Not reviewed"
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Results */}
      {filteredTools.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">
            No tools found
            {query ? (
              <>
                {" "}
                for{" "}
                <span className="font-medium text-foreground">
                  &ldquo;{query}&rdquo;
                </span>
              </>
            ) : null}
            . Try a different search or category.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {filteredTools.length} tool{filteredTools.length !== 1 ? "s" : ""}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool, i) => {
              const isSelected = compareSlugs.includes(tool.slug);
              return (
                <Reveal key={tool.slug} delay={(i % 3) * 80}>
                  <article className="flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5">
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        href={`/tools/${tool.slug}`}
                        className="group flex items-center gap-3"
                      >
                        {tool.logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={tool.logo}
                            alt={tool.name}
                            className="h-10 w-10 rounded-lg object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary ring-1 ring-primary/20">
                            {tool.name.charAt(0)}
                          </span>
                        )}
                        <div>
                          <h2 className="font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
                            {tool.name}
                          </h2>
                          <Badge variant="outline" className="mt-1 text-xs">
                            {tool.category}
                          </Badge>
                        </div>
                      </Link>
                      {tool.rating > 0 && (
                        <span className="flex shrink-0 items-center gap-0.5 text-sm font-medium text-foreground">
                          <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                          {tool.rating}/{tool.ratingOutOf}
                        </span>
                      )}
                    </div>

                    <p className="mt-3 line-clamp-2 flex-1 text-sm text-muted-foreground">
                      {tool.excerpt || tool.description}
                    </p>

                    {(tool.lastReviewed || tool.pricingCheckedOn) && (
                      <div className="mt-3 space-y-1 text-[11px] text-muted-foreground">
                        {tool.lastReviewed && (
                          <p>Last reviewed: {tool.lastReviewed}</p>
                        )}
                        {tool.pricingCheckedOn && (
                          <p>Pricing checked: {tool.pricingCheckedOn}</p>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                      <button
                        type="button"
                        onClick={() => toggleCompare(tool.slug)}
                        disabled={!isSelected && compareSlugs.length >= 3}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                          isSelected
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:text-foreground disabled:opacity-40"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                        {isSelected ? "Selected" : "Compare"}
                      </button>

                      <Link
                        href={`/tools/${tool.slug}`}
                        className="inline-flex items-center text-xs font-medium text-primary hover:underline"
                      >
                        View review
                        <ArrowUpRight className="ml-0.5 h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
