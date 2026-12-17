import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";
import {
  getAllBlogPosts,
  getAllChallenges,
  getAllNewsPosts,
  getAllTools,
} from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllBlogPosts();
  const newsPosts = getAllNewsPosts();
  const tools = getAllTools();

  const toDate = (p: { date: string; updated?: string }) =>
    new Date(p.updated || p.date);
  const latestOf = (items: { date: string; updated?: string }[]) =>
    items.length
      ? new Date(Math.max(...items.map((i) => toDate(i).getTime())))
      : undefined;
  const latest = latestOf([...posts, ...newsPosts]);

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
  }));

  const challengeEntries: MetadataRoute.Sitemap = getAllChallenges().map(
    (challenge) => ({
      url: `${siteConfig.url}/challenges/${challenge.slug}`,
    })
  );

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${siteConfig.url}/challenges`,
    },
    {
      url: `${siteConfig.url}/playground`,
    },
    {
      url: siteConfig.url,
      lastModified: latest,
    },
    {
      url: `${siteConfig.url}/blog`,
      lastModified: latest,
    },
    {
      url: `${siteConfig.url}/news`,
      lastModified: latest,
    },
    {
      url: `${siteConfig.url}/tools`,
    },
    {
      url: `${siteConfig.url}/about`,
    },
    {
      url: `${siteConfig.url}/newsletter`,
    },
    {
      url: `${siteConfig.url}/resources`,
    },
  ];

  return [
    ...staticPages,
    ...challengeEntries,
    ...blogEntries,
    ...newsEntries,
    ...toolEntries,
  ];
}
