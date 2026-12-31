import Link from "next/link";
import { format } from "date-fns";
import { ArrowRight } from "lucide-react";
import type { BlogPost } from "@/types";
import { ArticleThumbnail } from "@/components/article-thumbnail";

export function FeaturedArticles({ posts }: { posts: BlogPost[] }) {
  if (posts.length === 0) return null;

  const [lead, ...rest] = posts;
  const secondary = rest.slice(0, 2);

  return (
    <section className="relative bg-[#131317] py-20 text-[#ECEAE6] lg:py-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div
          data-reveal=""
          className="mb-12 flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 items-center justify-center rounded-md bg-[#FFC94F] px-2 font-pixel text-[9px] text-[#17150E]">
                02
              </span>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#FFC94F]">
                NIGHT SHIFT · FEATURED DEEP DIVES
              </span>
            </div>
            <h2 className="mt-4 text-[clamp(34px,5vw,66px)] font-extrabold leading-[0.96] tracking-[-0.045em] text-[#ECEAE6]">
              Engineering insights worth your time.
            </h2>
            <p className="mt-4 text-[17px] leading-relaxed text-[#B3B0AC]">
              Long-form architecture breakdowns, Kubernetes &amp; Terraform series, and real lessons from shipping production systems.
            </p>
          </div>

          <Link
            href="/blog"
            className="btn-panda-yellow inline-flex h-[46px] items-center gap-2 rounded-[11px] px-5 text-sm font-bold"
          >
            View All Articles
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* 1 Large Dark Feature Card + 2 Stacked Dark Cards */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Link
            href={`/blog/${lead.slug}`}
            data-reveal=""
            className="group flex flex-col overflow-hidden rounded-[22px] border border-[#34333C] bg-[#1B1B21] transition-all duration-300 hover:-translate-y-1 hover:border-[#FFC94F] lg:col-span-7"
          >
            <div
              className={`relative aspect-[16/9] w-full overflow-hidden border-b border-[#34333C] ${
                lead.thumbnail ? "bg-[#F5F4EF]" : "bg-[#131317]"
              }`}
            >
              <ArticleThumbnail
                slug={lead.slug}
                title={lead.title}
                category={lead.category}
                tags={lead.tags}
                thumbnail={lead.thumbnail}
                thumbnailAlt={lead.thumbnailAlt}
                thumbnailWidth={lead.thumbnailWidth}
                thumbnailHeight={lead.thumbnailHeight}
                variant="hero"
                surface="dark"
                className="transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[#8E8A96]">
                  <span className="rounded-md bg-[#FFC94F] px-2.5 py-0.5 font-bold text-[#17150E]">
                    {lead.category}
                  </span>
                  <span>{format(new Date(lead.date), "MMM d, yyyy")}</span>
                  <span>·</span>
                  <span>{lead.readingTime}</span>
                </div>

                <h3 className="mt-4 text-2xl font-bold leading-snug tracking-tight text-[#ECEAE6] transition-colors group-hover:text-[#FFC94F] sm:text-3xl">
                  {lead.title}
                </h3>

                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#B3B0AC] sm:text-base">
                  {lead.excerpt}
                </p>
              </div>

              <div className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#FFC94F]">
                Read deep dive
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </div>
          </Link>

          <div className="flex flex-col gap-6 lg:col-span-5">
            {secondary.map((post, idx) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                data-reveal=""
                style={{ "--rd": `${(idx + 1) * 80}ms` } as React.CSSProperties}
                className="group flex flex-1 flex-col justify-between overflow-hidden rounded-[22px] border border-[#34333C] bg-[#1B1B21] transition-all duration-300 hover:-translate-y-1 hover:border-[#FFC94F]"
              >
                <div
                  className={`relative w-full overflow-hidden border-b border-[#34333C] ${
                    post.thumbnail
                      ? "aspect-video bg-[#F5F4EF]"
                      : "h-[156px] bg-[#131317]"
                  }`}
                >
                  <ArticleThumbnail
                    slug={post.slug}
                    title={post.title}
                    category={post.category}
                    tags={post.tags}
                    thumbnail={post.thumbnail}
                    thumbnailAlt={post.thumbnailAlt}
                    thumbnailWidth={post.thumbnailWidth}
                    thumbnailHeight={post.thumbnailHeight}
                    compact
                    surface="dark"
                    className="transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-[#8E8A96]">
                      <span className="rounded-md border border-[#34333C] bg-[#24242B] px-2.5 py-0.5 font-semibold text-[#FFC94F]">
                        {post.category}
                      </span>
                      <span>
                        {format(new Date(post.date), "MMM d")} · {post.readingTime}
                      </span>
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-xl font-bold leading-snug text-[#ECEAE6] transition-colors group-hover:text-[#FFC94F]">
                      {post.title}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#B3B0AC]">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#FFC94F]">
                    Read article
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
