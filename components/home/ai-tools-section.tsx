import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import type { Tool } from "@/types";

export function AIToolsSection({ tools }: { tools: Tool[] }) {
  if (tools.length === 0) return null;

  return (
    <section className="paper-surface border-t border-border py-20 lg:py-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div
          data-reveal=""
          className="mb-12 flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="panda-num-badge">03</span>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                CURATED AI TOOLS DIRECTORY
              </span>
            </div>
            <h2 className="mt-4 text-[clamp(34px,5vw,66px)] font-extrabold leading-[0.96] tracking-[-0.045em] text-foreground">
              Tools that ship real code.
            </h2>
            <p className="mt-4 text-[17px] leading-relaxed text-muted-foreground">
              Hands-on reviews of coding editors, agent frameworks, analytics, and open-weight models—no paid placements.
            </p>
          </div>

          <Link
            href="/tools"
            className="btn-panda-ink inline-flex h-[46px] items-center gap-2 rounded-[11px] px-5 text-sm font-semibold"
          >
            Browse All Tools
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool, idx) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              data-reveal=""
              style={{ "--rd": `${idx * 55}ms` } as React.CSSProperties}
              className="panda-card group flex h-full flex-col justify-between rounded-[20px] p-6"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {tool.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tool.logo}
                        alt={tool.name}
                        className="h-11 w-11 rounded-xl border border-border object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#1A1916] bg-[#FFC94F] font-mono text-base font-extrabold text-[#17150E]">
                        {tool.name.charAt(0)}
                      </span>
                    )}
                    <div>
                      <h3 className="text-lg font-bold text-foreground transition-colors group-hover:text-[var(--acc-text)]">
                        {tool.name}
                      </h3>
                      <span className="inline-block rounded-md bg-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                        {tool.category}
                      </span>
                    </div>
                  </div>

                  {tool.rating > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#1A1916]/15 bg-[#FFC94F] px-2.5 py-0.5 font-mono text-xs font-bold text-[#17150E]">
                      <Star className="h-3 w-3 fill-[#17150E] text-[#17150E]" />
                      {tool.rating.toFixed(1)}
                    </span>
                  )}
                </div>

                <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                  {tool.excerpt || tool.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5 font-mono text-xs">
                <span className="text-[var(--text-muted)]">{tool.pricing}</span>
                <span className="font-bold text-[var(--acc-text)]">
                  Read review →
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Munder Difflin style dashed summary strip */}
        <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-[22px] border border-border bg-card p-6 shadow-[var(--sh1)] lg:flex-row lg:items-center">
          <div>
            <p className="text-base font-bold text-foreground">
              Everything on Panda Coding School stays free &amp; practical.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {["100% FREE", "NO SPONSORED SCORES", "LIVE PLAYGROUND", "OPEN ROADMAP"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-dashed border-border-strong bg-secondary/60 px-3 py-1 font-mono text-[11px] font-semibold text-foreground"
                  >
                    {tag}
                  </span>
                ),
              )}
            </div>
          </div>

          <Link
            href="/tools/cursor-vs-windsurf"
            className="btn-panda-yellow inline-flex shrink-0 items-center gap-2 rounded-[11px] px-5 py-2.5 text-sm font-bold"
          >
            Cursor vs Windsurf
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
