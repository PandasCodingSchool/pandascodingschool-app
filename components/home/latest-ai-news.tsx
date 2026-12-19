import Link from "next/link";
import { format } from "date-fns";
import { ArrowRight, Newspaper } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { NewsPost } from "@/types";

export function LatestAINews({ items }: { items: NewsPost[] }) {
  if (items.length === 0) return null;

  return (
    <section className="border-t border-border bg-white transition-colors dark:bg-[#0B1220]">
      <div className="mx-auto max-w-[1260px] px-6 py-20 sm:px-8 lg:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              <Newspaper className="h-3.5 w-3.5" />
              Latest AI News
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              What is happening in AI?
            </h2>
          </div>

          <Link
            href="/news"
            data-cursor="button"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-[var(--primary-hover)]"
          >
            All AI briefings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {items.map((item) => (
            <Link
              key={item.slug}
              href={`/news/${item.slug}`}
              data-cursor="Read"
              className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-[0_2px_12px_var(--shadow-soft)] transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:bg-accent/50 hover:shadow-[0_12px_28px_var(--glow-primary)] dark:hover:bg-[#17243A]"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary" className="font-mono text-[11px] uppercase">
                  {item.type}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">
                  {format(new Date(item.date), "MMM d, yyyy")}
                </span>
              </div>

              <h3 className="mt-4 text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                {item.title}
              </h3>

              <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                {item.excerpt}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5 font-mono text-xs text-muted-foreground">
                <span>{item.readingTime}</span>
                <span className="font-semibold text-primary">Read more →</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
