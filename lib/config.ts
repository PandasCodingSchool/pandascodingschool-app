import type { NavItem } from "@/types";
import { SITE_HOST, SITE_URL } from "@/lib/site-url";

export const siteConfig = {
  name: "Panda Coding School",
  description:
    "Practical AI engineering, tools, experiments, and startup architectures. Learn to build with AI.",
  url: SITE_URL,
  host: SITE_HOST,
  author: "Panda Coding School",
  // Short and misspelled ways people search for the brand. Used in structured data.
  alternateNames: ["Panda Coding", "Panda Coders", "PandaCoding"],
  homeTitle: "Panda Coding School: Learn AI Engineering & System Design",
  homeDescription:
    "Panda Coding School teaches AI engineering with practical tutorials, a beginner system design course, and coding challenges you run in your browser.",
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

export const authorProfile = {
  name: "Panda Coding School",
  role: "AI Engineer & Builder",
  bio: "I build production AI systems and write about what actually works, what broke, and the lessons in between. Follow along for practical AI engineering, no hype.",
  avatar: "/assets/panda-avatar.png",
  twitter: "https://twitter.com/pandacodingschool",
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
