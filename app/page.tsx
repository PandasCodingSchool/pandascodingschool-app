import type { Metadata } from "next";
import { HelpCircle } from "lucide-react";
import { FaqAccordion } from "@/components/faq-accordion";
import { HeroSection } from "@/components/home/hero-section";
import { EngineeringDomains } from "@/components/home/engineering-domains";
import { FeaturedArticles } from "@/components/home/featured-articles";
import { AIToolsSection } from "@/components/home/ai-tools-section";
import { LatestAINews } from "@/components/home/latest-ai-news";
import { EngineeringExperiments } from "@/components/home/engineering-experiments";
import { NewsletterSection } from "@/components/home/newsletter-section";
import {
  getAllBlogPosts,
  getAllChallenges,
  getAllNewsPosts,
  getAllSystemDesignPosts,
  getAllTools,
} from "@/lib/content";
import { getFAQJsonLd, getWebsiteJsonLd } from "@/lib/json-ld";
import { siteConfig } from "@/lib/config";
import type { GlobeArticleNode } from "@/types";

export const metadata: Metadata = {
  title: { absolute: siteConfig.homeTitle },
  description: siteConfig.homeDescription,
  alternates: { canonical: `${siteConfig.url}/` },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: siteConfig.homeTitle,
    description: siteConfig.homeDescription,
    url: `${siteConfig.url}/`,
    images: [
      {
        url: `${siteConfig.url}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: siteConfig.homeTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.homeTitle,
    description: siteConfig.homeDescription,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

const faqs = [
  {
    question: "What is Panda Coding School?",
    answer:
      "Panda Coding School is a resource hub for developers and engineers who want to build real AI systems. We provide practical tutorials, tool reviews, and build-in-public stories focused on AI engineering, agent architectures, and developer productivity.",
  },
  {
    question: "Who is behind Panda Coding School?",
    answer:
      "Panda Coding School is run by a team of engineers and builders who have shipped AI systems in production. We share what actually works, what failed, and lessons learned from real projects.",
  },
  {
    question: "What topics do you cover?",
    answer:
      "We cover AI coding tools (Cursor, GitHub Copilot, Claude), DevOps & Linux fundamentals with AI, agent architectures (LangGraph, RAG systems), voice AI, real-time analytics, vector databases, and startup engineering. Everything is hands-on and production-focused.",
  },
  {
    question: "Is the content free?",
    answer:
      "Yes, all our articles, tool reviews, and resources are completely free. We also offer a free newsletter with weekly AI engineering insights and exclusive tips not published on the blog.",
  },
  {
    question: "How often do you publish new content?",
    answer:
      "We publish new articles weekly, covering the latest AI tools, engineering patterns, and build-in-public updates. Newsletter subscribers get early access and exclusive content.",
  },
  {
    question: "Can I suggest a topic or tool to review?",
    answer:
      "Absolutely! We love hearing from the community. Reach out to us on Twitter @pandacodingschool or through our newsletter with your suggestions. We prioritize topics that help builders ship better AI systems.",
  },
];

export default function Home() {
  const allPosts = getAllBlogPosts();
  const allTools = getAllTools();
  const allNews = getAllNewsPosts();
  const allSystemDesign = getAllSystemDesignPosts();
  const allChallenges = getAllChallenges();
  const topicCount = new Set(allPosts.flatMap((p) => p.tags)).size;

  const globeArticles: GlobeArticleNode[] = [
    ...allSystemDesign.map((p) => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      category: "System Design",
      date: p.date,
      readingTime: p.readingTime,
      href: `/system-design/${p.slug}`,
    })),
    ...allNews.map((p) => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      category: "AI News",
      date: p.date,
      readingTime: p.readingTime,
      href: `/news/${p.slug}`,
    })),
    ...allPosts.map((p) => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      category: p.category,
      date: p.date,
      readingTime: p.readingTime,
      href: `/blog/${p.slug}`,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 6);

  return (
    <div className="flex flex-col overflow-x-clip bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getWebsiteJsonLd()),
        }}
      />

      <HeroSection
        articleCount={allPosts.length}
        toolCount={allTools.length}
        topicCount={topicCount}
        globeArticles={globeArticles}
      />

      <EngineeringDomains />

      <FeaturedArticles posts={allPosts.slice(0, 4)} />

      <AIToolsSection tools={allTools.slice(0, 6)} />

      <LatestAINews items={allNews.slice(0, 3)} />

      <EngineeringExperiments challenges={allChallenges} />

      {/* FAQ Section */}
      <section className="border-t border-border bg-white transition-colors dark:bg-[#0B1220]">
        <div className="mx-auto max-w-4xl px-6 py-20 sm:px-8">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(getFAQJsonLd(faqs)),
            }}
          />
          <div className="mb-10 text-center">
            <div className="mb-4 inline-flex rounded-full border border-border bg-card p-3">
              <HelpCircle className="h-5 w-5 text-primary" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-muted-foreground">
              Everything you need to know about Panda Coding School
            </p>
          </div>
          <FaqAccordion faqs={faqs} />
        </div>
      </section>

      <NewsletterSection />
    </div>
  );
}
