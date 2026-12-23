import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, ShieldCheck, Cpu, Code2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPrimaryAuthor } from "@/data/authors";
import { siteConfig } from "@/lib/config";
import { getAllBlogPosts, getAllSystemDesignPosts, getAllTools } from "@/lib/content";
import { getBreadcrumbJsonLd, getWebPageJsonLd } from "@/lib/json-ld";

const aboutTitle = "About";
const aboutDesc =
  "About Panda Coding School: who builds it, example systems, how our AI-assisted news and engineering guides are made, and how to get in touch.";

export const metadata: Metadata = {
  title: aboutTitle,
  description: aboutDesc,
  alternates: { canonical: `${siteConfig.url}/about` },
  openGraph: {
    title: `${aboutTitle} | ${siteConfig.name}`,
    description: aboutDesc,
    url: `${siteConfig.url}/about`,
    images: [
      {
        url: `${siteConfig.url}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: siteConfig.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${aboutTitle} | ${siteConfig.name}`,
    description: aboutDesc,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

const exampleProjects = [
  {
    name: "TODO: Project 1 Name (e.g. Production RAG / Search Service)",
    summary:
      "TODO: Add a concise description of a real system you built, what problem it solved, and the stack used.",
    scale: "TODO: Add real scale or outcome metric (or remove if private).",
    url: "https://github.com/TODO-your-handle/project-1",
  },
  {
    name: "TODO: Project 2 Name (e.g. Distributed Pipeline / DevOps Tool)",
    summary:
      "TODO: Add a concise description of a second real system or open-source project you shipped.",
    scale: "TODO: Add real scale or outcome metric.",
    url: "https://github.com/TODO-your-handle/project-2",
  },
  {
    name: "TODO: Project 3 Name (Optional third system)",
    summary:
      "TODO: Add a third real system or omit this entry once you replace the placeholders above.",
    scale: "TODO: Add real scale or outcome metric.",
    url: "https://github.com/TODO-your-handle/project-3",
  },
];

export default function AboutPage() {
  const author = getPrimaryAuthor();
  const postCount = getAllBlogPosts().length;
  const lessonCount = getAllSystemDesignPosts().length;
  const toolCount = getAllTools().length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getWebPageJsonLd(aboutTitle, aboutDesc, "/about")
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getBreadcrumbJsonLd([
              { name: "Home", url: "/" },
              { name: "About", url: "/about" },
            ])
          ),
        }}
      />

      {/* Who I am */}
      <section className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <Link href={`/authors/${author.slug}`} className="shrink-0">
          <Image
            src={author.photo}
            alt={author.name}
            width={112}
            height={112}
            className="h-28 w-28 rounded-2xl object-cover ring-2 ring-primary/20"
          />
        </Link>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-primary">
            About {siteConfig.name}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Built by{" "}
            <Link
              href={`/authors/${author.slug}`}
              className="text-primary hover:underline"
            >
              {author.name}
            </Link>
          </h1>
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            {author.role}
          </p>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {author.bio}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            <strong className="text-foreground">Credentials:</strong>{" "}
            {author.credentials}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium">
            <Link
              href={`/authors/${author.slug}`}
              className="text-primary hover:underline"
            >
              Author profile &rarr;
            </Link>
            <a
              href={author.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground"
            >
              LinkedIn
            </a>
            <a
              href={author.github}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground"
            >
              GitHub
            </a>
            <a
              href={author.x}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground"
            >
              X
            </a>
          </div>
        </div>
      </section>

      {/* What the site covers */}
      <section className="mt-14">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          What {siteConfig.name} covers
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border/60 bg-card p-5">
            <Code2 className="h-5 w-5 text-primary" />
            <h3 className="mt-3 text-base font-semibold text-foreground">
              Engineering Deep Dives ({postCount})
            </h3>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Practical articles on AI agents, distributed systems, DevOps, and
              production trade-offs.
            </p>
          </div>
          <div className="rounded-xl border border-border/60 bg-card p-5">
            <Cpu className="h-5 w-5 text-primary" />
            <h3 className="mt-3 text-base font-semibold text-foreground">
              System Design &amp; Explorer ({lessonCount} lessons)
            </h3>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Step-by-step system design guides, interactive Kubernetes and
              Docker diagrams, and browser coding challenges.
            </p>
          </div>
          <div className="rounded-xl border border-border/60 bg-card p-5">
            <Sparkles className="h-5 w-5 text-primary" />
            <h3 className="mt-3 text-base font-semibold text-foreground">
              AI Tools &amp; News ({toolCount} tools)
            </h3>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Hands-on developer tool reviews with pricing checks and concise
              engineering news briefings.
            </p>
          </div>
        </div>
      </section>

      {/* Example systems / projects */}
      <section className="mt-14">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Real systems &amp; projects
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Example engineering systems built by the author:
        </p>
        <div className="mt-6 grid gap-4">
          {exampleProjects.map((project) => (
            <div
              key={project.name}
              className="rounded-xl border border-border/60 bg-card p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  {project.name}
                </h3>
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Source / Case study
                </a>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {project.summary}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                <strong className="text-foreground">Scale / Outcome:</strong>{" "}
                {project.scale}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How content is made */}
      <section className="mt-14 rounded-2xl border border-border/60 bg-card p-6 sm:p-8">
        <div className="flex items-center gap-2 text-primary">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            How content is made
          </h2>
        </div>
        <div className="mt-4 space-y-3 text-sm leading-7 text-muted-foreground">
          <p>
            <strong className="text-foreground">
              Long-form articles, system design lessons &amp; challenges:
            </strong>{" "}
            Written and tested by a human engineer, with code examples and
            architectures verified directly before publication.
          </p>
          <p>
            <strong className="text-foreground">
              AI-assisted news pipeline:
            </strong>{" "}
            For AI News briefings, an automated pipeline collects primary
            sources and generates structured initial drafts. A human reviews
            every draft, checks primary sources, and writes the opinion and
            engineering-impact section before anything is published.
          </p>
          <p>
            Read our full{" "}
            <Link
              href="/editorial-policy"
              className="font-medium text-primary hover:underline"
            >
              Editorial Policy
            </Link>{" "}
            for tool rating criteria and disclosure details.
          </p>
        </div>
      </section>

      {/* Contact & CTA */}
      <section className="mt-14 rounded-2xl border border-border/60 bg-linear-to-b from-card to-primary/5 p-6 sm:p-8">
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Contact &amp; corrections
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Spot an error, outdated pricing, or have a question? Reach out
          directly at{" "}
          <a
            href={`mailto:${author.email}`}
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            <Mail className="h-3.5 w-3.5" />
            {author.email}
          </a>{" "}
          or visit the{" "}
          <Link href="/contact" className="text-primary hover:underline">
            Contact page
          </Link>
          .
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/blog">
            <Button>
              Read the Blog
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <Link href="/system-design">
            <Button variant="outline">System Design Course</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
