import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Tool } from "@/types";

export function AIToolsSection({ tools }: { tools: Tool[] }) {
  if (tools.length === 0) return null;

  return (
    <section className="border-t border-border bg-[#EAF2FA] text-foreground transition-colors dark:bg-[#111D30]">
      <div className="mx-auto max-w-[1260px] px-6 py-20 sm:px-8 lg:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              AI Tools Directory
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Tools that make developers better.
            </h2>
          </div>

          <Link
            href="/tools"
            data-cursor="button"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-[var(--primary-hover)]"
          >
            Browse all tools
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              data-tilt=""
              data-tilt-max="5"
              data-cursor="View"
              className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-[0_2px_12px_var(--shadow-soft)] transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:bg-accent/50 hover:shadow-[0_12px_30px_var(--glow-primary)] dark:hover:bg-[#17243A]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {tool.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tool.logo}
                      alt={tool.name}
                      className="h-10 w-10 rounded-xl border border-border object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 font-mono text-sm font-bold text-primary">
                      {tool.name.charAt(0)}
                    </span>
                  )}
                  <div>
                    <h3 className="font-semibold text-foreground transition-colors group-hover:text-primary">
                      {tool.name}
                    </h3>
                    <Badge variant="secondary" className="mt-1 font-mono text-[11px]">
                      {tool.category}
                    </Badge>
                  </div>
                </div>

                {tool.rating > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 font-mono text-xs font-medium text-primary">
                    <Star className="h-3 w-3 fill-primary text-primary" />
                    {tool.rating.toFixed(1)}
                  </span>
                )}
              </div>

              <p className="mt-4 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {tool.excerpt || tool.description}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5 text-xs">
                <span className="font-mono text-muted-foreground">{tool.pricing}</span>
                <span className="font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100">
                  Read review →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
