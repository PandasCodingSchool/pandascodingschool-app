import fs from "fs";
import path from "path";
import matter from "gray-matter";
import readingTime from "reading-time";
import {
  LANGUAGES,
  type BlogPost,
  type Challenge,
  type CourseLessonEntry,
  type NewsPost,
  type SystemDesignCourse,
  type SystemDesignPost,
  type Tool,
} from "@/types";

const BLOG_DIR = path.join(process.cwd(), "content/blog");
const NEWS_DIR = path.join(process.cwd(), "content/news");
const SYSTEM_DESIGN_DIR = path.join(process.cwd(), "content/system-design");
const TOOLS_DIR = path.join(process.cwd(), "content/tools");
const CHALLENGES_DIR = path.join(process.cwd(), "content/challenges");

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const MIN_INDEXABLE_BLOG_WORDS = 150;

export function countBodyWords(content: string): number {
  const plain = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_~>|]/g, " ")
    .trim();
  return plain ? plain.split(/\s+/).length : 0;
}

function readThumbnailMeta(data: Record<string, unknown>) {
  return {
    thumbnail: typeof data.thumbnail === "string" ? data.thumbnail : undefined,
    thumbnailAlt:
      typeof data.thumbnailAlt === "string" ? data.thumbnailAlt : undefined,
    thumbnailWidth:
      typeof data.thumbnailWidth === "number" ? data.thumbnailWidth : undefined,
    thumbnailHeight:
      typeof data.thumbnailHeight === "number"
        ? data.thumbnailHeight
        : undefined,
    ogImage: typeof data.ogImage === "string" ? data.ogImage : undefined,
  };
}

export function isPlaceholderBlogPost(
  data: { status?: string; draft?: boolean },
  content: string
): boolean {
  if (data.draft) return true;
  if (typeof data.status === "string" && data.status.toLowerCase() === "coming-soon") {
    return true;
  }
  return countBodyWords(content) < MIN_INDEXABLE_BLOG_WORDS;
}

export function getAllBlogPosts(): BlogPost[] {
  ensureDir(BLOG_DIR);
  const files = fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith(".mdx"));

  const posts = files
    .map((filename) => {
      const filePath = path.join(BLOG_DIR, filename);
      const fileContent = fs.readFileSync(filePath, "utf-8");
      const { data, content } = matter(fileContent);

      if (isPlaceholderBlogPost(data, content)) return null;

      const slug = filename.replace(".mdx", "");
      const stats = readingTime(content);

      return {
        slug,
        title: data.title || "Untitled",
        seoTitle: data.seoTitle,
        date: data.date || new Date().toISOString(),
        updated: data.modified || data.updated,
        excerpt: data.excerpt || "",
        author: data.author || "Panda Coding School",
        tags: data.tags || [],
        category: data.category || "Tutorials",
        image: data.image,
        ...readThumbnailMeta(data),
        draft: data.draft || false,
        status: data.status,
        readingTime: stats.text,
        faqs: Array.isArray(data.faqs) ? data.faqs : undefined,
        content,
      } as BlogPost;
    })
    .filter(Boolean) as BlogPost[];

  return posts.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

export function getBlogPost(slug: string): BlogPost | null {
  ensureDir(BLOG_DIR);
  const filePath = path.join(BLOG_DIR, `${slug}.mdx`);

  if (!fs.existsSync(filePath)) return null;

  const fileContent = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(fileContent);
  if (data.draft) return null;
  const stats = readingTime(content);

  return {
    slug,
    title: data.title || "Untitled",
    seoTitle: data.seoTitle,
    date: data.date || new Date().toISOString(),
    updated: data.modified || data.updated,
    excerpt: data.excerpt || "",
    author: data.author || "Panda Coding School",
    tags: data.tags || [],
    category: data.category || "Tutorials",
    image: data.image,
    ...readThumbnailMeta(data),
    draft: data.draft || false,
    status: data.status,
    readingTime: stats.text,
    faqs: Array.isArray(data.faqs) ? data.faqs : undefined,
    content,
  };
}

export function getBlogPostsByCategory(category: string): BlogPost[] {
  return getAllBlogPosts().filter(
    (post) => post.category.toLowerCase() === category.toLowerCase()
  );
}

export function getBlogPostsByTag(tag: string): BlogPost[] {
  return getAllBlogPosts().filter((post) =>
    post.tags.map((t) => t.toLowerCase()).includes(tag.toLowerCase())
  );
}

export function getAllBlogTags(): string[] {
  const posts = getAllBlogPosts();
  const tags = new Set<string>();
  posts.forEach((post) => post.tags.forEach((tag) => tags.add(tag)));
  return Array.from(tags).sort();
}

export function getAllBlogCategories(): string[] {
  const posts = getAllBlogPosts();
  const categories = new Set<string>();
  posts.forEach((post) => categories.add(post.category));
  return Array.from(categories).sort();
}

export function getAllTools(): Tool[] {
  ensureDir(TOOLS_DIR);
  const files = fs.readdirSync(TOOLS_DIR).filter((f) => f.endsWith(".mdx"));

  const tools = files
    .map((filename) => {
      const filePath = path.join(TOOLS_DIR, filename);
      const fileContent = fs.readFileSync(filePath, "utf-8");
      const { data, content } = matter(fileContent);

      if (data.status === "draft" || data.draft) return null;

      const slug = filename.replace(".mdx", "");

      return {
        slug,
        name: data.name || data.title || "Untitled",
        logo: data.logo,
        ...readThumbnailMeta(data),
        description: data.description || "",
        excerpt: data.excerpt || "",
        pricing: data.pricing || "Unknown",
        pros: data.pros || [],
        cons: data.cons || [],
        useCases: data.useCases || [],
        alternatives: data.alternatives || [],
        tags: data.tags || [],
        category: data.category || "AI Coding",
        rating: data.rating || 0,
        ratingOutOf: data.ratingOutOf ?? 5,
        lastReviewed: data.lastReviewed,
        pricingCheckedOn: data.pricingCheckedOn,
        bestFor: data.bestFor,
        status: data.status,
        url: data.url || "",
        content,
      } as Tool;
    })
    .filter(Boolean) as Tool[];

  return tools.sort((a, b) => a.name.localeCompare(b.name));
}

export function getTool(slug: string): Tool | null {
  ensureDir(TOOLS_DIR);
  const filePath = path.join(TOOLS_DIR, `${slug}.mdx`);

  if (!fs.existsSync(filePath)) return null;

  const fileContent = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(fileContent);

  if (data.status === "draft" || data.draft) return null;

  return {
    slug,
    name: data.name || data.title || "Untitled",
    logo: data.logo,
    ...readThumbnailMeta(data),
    description: data.description || "",
    excerpt: data.excerpt || "",
    pricing: data.pricing || "Unknown",
    pros: data.pros || [],
    cons: data.cons || [],
    useCases: data.useCases || [],
    alternatives: data.alternatives || [],
    tags: data.tags || [],
    category: data.category || "AI Coding",
    rating: data.rating || 0,
    ratingOutOf: data.ratingOutOf ?? 5,
    lastReviewed: data.lastReviewed,
    pricingCheckedOn: data.pricingCheckedOn,
    bestFor: data.bestFor,
    status: data.status,
    url: data.url || "",
    content,
  };
}

export function getToolsByCategory(category: string): Tool[] {
  return getAllTools().filter(
    (tool) => tool.category.toLowerCase() === category.toLowerCase()
  );
}

export function getAllToolCategories(): string[] {
  const tools = getAllTools();
  const categories = new Set<string>();
  tools.forEach((tool) => categories.add(tool.category));
  return Array.from(categories).sort();
}

export function getRelatedPosts(
  currentSlug: string,
  limit = 3
): BlogPost[] {
  const currentPost = getBlogPost(currentSlug);
  if (!currentPost) return [];

  const allPosts = getAllBlogPosts().filter((p) => p.slug !== currentSlug);

  const scored = allPosts.map((post) => {
    const sharedTags = post.tags.filter((t) =>
      currentPost.tags.includes(t)
    ).length;
    const sameCategory = post.category === currentPost.category ? 1 : 0;
    return { post, sharedTags, sameCategory };
  });

  return scored
    .sort(
      (a, b) =>
        b.sharedTags - a.sharedTags ||
        b.sameCategory - a.sameCategory ||
        new Date(b.post.date).getTime() - new Date(a.post.date).getTime()
    )
    .slice(0, limit)
    .map((s) => s.post);
}

function readChallenge(filename: string): Challenge {
  const filePath = path.join(CHALLENGES_DIR, filename);
  const { data, content } = matter(fs.readFileSync(filePath, "utf-8"));

  // Fail the build early on a challenge that could never be solved
  const language = data.language || "javascript";
  const entry = language === "sql" ? data.setup : data.functionName;
  if (!(language in LANGUAGES) || !entry || !data.starterCode || !data.tests?.length) {
    throw new Error(
      `Challenge ${filename} needs a known language, starterCode, tests and ${
        language === "sql" ? "setup" : "functionName"
      }`
    );
  }

  return {
    slug: filename.replace(".mdx", ""),
    title: data.title || "Untitled",
    excerpt: data.excerpt || "",
    language,
    difficulty: data.difficulty || "Easy",
    tags: data.tags || [],
    order: data.order ?? 999,
    hintCount: (data.hints || []).length,
    functionName: data.functionName,
    setup: data.setup,
    starterCode: data.starterCode,
    tests: data.tests,
    hints: data.hints || [],
    solution: data.solution || "",
    explanation: data.explanation,
    relatedPost: data.relatedPost,
    draft: data.draft || false,
    content,
  };
}

export function getAllChallenges(): Challenge[] {
  ensureDir(CHALLENGES_DIR);
  return fs
    .readdirSync(CHALLENGES_DIR)
    .filter((f) => f.endsWith(".mdx"))
    .map(readChallenge)
    .filter((challenge) => !challenge.draft)
    .sort((a, b) => a.order - b.order);
}

export function getChallenge(slug: string): Challenge | null {
  return getAllChallenges().find((c) => c.slug === slug) ?? null;
}

export function getAllNewsPosts(): NewsPost[] {
  ensureDir(NEWS_DIR);
  const files = fs
    .readdirSync(NEWS_DIR)
    .filter((f) => f.endsWith(".mdx") || f.endsWith(".md"));

  const posts = files
    .map((filename) => {
      const filePath = path.join(NEWS_DIR, filename);
      const fileContent = fs.readFileSync(filePath, "utf-8");
      const { data, content } = matter(fileContent);

      if (data.draft) return null;

      const slug = filename.replace(/\.(mdx|md)$/, "");
      const stats = readingTime(content);

      return {
        slug,
        title: data.title || "Untitled",
        seoTitle: data.seoTitle,
        description: data.description,
        excerpt: data.excerpt || data.description || "",
        answer: typeof data.answer === "string" ? data.answer : undefined,
        date: data.date || new Date().toISOString(),
        updated: data.modified || data.updated,
        category: data.category || "AI News",
        type: data.type || "release",
        importance: typeof data.importance === "number" ? data.importance : 0,
        tags: Array.isArray(data.tags) ? data.tags : [],
        primaryKeyword: data.primaryKeyword,
        secondaryKeywords: Array.isArray(data.secondaryKeywords)
          ? data.secondaryKeywords
          : undefined,
        sources: Array.isArray(data.sources) ? data.sources : [],
        canonicalUrl: data.canonicalUrl,
        faqs: Array.isArray(data.faqs) ? data.faqs : undefined,
        ...readThumbnailMeta(data),
        draft: data.draft || false,
        readingTime: stats.text,
        content,
      } as NewsPost;
    })
    .filter(Boolean) as NewsPost[];

  return posts.sort((a, b) => {
    const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
    if (dateDiff !== 0) return dateDiff;
    return b.importance - a.importance;
  });
}

export function getNewsPost(slug: string): NewsPost | null {
  ensureDir(NEWS_DIR);
  const mdxPath = path.join(NEWS_DIR, `${slug}.mdx`);
  const mdPath = path.join(NEWS_DIR, `${slug}.md`);
  const filePath = fs.existsSync(mdxPath)
    ? mdxPath
    : fs.existsSync(mdPath)
      ? mdPath
      : null;

  if (!filePath) return null;

  const fileContent = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(fileContent);
  if (data.draft) return null;
  const stats = readingTime(content);

  return {
    slug,
    title: data.title || "Untitled",
    seoTitle: data.seoTitle,
    description: data.description,
    excerpt: data.excerpt || data.description || "",
    answer: typeof data.answer === "string" ? data.answer : undefined,
    date: data.date || new Date().toISOString(),
    updated: data.modified || data.updated,
    category: data.category || "AI News",
    type: data.type || "release",
    importance: typeof data.importance === "number" ? data.importance : 0,
    tags: Array.isArray(data.tags) ? data.tags : [],
    primaryKeyword: data.primaryKeyword,
    secondaryKeywords: Array.isArray(data.secondaryKeywords)
      ? data.secondaryKeywords
      : undefined,
    sources: Array.isArray(data.sources) ? data.sources : [],
    canonicalUrl: data.canonicalUrl,
    faqs: Array.isArray(data.faqs) ? data.faqs : undefined,
    ...readThumbnailMeta(data),
    draft: data.draft || false,
    readingTime: stats.text,
    content,
  };
}

const COURSE_PATH = path.join(process.cwd(), "data/system-design-course.json");

function getTodayAsiaCalcutta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Calcutta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isPublishedDateReached(publishDate?: string): boolean {
  if (!publishDate) return true;
  return publishDate.slice(0, 10) <= getTodayAsiaCalcutta();
}

export function getAllSystemDesignPosts(): SystemDesignPost[] {
  ensureDir(SYSTEM_DESIGN_DIR);
  const files = fs
    .readdirSync(SYSTEM_DESIGN_DIR)
    .filter((f) => f.endsWith(".mdx") || f.endsWith(".md"));

  const posts = files
    .map((filename) => {
      const filePath = path.join(SYSTEM_DESIGN_DIR, filename);
      const fileContent = fs.readFileSync(filePath, "utf-8");
      const { data, content } = matter(fileContent);

      if (data.draft || !isPublishedDateReached(data.publishDate)) return null;

      const slug = filename.replace(/\.(mdx|md)$/, "");
      const stats = readingTime(content);

      return {
        slug,
        title: data.title || "Untitled",
        seoTitle: data.seoTitle,
        description: data.description,
        date: data.date || new Date().toISOString(),
        updated: data.modified || data.updated,
        publishDate: data.publishDate,
        excerpt: data.excerpt || data.description || "",
        author: data.author || "Panda Coding School",
        difficulty: data.difficulty || "Beginner",
        category: data.category || "System Design",
        tags: Array.isArray(data.tags) ? data.tags : [],
        image: data.image,
        imageAlt: data.imageAlt,
        ...readThumbnailMeta(data),
        draft: data.draft || false,
        readingTime: stats.text,
        faqs: Array.isArray(data.faqs) ? data.faqs : undefined,
        content,
      } as SystemDesignPost;
    })
    .filter(Boolean) as SystemDesignPost[];

  return posts.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

export function getSystemDesignPost(slug: string): SystemDesignPost | null {
  ensureDir(SYSTEM_DESIGN_DIR);
  const mdxPath = path.join(SYSTEM_DESIGN_DIR, `${slug}.mdx`);
  const mdPath = path.join(SYSTEM_DESIGN_DIR, `${slug}.md`);
  const filePath = fs.existsSync(mdxPath)
    ? mdxPath
    : fs.existsSync(mdPath)
      ? mdPath
      : null;

  if (!filePath) return null;

  const fileContent = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(fileContent);
  if (data.draft || !isPublishedDateReached(data.publishDate)) return null;
  const stats = readingTime(content);

  return {
    slug,
    title: data.title || "Untitled",
    seoTitle: data.seoTitle,
    description: data.description,
    date: data.date || new Date().toISOString(),
    updated: data.modified || data.updated,
    publishDate: data.publishDate,
    excerpt: data.excerpt || data.description || "",
    author: data.author || "Panda Coding School",
    difficulty: data.difficulty || "Beginner",
    category: data.category || "System Design",
    tags: Array.isArray(data.tags) ? data.tags : [],
    image: data.image,
    imageAlt: data.imageAlt,
    ...readThumbnailMeta(data),
    draft: data.draft || false,
    readingTime: stats.text,
    faqs: Array.isArray(data.faqs) ? data.faqs : undefined,
    content,
  };
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function getSystemDesignCourse(): SystemDesignCourse {
  const raw = JSON.parse(fs.readFileSync(COURSE_PATH, "utf-8")) as {
    title: string;
    startDate: string;
    parts: { id: number; title: string }[];
    lessons: {
      lessonNumber: number;
      part: number;
      slug: string;
      title: string;
      day: number | null;
      goal: string;
      reelHook: string;
    }[];
  };

  const partTitles = new Map(raw.parts.map((p) => [p.id, p.title]));
  const publishedMap = new Map(
    getAllSystemDesignPosts().map((post) => [post.slug, post])
  );

  const lessons: CourseLessonEntry[] = raw.lessons.map((item) => {
    const post = publishedMap.get(item.slug) ?? null;
    const scheduledDate =
      item.day !== null ? addDaysIso(raw.startDate, item.day - 1) : null;
    return {
      ...item,
      partTitle: partTitles.get(item.part) || `Part ${item.part}`,
      scheduledDate,
      published: post !== null,
      post,
    };
  });

  const parts = raw.parts.map((p) => ({
    id: p.id,
    title: p.title,
    lessons: lessons.filter((l) => l.part === p.id),
  }));

  return {
    title: raw.title,
    startDate: raw.startDate,
    totalLessons: lessons.length,
    publishedCount: lessons.filter((l) => l.published).length,
    parts,
    lessons,
  };
}

export function getCourseLessonNavigation(slug: string): {
  current: CourseLessonEntry | null;
  prev: CourseLessonEntry | null;
  next: CourseLessonEntry | null;
  totalLessons: number;
} {
  const course = getSystemDesignCourse();
  const idx = course.lessons.findIndex((l) => l.slug === slug);
  if (idx === -1) {
    return {
      current: null,
      prev: null,
      next: null,
      totalLessons: course.totalLessons,
    };
  }
  return {
    current: course.lessons[idx],
    prev: idx > 0 ? course.lessons[idx - 1] : null,
    next: idx < course.lessons.length - 1 ? course.lessons[idx + 1] : null,
    totalLessons: course.totalLessons,
  };
}

export function getRelatedSystemDesignPosts(
  currentSlug: string,
  limit = 3
): SystemDesignPost[] {
  const currentPost = getSystemDesignPost(currentSlug);
  if (!currentPost) return [];

  const allPosts = getAllSystemDesignPosts().filter(
    (p) => p.slug !== currentSlug
  );

  const scored = allPosts.map((post) => {
    const sharedTags = post.tags.filter((t) =>
      currentPost.tags.includes(t)
    ).length;
    const sameCategory = post.category === currentPost.category ? 1 : 0;
    return { post, sharedTags, sameCategory };
  });

  return scored
    .sort(
      (a, b) =>
        b.sharedTags - a.sharedTags ||
        b.sameCategory - a.sameCategory ||
        new Date(b.post.date).getTime() - new Date(a.post.date).getTime()
    )
    .slice(0, limit)
    .map((s) => s.post);
}
