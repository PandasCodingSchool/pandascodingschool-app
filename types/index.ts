export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  updated?: string;
  excerpt: string;
  author: string;
  tags: string[];
  category: string;
  image?: string;
  draft?: boolean;
  readingTime: string;
  content: string;
}

export interface Tool {
  slug: string;
  name: string;
  logo?: string;
  description: string;
  excerpt: string;
  pricing: string;
  pros: string[];
  cons: string[];
  useCases: string[];
  alternatives: string[];
  tags: string[];
  category: string;
  rating: number;
  url: string;
  content: string;
}

export const CHALLENGE_DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

export type ChallengeDifficulty = (typeof CHALLENGE_DIFFICULTIES)[number];

export interface ChallengeTest {
  name: string;
  /** JavaScript function body that calls the user's function and returns a value */
  run: string;
  expected: unknown;
}

export interface ChallengeSummary {
  slug: string;
  title: string;
  excerpt: string;
  difficulty: ChallengeDifficulty;
  tags: string[];
  order: number;
}

export interface Challenge extends ChallengeSummary {
  functionName: string;
  starterCode: string;
  tests: ChallengeTest[];
  hints: string[];
  solution: string;
  relatedPost?: string;
  draft: boolean;
  content: string;
}

export interface NavItem {
  title: string;
  href: string;
}

export const BLOG_CATEGORIES = [
  "AI Tools",
  "AI Agents",
  "Architecture",
  "Voice AI",
  "Analytics",
  "Startups",
  "DevOps",
  "Tutorials",
  "Experiments",
] as const;

export const TOOL_CATEGORIES = [
  "AI Coding",
  "AI Agents",
  "Voice AI",
  "AI Search",
  "RAG",
  "AI Analytics",
  "AI Monitoring",
  "LLM Hosting",
  "Vector Databases",
  "Automation",
  "AI Design",
  "AI Video",
  "AI Productivity",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];
export type ToolCategory = (typeof TOOL_CATEGORIES)[number];
