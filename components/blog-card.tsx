import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import type { BlogPost } from "@/types";
import { ArticleThumbnail } from "@/components/article-thumbnail";

interface BlogCardProps {
  post: BlogPost;
  showDate?: boolean;
}

export function BlogCard({ post, showDate = false }: BlogCardProps) {
  return (
    <Link href={`/blog/${post.slug}`} className="group block h-full">
      <article className="panda-card flex h-full flex-col overflow-hidden rounded-[20px]">
        {/* Thumbnail stage */}
        <div
          className={`relative aspect-video w-full overflow-hidden border-b border-border ${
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
            className="transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col p-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge
              variant="secondary"
              className="rounded-md bg-[#FFC94F]/20 px-2.5 py-0.5 text-xs font-semibold text-[#17150E] dark:text-[#FFC94F]"
            >
              {post.category}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {post.readingTime}
            </span>
            {showDate && (
              <span className="font-mono text-xs text-muted-foreground">
                {format(new Date(post.date), "MMM d, yyyy")}
              </span>
            )}
          </div>

          <h2 className="text-base font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
            {post.title}
          </h2>

          <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted-foreground">
            {post.excerpt}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {post.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="font-mono text-xs text-muted-foreground">
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </article>
    </Link>
  );
}
