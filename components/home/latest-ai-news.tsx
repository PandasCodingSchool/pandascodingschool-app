import Link from "next/link";
import { format } from "date-fns";
import { ArrowRight } from "lucide-react";
import type { NewsPost } from "@/types";

const TAPE_COLORS = ["#4F9FD9", "#E0803A", "#3F8F5E"];

export function LatestAINews({ items }: { items: NewsPost[] }) {
  if (items.length === 0) return null;

  return (
    <section className="relative bg-[#FFC94F] py-20 text-[#17150E] lg:py-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div
          data-reveal=""
          className="mb-12 flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 items-center justify-center rounded-md bg-[#17150E] px-2 font-pixel text-[9px] text-[#FFC94F]">
                04
              </span>
              <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#17150E]">
                DAILY BRIEFINGS · LATEST AI NEWS
              </span>
            </div>
            <h2 className="mt-4 text-[clamp(34px,5vw,66px)] font-extrabold leading-[0.96] tracking-[-0.045em] text-[#17150E]">
              What is happening in AI?
            </h2>
            <p className="mt-4 text-[17px] font-medium leading-relaxed text-[#17150E]/85">
              Fact-checked model launches, security takeaways, and developer SDK updates—filtered for signal over hype.
            </p>
          </div>

          <Link
            href="/news"
            className="btn-panda-ink inline-flex h-[46px] items-center gap-2 rounded-[11px] px-5 text-sm font-bold"
          >
            All AI Briefings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Munder Difflin style Washi-Tape Pinned Note Cards */}
        <div className="grid gap-6 pt-3 md:grid-cols-3">
          {items.map((item, idx) => {
            const tape = TAPE_COLORS[idx % TAPE_COLORS.length];
            const tilt =
              idx === 0
                ? "md:-rotate-1 hover:rotate-0"
                : idx === 1
                  ? "md:rotate-1 hover:rotate-0"
                  : "md:-rotate-[0.6deg] hover:rotate-0";

            return (
              <Link
                key={item.slug}
                href={`/news/${item.slug}`}
                data-reveal=""
                style={{ "--rd": `${idx * 75}ms` } as React.CSSProperties}
                className={`group relative flex h-full flex-col rounded-[18px] border-2 border-[#1A1916] bg-white p-6 text-[#1A1916] shadow-[0_10px_28px_rgba(26,25,22,0.14)] transition-all duration-300 hover:-translate-y-1.5 ${tilt}`}
              >
                {/* Pinned Washi Tape Strip */}
                <span
                  aria-hidden="true"
                  style={{ background: tape }}
                  className="panda-washi-tape pointer-events-none absolute -top-3 left-1/2 h-5 w-24 -translate-x-1/2 opacity-90"
                />

                <div className="mt-2 flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="rounded-md bg-[#17150E] px-2 py-0.5 font-bold uppercase text-[#FFC94F]">
                    {item.type}
                  </span>
                  <span className="font-semibold text-[#6B685F]">
                    {format(new Date(item.date), "MMM d, yyyy")}
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-extrabold leading-snug text-[#1A1916] group-hover:underline">
                  {item.title}
                </h3>

                <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-[#44423C]">
                  {item.excerpt}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-[#DEDBD2] pt-3.5 font-mono text-xs">
                  <span className="text-[#6B685F]">{item.readingTime}</span>
                  <span className="font-bold text-[#17150E]">Read briefing →</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
