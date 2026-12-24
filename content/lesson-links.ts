export interface LessonLinkMapping {
  challenges: string[];
  articles: string[];
}

/**
 * Maps System Design lesson slugs to matching coding challenges and blog deep-dives.
 */
export const LESSON_LINKS: Record<string, LessonLinkMapping> = {
  "what-is-a-load-balancer": {
    challenges: [],
    articles: [],
  },
  "what-is-a-cdn": {
    challenges: [],
    articles: [],
  },
  caching: {
    challenges: ["lru-cache"],
    articles: [],
  },
  "rate-limiter": {
    challenges: ["sliding-window-rate-limiter"],
    articles: [],
  },
  "message-queues": {
    challenges: ["kafka-consumer-assignment", "idempotent-consumer"],
    articles: ["event-driven-architecture-with-kafka", "kafka-vs-rabbitmq"],
  },
  "reliability-patterns": {
    challenges: ["retry-with-backoff"],
    articles: [],
  },
};

export function getLessonLinks(lessonSlug: string): LessonLinkMapping {
  return LESSON_LINKS[lessonSlug] ?? { challenges: [], articles: [] };
}

export function getLessonSlugForChallenge(challengeSlug: string): string | null {
  for (const [lessonSlug, mapping] of Object.entries(LESSON_LINKS)) {
    if (mapping.challenges.includes(challengeSlug)) {
      return lessonSlug;
    }
  }
  return null;
}
