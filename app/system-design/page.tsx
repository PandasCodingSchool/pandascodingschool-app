import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  Network,
} from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ArticleThumbnail } from "@/components/article-thumbnail";
import {
  getBlogPostsByCategory,
  getSystemDesignCourse,
} from "@/lib/content";
import { parseReadingMinutes } from "@/lib/mdx";
import { siteConfig } from "@/lib/config";
import {
  getBreadcrumbJsonLd,
  getSystemDesignCourseJsonLd,
  getWebPageJsonLd,
} from "@/lib/json-ld";

const title = "System Design for Beginners - 22-Lesson Course";
const description =
  "Learn system design step by step: scaling, load balancers, caching, CDNs, SQL vs NoSQL, queues, reliability, and real-world case studies.";

export const metadata: Metadata = {
  title: { absolute: `${title} | Panda Coding School`.slice(0, 60) },
  description,
  alternates: {
    canonical: `${siteConfig.url}/system-design`,
  },
  openGraph: {
    title,
    description,
    type: "website",
    url: `${siteConfig.url}/system-design`,
    siteName: siteConfig.name,
    images: [
      {
        url: `${siteConfig.url}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

function formatScheduleDate(iso: string | null): string {
  if (!iso) return "Coming soon";
  const [y, m, d] = iso.split("-").map(Number);
  return format(new Date(Date.UTC(y, m - 1, d)), "EEE, d MMM yyyy");
}

export default function SystemDesignPage() {
  const course = getSystemDesignCourse();
  const architecturePosts = getBlogPostsByCategory("Architecture");
  const progressPct = Math.round(
    (course.publishedCount / Math.max(1, course.totalLessons)) * 100,
  );
  const totalPublishedMinutes = course.lessons.reduce(
    (sum, lesson) =>
      sum + (lesson.post ? parseReadingMinutes(lesson.post.readingTime) : 0),
    0,
  );
  const scheduledDates = course.lessons
    .map((l) => l.scheduledDate)
    .filter((d): d is string => Boolean(d))
    .sort();
  const scheduleRange =
    scheduledDates.length > 0
      ? `${formatScheduleDate(scheduledDates[0])} – ${formatScheduleDate(
          scheduledDates[scheduledDates.length - 1],
        )}`
      : formatScheduleDate(course.startDate);

  const breadcrumbItems = [
    { name: "Home", url: "/" },
    { name: "System Design", url: "/system-design" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getSystemDesignCourseJsonLd(course)),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getWebPageJsonLd(
              "System Design for Beginners - 22-Lesson Course",
              "Plain-language system design lessons with diagrams, real examples, and 30-second interview answers.",
              "/system-design",
            ),
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getBreadcrumbJsonLd(breadcrumbItems)),
        }}
      />

      {/* Course Hero + Progress */}
      <div className="mb-12">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Network className="h-3.5 w-3.5" />
          22-Lesson Beginner Course
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {course.title}
        </h1>
        <p className="mt-3 max-w-3xl text-lg text-muted-foreground">
          One clear idea per lesson—real-life analogies, dark-mode architecture
          diagrams, and 30-second interview answers. Daily schedule:{" "}
          <span className="font-medium text-foreground">{scheduleRange}</span>.
        </p>

        {/* Course Overview Details */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Who this is for
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Developers and students who can write code and want to learn how
              production systems scale.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Prerequisites
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Basic familiarity with HTTP requests, functions, and any
              programming language.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Total estimated time
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {totalPublishedMinutes} min across {course.publishedCount}{" "}
              published lessons (22 lessons total).
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              What you&apos;ll be able to do
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Design scalable web architectures, pick databases and caches, and
              explain trade-offs in interviews.
            </p>
          </div>
        </div>

        {/* Course Progress Bar */}
        <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Course Progress
              </p>
              <p className="text-xs text-muted-foreground">
                {course.publishedCount} of {course.totalLessons} lessons published
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-primary/30 font-mono text-xs text-primary"
            >
              {progressPct}% Complete
            </Badge>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Lessons Grouped by Part */}
      <div className="space-y-12">
        {course.parts.map((part) => (
          <section key={part.id} aria-labelledby={`part-${part.id}`}>
            <div className="mb-5 flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 font-mono text-xs font-bold text-primary">
                  {part.id}
                </span>
                <h2
                  id={`part-${part.id}`}
                  className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  Part {part.id}: {part.title}
                </h2>
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                {part.lessons.filter((l) => l.published).length}/
                {part.lessons.length} live
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {part.lessons.map((lesson) => {
                if (lesson.published && lesson.post) {
                  return (
                    <Link
                      key={lesson.slug}
                      href={`/system-design/${lesson.slug}`}
                      className="group"
                    >
                      <Card className="flex h-full flex-col overflow-hidden border-primary/25 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg hover:shadow-primary/5">
                        {lesson.post.thumbnail && (
                          <div className="aspect-video w-full overflow-hidden border-b border-border bg-[#F5F4EF]">
                            <ArticleThumbnail
                              slug={lesson.slug}
                              title={lesson.title}
                              category={lesson.post.category}
                              tags={lesson.post.tags}
                              thumbnail={lesson.post.thumbnail}
                              thumbnailAlt={lesson.post.thumbnailAlt}
                              thumbnailWidth={lesson.post.thumbnailWidth}
                              thumbnailHeight={lesson.post.thumbnailHeight}
                              className="transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                        )}
                        <CardContent className="flex flex-1 flex-col p-5">
                          <div className="mb-3 flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-muted-foreground">
                              Lesson {lesson.lessonNumber}
                            </span>
                            <Badge className="gap-1 bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400">
                              <CheckCircle2 className="h-3 w-3" />
                              Published
                            </Badge>
                            <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {lesson.post.readingTime}
                            </span>
                          </div>

                          <h3 className="text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                            {lesson.title}
                          </h3>

                          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                            {lesson.post.excerpt || lesson.goal}
                          </p>

                          <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
                            <span>{lesson.post.difficulty}</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-primary">
                              Read lesson
                              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                }

                return (
                  <Card
                    key={lesson.slug}
                    className="flex h-full flex-col border-dashed border-border/80 bg-card/60 opacity-90"
                  >
                    <CardContent className="flex flex-1 flex-col p-5">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-muted-foreground">
                          Lesson {lesson.lessonNumber}
                        </span>
                        <Badge
                          variant="outline"
                          className="gap-1 text-xs text-muted-foreground"
                        >
                          <Calendar className="h-3 w-3" />
                          Coming on {formatScheduleDate(lesson.scheduledDate)}
                        </Badge>
                        {lesson.day !== null && (
                          <span className="ml-auto font-mono text-[11px] text-muted-foreground">
                            Day {lesson.day}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-semibold leading-snug text-foreground">
                        {lesson.title}
                      </h3>

                      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                        {lesson.goal}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/50 pt-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Lock className="h-3 w-3" />
                          Unlocks {formatScheduleDate(lesson.scheduledDate)}
                        </span>
                        <Link
                          href={`/newsletter?from=lesson-${lesson.lessonNumber}`}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          <Bell className="h-3 w-3" />
                          Notify me
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Related Architecture & Interactive Explorers */}
      {architecturePosts.length > 0 && (
        <section className="mt-16 border-t border-border pt-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                More Architecture Guides
              </h2>
            </div>
            <Link
              href="/devops/architecture-explorer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Open Interactive Architecture Explorer
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {architecturePosts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group"
              >
                <Card className="flex h-full flex-col overflow-hidden transition-colors hover:border-primary/50">
                  {post.thumbnail && (
                    <div className="aspect-video w-full overflow-hidden border-b border-border bg-[#F5F4EF]">
                      <ArticleThumbnail
                        slug={post.slug}
                        title={post.title}
                        category={post.category}
                        tags={post.tags}
                        thumbnail={post.thumbnail}
                        thumbnailAlt={post.thumbnailAlt}
                        thumbnailWidth={post.thumbnailWidth}
                        thumbnailHeight={post.thumbnailHeight}
                        className="transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  )}
                  <CardContent className="flex h-full flex-col p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {post.category}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {post.readingTime}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {post.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted-foreground">
                      {post.excerpt}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
