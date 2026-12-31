import Image from "next/image";
import { AnimatedBlogThumbnail } from "@/components/animated-blog-thumbnail";

interface ArticleThumbnailProps {
  slug: string;
  title: string;
  category: string;
  tags?: string[];
  thumbnail?: string;
  thumbnailAlt?: string;
  thumbnailWidth?: number;
  thumbnailHeight?: number;
  className?: string;
  variant?: "card" | "hero";
  compact?: boolean;
  surface?: "auto" | "dark";
  priority?: boolean;
  sizes?: string;
}

/**
 * Renders an approved pixel-art 16:9 thumbnail when present in article metadata,
 * falling back seamlessly to the branded AnimatedBlogThumbnail stage otherwise.
 */
export function ArticleThumbnail({
  slug,
  title,
  category,
  tags = [],
  thumbnail,
  thumbnailAlt,
  thumbnailWidth = 1200,
  thumbnailHeight = 675,
  className = "",
  variant = "card",
  compact = false,
  surface = "auto",
  priority = false,
  sizes,
}: ArticleThumbnailProps) {
  if (thumbnail) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#F5F4EF]">
        <Image
          src={thumbnail}
          alt={thumbnailAlt || title}
          width={thumbnailWidth}
          height={thumbnailHeight}
          priority={priority}
          sizes={
            sizes ||
            (variant === "hero"
              ? "(max-width: 1024px) 100vw, 896px"
              : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw")
          }
          className={`h-full w-full object-cover ${className}`}
        />
      </div>
    );
  }

  return (
    <AnimatedBlogThumbnail
      slug={slug}
      title={title}
      category={category}
      tags={tags}
      variant={variant}
      compact={compact}
      surface={surface}
      className={className}
    />
  );
}
