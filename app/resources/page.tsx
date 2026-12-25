import type { Metadata } from "next";
import Link from "next/link";
import {
  Download,
  FileCode,
  FileText,
  Layout,
  ArrowRight,
  Terminal,
  Cpu,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/reveal";
import { NewsletterForm } from "@/components/newsletter-form";
import { siteConfig } from "@/lib/config";

const resTitle = "Free Developer Resources";
const resDesc =
  "Free AI engineering resources: architecture templates, AI agent boilerplates, prompt packs, and infrastructure blueprints. Built for developers who ship.";

export const metadata: Metadata = {
  title: resTitle,
  description: resDesc,
  alternates: { canonical: `${siteConfig.url}/resources` },
  openGraph: {
    siteName: siteConfig.name,
    title: `${resTitle} | ${siteConfig.name}`,
    description: resDesc,
    url: `${siteConfig.url}/resources`,
    images: [{ url: `${siteConfig.url}/opengraph-image`, width: 1200, height: 630, alt: resTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${resTitle} | ${siteConfig.name}`,
    description: resDesc,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

const publishedGuides = [
  {
    icon: Terminal,
    title: "Learn Linux for DevOps (With AI Workflows)",
    description:
      "Beginner-to-production Linux & OS guide covering processes, permissions, systemd, networking, Bash, and Linux troubleshooting with AI.",
    href: "/blog/learn-linux-for-devops",
    badge: "Available Now",
  },
  {
    icon: Cpu,
    title: "DevOps & AI Series Roadmap",
    description:
      "Explore how AI is transforming Linux, Docker, Kubernetes, Infrastructure as Code, CI/CD pipelines, and production observability.",
    href: "/blog/is-ai-replacing-devops-engineers",
    badge: "Series Overview",
  },
];

const resources = [
  {
    icon: Layout,
    title: "Architecture Templates",
    description:
      "Production-grade system architecture diagrams and templates for AI applications.",
    badge: "Coming Soon",
  },
  {
    icon: FileCode,
    title: "AI Agent Boilerplates",
    description:
      "Starter code for building AI agents with LangGraph, CrewAI, and custom frameworks.",
    badge: "Coming Soon",
  },
  {
    icon: FileText,
    title: "Prompt Packs",
    description:
      "Curated prompt collections for coding, debugging, and AI-assisted workflows.",
    badge: "Coming Soon",
  },
  {
    icon: Download,
    title: "AI Infra Blueprints",
    description:
      "Infrastructure blueprints for deploying and scaling AI systems in production.",
    badge: "Coming Soon",
  },
];

export default function ResourcesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-12 max-w-2xl">
        <Badge
          variant="secondary"
          className="mb-4 border-primary/20 bg-primary/10 text-primary"
        >
          In the works
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Free{" "}
          <span className="bg-linear-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Resources
          </span>{" "}
          for builders
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Battle-tested templates, boilerplates, and blueprints to accelerate
          your AI engineering workflow. I&apos;m building these out now, join
          the newsletter to get them first.
        </p>
      </div>

      <div className="mb-12">
        <h2 className="mb-4 text-xl font-semibold text-foreground">
          Featured Learning Guides
        </h2>
        <div className="grid gap-6 sm:grid-cols-2">
          {publishedGuides.map((guide, i) => (
            <Reveal key={guide.title} delay={(i % 2) * 100}>
              <Link href={guide.href} className="group block h-full">
                <div className="h-full rounded-xl border border-primary/30 bg-card p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary/60 hover:shadow-lg hover:shadow-primary/5">
                  <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-2.5 ring-1 ring-primary/20 transition-colors group-hover:bg-primary/15">
                    <guide.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
                      {guide.title}
                    </h3>
                    <Badge
                      variant="secondary"
                      className="shrink-0 bg-primary/10 text-xs text-primary"
                    >
                      {guide.badge}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {guide.description}
                  </p>
                  <span className="mt-4 inline-flex items-center text-sm font-medium text-primary">
                    Read guide <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>

      <h2 className="mb-4 text-xl font-semibold text-foreground">
        Upcoming Templates & Blueprints
      </h2>
      <div className="grid gap-6 sm:grid-cols-2">
        {resources.map((resource, i) => (
          <Reveal key={resource.title} delay={(i % 2) * 100}>
            <div className="group h-full rounded-xl border border-border/60 bg-card p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
              <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-2.5 ring-1 ring-primary/20 transition-colors group-hover:bg-primary/15">
                <resource.icon className="h-5 w-5 text-primary" />
              </div>
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">
                  {resource.title}
                </h2>
                <Badge variant="outline" className="shrink-0 text-xs">
                  {resource.badge}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {resource.description}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-16 rounded-2xl border border-border/60 bg-linear-to-b from-card to-primary/5 p-8 text-center sm:p-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Be first in line
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Subscribe and I&apos;ll send these resources straight to your inbox
          the moment they drop, plus weekly AI engineering insights.
        </p>
        <div className="mx-auto mt-6 max-w-md">
          <NewsletterForm variant="large" />
        </div>
        <div className="mt-6">
          <Link href="/blog">
            <Button variant="outline">
              Read the blog while you wait
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
