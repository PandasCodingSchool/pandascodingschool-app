export interface FAQItem {
  question: string;
  answer: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  seoTitle?: string;
  date: string;
  updated?: string;
  excerpt: string;
  author: string;
  tags: string[];
  category: string;
  image?: string;
  thumbnail?: string;
  thumbnailAlt?: string;
  thumbnailWidth?: number;
  thumbnailHeight?: number;
  ogImage?: string;
  draft?: boolean;
  status?: string;
  readingTime: string;
  faqs?: FAQItem[];
  content: string;
}

export interface Tool {
  slug: string;
  name: string;
  logo?: string;
  thumbnail?: string;
  thumbnailAlt?: string;
  thumbnailWidth?: number;
  thumbnailHeight?: number;
  ogImage?: string;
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
  ratingOutOf: number;
  lastReviewed?: string;
  pricingCheckedOn?: string;
  bestFor?: string;
  status?: string;
  url: string;
  content: string;
}

export const CHALLENGE_DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

export type ChallengeDifficulty = (typeof CHALLENGE_DIFFICULTIES)[number];

export const LANGUAGES = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  sql: "SQL",
} as const;

export type Language = keyof typeof LANGUAGES;

export interface ChallengeTest {
  name: string;
  /**
   * JavaScript/TypeScript: function body that returns a value.
   * Python: code whose last expression is the value.
   * SQL: optional extra seed statements run before the visitor's query.
   */
  run?: string;
  expected: unknown;
}

export interface ChallengeSummary {
  slug: string;
  title: string;
  excerpt: string;
  language: Language;
  difficulty: ChallengeDifficulty;
  tags: string[];
  order: number;
  hintCount: number;
}

export interface Challenge extends ChallengeSummary {
  /** Not used by SQL challenges */
  functionName?: string;
  /** SQL schema and seed data */
  setup?: string;
  starterCode: string;
  tests: ChallengeTest[];
  hints: string[];
  solution: string;
  explanation?: string;
  relatedPost?: string;
  draft: boolean;
  content: string;
}

export interface NewsSource {
  name: string;
  url: string;
}

export interface NewsPost {
  slug: string;
  title: string;
  seoTitle?: string;
  description?: string;
  excerpt: string;
  answer?: string;
  date: string;
  updated?: string;
  category: string;
  type: string;
  importance: number;
  tags: string[];
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  sources: NewsSource[];
  canonicalUrl?: string;
  faqs?: FAQItem[];
  thumbnail?: string;
  thumbnailAlt?: string;
  thumbnailWidth?: number;
  thumbnailHeight?: number;
  ogImage?: string;
  draft?: boolean;
  readingTime: string;
  content: string;
}

export interface SystemDesignPost {
  slug: string;
  title: string;
  seoTitle?: string;
  description?: string;
  date: string;
  updated?: string;
  publishDate?: string;
  excerpt: string;
  author: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  category: string;
  tags: string[];
  image?: string;
  imageAlt?: string;
  thumbnail?: string;
  thumbnailAlt?: string;
  thumbnailWidth?: number;
  thumbnailHeight?: number;
  ogImage?: string;
  draft?: boolean;
  readingTime: string;
  faqs?: FAQItem[];
  content: string;
}

export interface CourseLessonEntry {
  lessonNumber: number;
  part: number;
  partTitle: string;
  slug: string;
  title: string;
  day: number | null;
  scheduledDate: string | null;
  goal: string;
  reelHook: string;
  published: boolean;
  post: SystemDesignPost | null;
}

export interface SystemDesignCourse {
  title: string;
  startDate: string;
  totalLessons: number;
  publishedCount: number;
  parts: {
    id: number;
    title: string;
    lessons: CourseLessonEntry[];
  }[];
  lessons: CourseLessonEntry[];
}

export interface GlobeArticleNode {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readingTime: string;
  href: string;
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
