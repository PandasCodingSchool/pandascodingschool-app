import type { MetadataRoute } from "next";
import { getAllAuthors } from "@/data/authors";
import { siteConfig } from "@/lib/config";
import {
  getAllBlogPosts,
  getAllChallenges,
  getAllNewsPosts,
  getAllSystemDesignPosts,
  getAllTools,
} from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllBlogPosts();
  const newsPosts = getAllNewsPosts();
  const systemDesignPosts = getAllSystemDesignPosts();
  const tools = getAllTools();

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
  }));

  const challengeEntries: MetadataRoute.Sitemap = getAllChallenges().map(
    (challenge) => ({
      url: `${siteConfig.url}/challenges/${challenge.slug}`,
    })
  );

  const authorEntries: MetadataRoute.Sitemap = getAllAuthors().map((author) => ({
    url: `${siteConfig.url}/authors/${author.slug}`,
  }));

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
      url: `${siteConfig.url}/system-design`,
      lastModified: latestOf(systemDesignPosts),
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
      url: `${siteConfig.url}/about`,
    },
    {
      url: `${siteConfig.url}/editorial-policy`,
    },
    {
      url: `${siteConfig.url}/contact`,
    },
    {
      url: `${siteConfig.url}/newsletter`,
    },
    {
      url: `${siteConfig.url}/privacy`,
    },
    {
      url: `${siteConfig.url}/resources`,
    },
  ];

  return [
    ...staticPages,
    ...authorEntries,
    ...challengeEntries,
    ...blogEntries,
    ...systemDesignEntries,
    ...newsEntries,
    ...toolEntries,
  ];
}
