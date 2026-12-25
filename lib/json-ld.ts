import { siteConfig } from "@/lib/config";
import { SITE_URL } from "@/lib/site-url";
import type {
  BlogPost,
  Challenge,
  NewsPost,
  SystemDesignCourse,
  SystemDesignPost,
  Tool,
} from "@/types";

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

// Organization schema (rendered on the homepage via the root layout)
export function getOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: siteConfig.name,
    alternateName: siteConfig.alternateNames,
    description: siteConfig.description,
    url: SITE_URL,
    // /public/logo.png is 759x759 (square, >= 112x112)
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/logo.png`,
      width: 759,
      height: 759,
    },
    // TODO: add https://x.com/pandacodingschool here ONLY after confirming the
    // profile exists. It is intentionally omitted from sameAs until verified.
    sameAs: [
      siteConfig.links.linkedin,
      siteConfig.links.github,
      siteConfig.links.instagram,
    ].filter(Boolean),
  };
}

// Enhanced Article schema with image support
export function getArticleJsonLd(
  post: BlogPost | SystemDesignPost,
  basePath = "/blog"
) {
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    author: {
      "@type": "Person",
      name: post.author,
      url: siteConfig.url,
    },
    datePublished: post.date,
    dateModified: post.updated || post.date,
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
      logo: {
        "@type": "ImageObject",
        url: `${siteConfig.url}/logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteConfig.url}${basePath}/${post.slug}`,
    },
    keywords: post.tags.join(", "),
    articleSection: post.category,
  };

  // Add image if available
  if (post.image) {
    jsonLd.image = {
      "@type": "ImageObject",
      url: post.image.startsWith("http")
        ? post.image
        : `${siteConfig.url}${post.image}`,
      width: 1200,
      height: 630,
    };
  }

  return jsonLd;
}

// NewsArticle schema for AI News pages
export function getNewsArticleJsonLd(post: NewsPost) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.description || post.excerpt,
    datePublished: post.date,
    dateModified: post.updated || post.date,
    author: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
      logo: {
        "@type": "ImageObject",
        url: `${siteConfig.url}/logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteConfig.url}/news/${post.slug}`,
    },
    image: {
      "@type": "ImageObject",
      url: `${siteConfig.url}/news/${post.slug}/opengraph-image`,
      width: 1200,
      height: 630,
    },
    articleSection: post.category,
  };
}

// Enhanced SoftwareApplication schema
export function getToolJsonLd(tool: Tool) {
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.name,
    description: tool.description || tool.excerpt,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    url: tool.url || `${siteConfig.url}/tools/${tool.slug}`,
    keywords: tool.tags.join(", "),
    review: {
      "@type": "Review",
      author: {
        "@type": "Organization",
        name: siteConfig.name,
        url: siteConfig.url,
      },
      reviewBody: tool.description || tool.excerpt,
    },
  };

  if (tool.lastReviewed && !tool.lastReviewed.startsWith("TODO")) {
    jsonLd.dateModified = tool.lastReviewed;
  }

  if (tool.rating > 0) {
    jsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: tool.rating,
      bestRating: 5,
      worstRating: 1,
      ratingCount: 1,
    };
  }

  if (tool.logo) {
    jsonLd.image = {
      "@type": "ImageObject",
      url: tool.logo.startsWith("http")
        ? tool.logo
        : `${siteConfig.url}${tool.logo}`,
    };
  }

  return jsonLd;
}

// Enhanced WebSite schema with search potential
export function getWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: siteConfig.name,
    alternateName: ["Panda Coding", "Panda Coding School"],
    description: siteConfig.description,
    url: SITE_URL,
    // /blog supports ?q= (see app/blog/page.tsx), so this SearchAction is real.
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/blog?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
    publisher: { "@id": ORGANIZATION_ID },
  };
}

// BreadcrumbList schema for navigation
export function getBreadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http")
        ? item.url
        : `${siteConfig.url}${item.url}`,
    })),
  };
}

// WebPage schema for generic pages
export function getWebPageJsonLd(
  title: string,
  description: string,
  url: string,
  dateModified?: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: url.startsWith("http") ? url : `${siteConfig.url}${url}`,
    dateModified: dateModified || new Date().toISOString(),
    publisher: getOrganizationJsonLd(),
  };
}

// FAQPage schema for FAQ sections
export function getFAQJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

// Course schema for /system-design
export function getSystemDesignCourseJsonLd(course: SystemDesignCourse) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description:
      "22-lesson System Design for Beginners course covering scaling, load balancers, CDNs, caching, databases, messaging, reliability, and real-world case studies.",
    url: `${siteConfig.url}/system-design`,
    provider: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseSchedule: {
        "@type": "Schedule",
        startDate: course.startDate,
        repeatFrequency: "P1D",
        repeatCount: course.totalLessons,
      },
    },
  };
}

// LearningResource schema for coding challenges
export function getChallengeJsonLd(challenge: Challenge) {
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: challenge.title,
    description: challenge.excerpt,
    learningResourceType: "Coding Challenge",
    educationalLevel: challenge.difficulty,
    programmingLanguage: challenge.language,
    url: `${siteConfig.url}/challenges/${challenge.slug}`,
    keywords: challenge.tags.join(", "),
    provider: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
  };
}
