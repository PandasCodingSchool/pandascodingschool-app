import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";
import { getAllArchitectures } from "@/lib/architectures";
import {
  getAllBlogPosts,
  getAllChallenges,
  getAllNewsPosts,
  getAllSystemDesignPosts,
  getAllToolCategories,
  getAllTools,
  getToolsByCategory,
} from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllBlogPosts();
  const newsPosts = getAllNewsPosts();
  const systemDesignPosts = getAllSystemDesignPosts();
  const tools = getAllTools();
  const architectures = getAllArchitectures();

  const toDate = (p: { date: string; updated?: string }) =>
    new Date(p.updated || p.date);
  const latestOf = (items: { date: string; updated?: string }[]) =>
    items.length
      ? new Date(Math.max(...items.map((i) => toDate(i).getTime())))
      : undefined;
  const latest = latestOf([...posts, ...newsPosts, ...systemDesignPosts]);

  const systemDesignEntries: MetadataRoute.Sitemap = systemDesignPosts.map(
    (post) => ({
      url: `${siteConfig.url}/system-design/${post.slug}`,
      lastModified: new Date(post.updated || post.date),
    })
  );

  const newsEntries: MetadataRoute.Sitemap = newsPosts.map((post) => ({
    url: `${siteConfig.url}/news/${post.slug}`,
    lastModified: new Date(post.updated || post.date),
  }));

  const blogEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${siteConfig.url}/blog/${post.slug}`,
    lastModified: new Date(post.updated || post.date),
  }));

  const toolEntries: MetadataRoute.Sitemap = tools.map((tool) => ({
    url: `${siteConfig.url}/tools/${tool.slug}`,
    ...(tool.lastReviewed && !tool.lastReviewed.startsWith("TODO")
      ? { lastModified: new Date(tool.lastReviewed) }
      : {}),
  }));

  // Include only indexable tool category hubs (>= 2 published tools)
  const toolCategoryEntries: MetadataRoute.Sitemap = getAllToolCategories()
    .filter((category) => getToolsByCategory(category).length >= 2)
    .map((category) => ({
      url: `${siteConfig.url}/tools/category/${category.toLowerCase().replace(/\s+/g, "-")}`,
    }));

  const challengeEntries: MetadataRoute.Sitemap = getAllChallenges().map(
    (challenge) => ({
      url: `${siteConfig.url}/challenges/${challenge.slug}`,
    })
  );

  const explorerEntries: MetadataRoute.Sitemap = architectures.map((arch) => ({
    url: `${siteConfig.url}/devops/architecture-explorer/${arch.slug}`,
  }));

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: siteConfig.url,
      lastModified: latest,
    },
    {
      url: `${siteConfig.url}/blog`,
      lastModified: latest,
    },
    {
      url: `${siteConfig.url}/system-design`,
      lastModified: latestOf(systemDesignPosts),
    },
    {
      url: `${siteConfig.url}/devops/architecture-explorer`,
    },
    {
      url: `${siteConfig.url}/news`,
      lastModified: latest,
    },
    {
      url: `${siteConfig.url}/tools`,
    },
    {
      url: `${siteConfig.url}/tools/cursor-vs-windsurf`,
    },
    {
      url: `${siteConfig.url}/challenges`,
    },
    {
      url: `${siteConfig.url}/playground`,
    },
    {
      url: `${siteConfig.url}/resources`,
    },
    {
      url: `${siteConfig.url}/about`,
    },
    {
      url: `${siteConfig.url}/newsletter`,
    },
    {
      url: `${siteConfig.url}/privacy`,
    },
  ];

  return [
    ...staticPages,
    ...explorerEntries,
    ...challengeEntries,
    ...blogEntries,
    ...systemDesignEntries,
    ...newsEntries,
    ...toolEntries,
    ...toolCategoryEntries,
  ];
}
