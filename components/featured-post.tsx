import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import type { BlogPost } from "@/types";
import { ArticleThumbnail } from "@/components/article-thumbnail";

interface FeaturedPostProps {
  post: BlogPost;
}

export function FeaturedPost({ post }: FeaturedPostProps) {
  return (
    <Link href={`/blog/${post.slug}`} className="group block">
      <article className="panda-card grid overflow-hidden rounded-[22px] lg:grid-cols-2">
        {/* Featured cover */}
        <div
          className={`relative aspect-video w-full overflow-hidden border-b border-border lg:aspect-auto lg:h-full lg:min-h-[280px] lg:border-r lg:border-b-0 ${
            post.thumbnail ? "bg-[#F5F4EF]" : "bg-[#131317]"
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
            variant="hero"
            priority
            className="transition-transform duration-500 group-hover:scale-[1.02]"
          />
        </div>

        {/* Content */}
        <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge className="rounded-md bg-[#FFC94F] px-2.5 py-0.5 font-bold text-[#17150E] hover:bg-[#FFC94F]">
              Featured
            </Badge>
            <Badge variant="secondary" className="text-xs font-semibold">
              {post.category}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {post.readingTime}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {format(new Date(post.date), "MMM d, yyyy")}
            </span>
          </div>

          <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-3xl">
            {post.title}
          </h2>

          <p className="mt-4 line-clamp-3 text-muted-foreground">
            {post.excerpt}
          </p>

          <span className="mt-6 inline-flex items-center text-sm font-bold text-primary">
            Read article
            <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </article>
    </Link>
  );
}
