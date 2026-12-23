import type { NavItem } from "@/types";

export const siteConfig = {
  name: "Panda Coding School",
  description:
    "Practical AI engineering, tools, experiments, and startup architectures. Learn to build with AI.",
  url: "https://pandascodingschool.com",
  author: "Panda Coding School",
  // Short and misspelled ways people search for the brand. Used in structured data.
  alternateNames: ["Panda Coding", "Panda Coders", "PandaCoding"],
  homeTitle: "Panda Coding School: Learn to Build AI Systems That Ship",
  homeDescription:
    "Panda Coding School offers practical AI engineering tutorials, browser coding challenges, AI tool reviews, and system design guides for builders.",
  keywords: [
    "AI coding",
    "AI engineering",
    "AI tools",
    "machine learning",
    "software development",
    "AI agents",
    "programming tutorials",
    "developer tools",
    "tech reviews",
    "Cursor AI",
    "GitHub Copilot",
    "Claude",
    "ChatGPT",
    "AI coding assistant",
    "vector databases",
    "RAG",
    "LangChain",
    "LangGraph",
    "DevOps",
    "Learn Linux",
    "Linux for DevOps",
  ],
  links: {
    linkedin: "https://linkedin.com/company/pandacodingschool",
    github: "https://github.com/pandascodingschool",
    instagram: "https://instagram.com/pandacodingschool",
    twitter: "https://twitter.com/pandacodingschool",
  },
};

import { getPrimaryAuthor } from "@/data/authors";

const primaryAuthor = getPrimaryAuthor();

// Author profile shown on blog posts and the About page (sourced from data/authors.ts).
export const authorProfile = {
  slug: primaryAuthor.slug,
  name: primaryAuthor.name,
  role: primaryAuthor.role,
  bio: primaryAuthor.shortBio,
  avatar: primaryAuthor.photo,
  twitter: primaryAuthor.x,
};

export const mainNav: NavItem[] = [
  { title: "Home", href: "/" },
  { title: "Blog", href: "/blog" },
  { title: "System Design", href: "/system-design" },
  { title: "AI News", href: "/news" },
  { title: "Challenges", href: "/challenges" },
  { title: "Explorer", href: "/devops/architecture-explorer" },
  { title: "AI Tools", href: "/tools" },
  { title: "Resources", href: "/resources" },
  { title: "About", href: "/about" },
];
