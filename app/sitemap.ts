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

  const newsEntries: MetadataRoute.Sitemap = newsPosts.map((post) => ({
    url: `${siteConfig.url}/news/${post.slug}`,
    lastModified: new Date(post.updated || post.date),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const blogEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${siteConfig.url}/blog/${post.slug}`,
    lastModified: new Date(post.updated || post.date),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const toolEntries: MetadataRoute.Sitemap = tools.map((tool) => ({
    url: `${siteConfig.url}/tools/${tool.slug}`,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const challengeEntries: MetadataRoute.Sitemap = getAllChallenges().map(
    (challenge) => ({
      url: `${siteConfig.url}/challenges/${challenge.slug}`,
      changeFrequency: "monthly",
      priority: 0.8,
    })
  );

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${siteConfig.url}/challenges`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/playground`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: siteConfig.url,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteConfig.url}/blog`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/news`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/tools`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${siteConfig.url}/newsletter`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteConfig.url}/resources`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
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
