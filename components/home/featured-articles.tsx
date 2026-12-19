"use client";

import Link from "next/link";
import { format } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { BlogPost } from "@/types";

export function FeaturedArticles({ posts }: { posts: BlogPost[] }) {
  const reducedMotion = useReducedMotion();

  if (posts.length === 0) return null;

  const [lead, ...rest] = posts;
  const secondary = rest.slice(0, 2);

  return (
    <section className="relative border-t border-border bg-white transition-colors dark:bg-[#0B1220]">
      <div className="mx-auto max-w-[1260px] px-6 py-20 sm:px-8 lg:py-24">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold tracking-[0.18em] text-primary">
              LATEST THINKING / 02
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
              Engineering insights worth your time.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Practical breakdowns, technical experiments and lessons from
              building modern software systems.
            </p>
          </div>

          <Link
            href="/blog"
            data-cursor="button"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-primary"
          >
            View all articles
            <ArrowRight className="h-4 w-4 text-primary" />
          </Link>
        </motion.div>

        {/* Editorial Magazine Layout: 1 Large Left + 2 Smaller Right */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Large Featured Article */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.14 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0 lg:col-span-7"
          >
            <Link
              href={`/blog/${lead.slug}`}
              data-cursor="Read"
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_12px_var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-[0_14px_32px_var(--glow-primary)]"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                {lead.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={lead.image}
                    alt={lead.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/12 to-muted">
                    <span className="font-mono text-xs uppercase tracking-widest text-primary/80">
                      {lead.category}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                <div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
                    <span className="rounded-full border border-primary/15 bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-accent-foreground">
                      {lead.category}
                    </span>
                    <span>{format(new Date(lead.date), "MMM d, yyyy")}</span>
                    <span>•</span>
                    <span>{lead.readingTime}</span>
                  </div>

                  <h3 className="mt-4 text-2xl font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-3xl">
                    {lead.title}
                  </h3>

                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {lead.excerpt}
                  </p>
                </div>

                <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-foreground group-hover:text-primary">
                  Read article
                  <ArrowRight className="h-4 w-4 text-primary transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          </motion.div>

          {/* Two Smaller Stacked Editorial Cards */}
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
            {secondary.map((post, idx) => (
              <motion.div
                key={post.slug}
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{
                  duration: 0.5,
                  delay: (idx + 1) * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex-1"
              >
                <Link
                  href={`/blog/${post.slug}`}
                  data-cursor="Read"
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_12px_var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-[0_12px_28px_var(--glow-primary)]"
                >
                  <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-muted">
                    {post.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.image}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/12 to-muted">
                        <span className="font-mono text-[10px] uppercase tracking-widest text-primary/80">
                          {post.category}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <span className="inline-block rounded-full border border-primary/15 bg-secondary px-2.5 py-0.5 font-mono text-[11px] font-medium text-accent-foreground">
                        {post.category}
                      </span>
                      <h3 className="mt-3 line-clamp-2 text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                        {post.title}
                      </h3>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
                      <span>
                        {format(new Date(post.date), "MMM d, yyyy")} •{" "}
                        {post.readingTime}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
