"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BookOpen, Cpu, Layers, Send, Sparkles, Terminal } from "lucide-react";
import type { GlobeArticleNode } from "@/types";
import {
  HeroPandaSprite,
  PandaSprite,
  type PandaVariant,
} from "@/components/panda-mascot";

const DESK_PANDAS: Array<{
  name: string;
  role: string;
  status: string;
  dotColor: string;
  variant: PandaVariant;
  quip: string;
}> = [
  {
    name: "Kai",
    role: "System Design",
    status: "Writing",
    dotColor: "#178A46",
    variant: "glasses",
    quip: "Cache hits save origin servers!",
  },
  {
    name: "Mochi",
    role: "AI Agents",
    status: "Shipping",
    dotColor: "#178A46",
    variant: "headphones",
    quip: "Tool loop verified in 3 steps.",
  },
  {
    name: "Boba",
    role: "DevOps & K8s",
    status: "Deploying",
    dotColor: "#2F7FB8",
    variant: "coffee",
    quip: "Never ship :latest to prod!",
  },
  {
    name: "Koda",
    role: "AI Security",
    status: "Auditing",
    dotColor: "#D6903F",
    variant: "cap",
    quip: "Least privilege first.",
  },
  {
    name: "Nori",
    role: "Terraform IaC",
    status: "Planning",
    dotColor: "#178A46",
    variant: "bamboo",
    quip: "Always read terraform plan!",
  },
  {
    name: "Taro",
    role: "Challenges",
    status: "Testing",
    dotColor: "#2F7FB8",
    variant: "laptop",
    quip: "All test cases green!",
  },
];

export function HeroSection({
  articleCount,
  toolCount,
  topicCount,
  globeArticles = [],
}: {
  articleCount: number;
  toolCount: number;
  topicCount: number;
  globeArticles?: GlobeArticleNode[];
}) {
  const router = useRouter();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [askQuery, setAskQuery] = useState("");
  const [viewMode, setViewMode] = useState<"office" | "stats">("office");

  const activeArticle =
    globeArticles.length > 0
      ? globeArticles[selectedIdx % globeArticles.length]
      : null;

  function handleAskSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = askQuery.trim();
    router.push(q ? `/blog?q=${encodeURIComponent(q)}` : "/blog");
  }

  return (
    <section className="paper-surface relative border-b border-border pb-16 pt-8 sm:pt-12 lg:pb-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        {/* Top Achievement / Stats Strip (Server-rendered real counts) */}
        <div className="mx-auto flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-2 shadow-[0_1px_2px_var(--shadow-soft)] transition-transform hover:-translate-y-0.5"
          >
            <span className="panda-num-badge">{articleCount}+</span>
            <span className="font-mono text-xs font-semibold text-foreground">
              Deep Dives
            </span>
          </Link>
          <Link
            href="/tools"
            className="inline-flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-2 shadow-[0_1px_2px_var(--shadow-soft)] transition-transform hover:-translate-y-0.5"
          >
            <span className="panda-num-badge">{toolCount}+</span>
            <span className="font-mono text-xs font-semibold text-foreground">
              AI Tools
            </span>
          </Link>
          <Link
            href="/system-design"
            className="inline-flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-2 shadow-[0_1px_2px_var(--shadow-soft)] transition-transform hover:-translate-y-0.5"
          >
            <span className="panda-num-badge">{topicCount}+</span>
            <span className="font-mono text-xs font-semibold text-foreground">
              Tags &amp; Topics
            </span>
          </Link>
        </div>

        {/* Centered Massive Editorial Headline with Interactive Inline Panda Sprites */}
        <div className="mx-auto mt-8 max-w-[1140px] text-center">
          <h1 className="text-[clamp(36px,6.3vw,92px)] font-extrabold leading-[0.96] tracking-[-0.048em] text-foreground">
            <span className="mb-4 block font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--acc-text)]">
              Panda Coding School · AI &amp; Systems Workspace
            </span>
            Build
            <HeroPandaSprite
              variant="glasses"
              quip="Read the architecture first!"
              delay="0s"
            />
            AI Systems
            <br />
            That Actually
            <HeroPandaSprite
              variant="headphones"
              quip="Containers + K8s ready."
              delay="0.4s"
            />
            <HeroPandaSprite
              variant="coffee"
              quip="Zero hype. Pure code."
              delay="0.8s"
            />
            <span className="panda-mark">Ship</span>
          </h1>

          <p className="mx-auto mt-7 max-w-[720px] text-[clamp(17px,1.55vw,21px)] leading-relaxed tracking-[-0.012em] text-muted-foreground">
            Master AI engineering, autonomous agents, Kubernetes, and system design
            with interactive architecture explorers, browser challenges, and zero-fluff guides.
          </p>

          {/* Tactile Primary & Secondary CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/blog"
              className="btn-panda-yellow inline-flex h-[52px] items-center gap-2 rounded-[12px] px-7 text-[15px] font-bold"
            >
              Explore Deep Dives
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/system-design"
              className="btn-panda-ink inline-flex h-[52px] items-center gap-2 rounded-[12px] px-7 text-[15px] font-semibold"
            >
              Start System Design Course
            </Link>
          </div>

          {/* Track Chips */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 font-mono text-[12px] text-[var(--text-muted)]">
            {[
              { label: "AI Agents", icon: Sparkles, href: "/blog" },
              { label: "System Design", icon: Layers, href: "/system-design" },
              { label: "K8s & Docker", icon: Cpu, href: "/devops/architecture-explorer" },
              { label: "Challenges", icon: Terminal, href: "/challenges" },
            ].map((chip) => {
              const Icon = chip.icon;
              return (
                <Link
                  key={chip.label}
                  href={chip.href}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 transition-colors hover:border-foreground hover:text-foreground"
                >
                  <Icon className="h-3.5 w-3.5 text-[var(--acc-text)]" />
                  {chip.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Interactive App Stage Window (Munder Difflin live app demo style) */}
        <div className="mx-auto mt-12 max-w-[1100px] [perspective:1800px]">
          <div className="overflow-hidden rounded-[20px] border border-[#CFCBC0] bg-card shadow-[var(--sh2)] dark:border-[#3A3832]">
            {/* Window Header Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#F7F6F1] px-4 py-2.5 dark:bg-[#211F1C]">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-3 w-3 rounded-full bg-[#E5484D]" />
                  <span className="h-3 w-3 rounded-full bg-[#FFC94F]" />
                  <span className="h-3 w-3 rounded-full bg-[#3F8F5E]" />
                </div>
                <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                  Panda Studio v2.0
                </span>
                <span className="hidden font-mono text-[11px] text-[var(--text-muted)] sm:inline">
                  22 System Design Lessons · Live Explorer
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-border bg-card p-0.5 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => setViewMode("office")}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                      viewMode === "office"
                        ? "bg-[#FFC94F] text-[#17150E]"
                        : "text-muted-foreground"
                    }`}
                  >
                    Panda Office
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("stats")}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                      viewMode === "stats"
                        ? "bg-[#FFC94F] text-[#17150E]"
                        : "text-muted-foreground"
                    }`}
                  >
                    All Tracks
                  </button>
                </div>
              </div>
            </div>

            {/* Window Body: Left Agent/Article Sidebar + Right Pixel Coding Office */}
            <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)]">
              {/* Sidebar */}
              <div className="hidden border-r border-border bg-[#F7F6F1]/70 p-3 dark:bg-[#1B1A17] lg:flex lg:flex-col lg:justify-between">
                <div>
                  <p className="px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Active Panda Desks ({Math.min(6, globeArticles.length)})
                  </p>
                  <div className="mt-1.5 space-y-1">
                    {DESK_PANDAS.slice(0, Math.max(1, globeArticles.length)).map((panda, idx) => {
                      const art = globeArticles[idx];
                      const active = idx === selectedIdx;
                      return (
                        <button
                          key={panda.name}
                          type="button"
                          onClick={() => setSelectedIdx(idx)}
                          className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-all ${
                            active
                              ? "border-[#E7B43E] bg-[#FFF3D2] text-[#17150E] dark:bg-[#2A2517] dark:text-[#F2EFE7]"
                              : "border-transparent hover:bg-card"
                          }`}
                        >
                          <PandaSprite variant={panda.variant} className="h-7 w-6 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate text-xs font-bold">{panda.name}</span>
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] opacity-80">
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ background: panda.dotColor }}
                                />
                                {panda.status}
                              </span>
                            </div>
                            <p className="truncate font-mono text-[10px] opacity-75">
                              {art ? art.category : panda.role}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Link
                  href="/devops/architecture-explorer"
                  className="mt-4 flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2 font-mono text-[11px] font-semibold text-foreground transition-colors hover:border-[#E7B43E]"
                >
                  <span>Open K8s Explorer</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--acc-text)]" />
                </Link>
              </div>

              {/* Main Office Stage */}
              <div className="flex flex-col justify-between bg-[#ECEAE3] p-4 dark:bg-[#181714] sm:p-6">
                {viewMode === "office" ? (
                  <div className="rounded-2xl border border-[#1A1916] bg-[#F5F4EF] p-4 shadow-inner dark:border-[#3A3832] dark:bg-[#1D1C19] sm:p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-foreground">
                        <span className="h-2 w-2 rounded-full bg-[#178A46]" />
                        Click any Panda engineer to inspect their latest release
                      </span>
                      <span className="rounded-md bg-[#1A1916] px-2 py-0.5 font-pixel text-[8px] text-[#FFC94F]">
                        LIVE STUDIO
                      </span>
                    </div>

                    {/* 6 Panda Desks Grid */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {DESK_PANDAS.map((panda, idx) => {
                        const art = globeArticles[idx % Math.max(1, globeArticles.length)];
                        const isSelected = idx === selectedIdx;
                        return (
                          <button
                            key={panda.name}
                            type="button"
                            onClick={() => setSelectedIdx(idx)}
                            className={`group relative flex flex-col items-center rounded-xl border p-3 text-center transition-all ${
                              isSelected
                                ? "border-[#1A1916] bg-[#FFF3D2] shadow-sm dark:border-[#FFC94F] dark:bg-[#2A2517]"
                                : "border-border bg-card hover:-translate-y-0.5 hover:border-[#1A1916]"
                            }`}
                          >
                            {/* Status Chip */}
                            <span className="mb-2 inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ background: panda.dotColor }}
                              />
                              {panda.name} · {panda.role}
                            </span>

                            {/* Panda Sprite at Desk */}
                            <div className="flex items-end gap-2 py-1">
                              <PandaSprite
                                variant={panda.variant}
                                className="h-12 w-10 transition-transform duration-200 group-hover:-translate-y-1"
                              />
                              {/* Little Pixel Monitor on Desk */}
                              <div className="h-8 w-11 rounded-md border-2 border-[#1A1916] bg-[#131317] p-1">
                                <div className="h-1 w-6 rounded-xs bg-[#FFC94F]" />
                                <div className="mt-1 h-1 w-4 rounded-xs bg-[#3F8F5E]" />
                                <div className="mt-1 h-1 w-7 rounded-xs bg-[#4F9FD9]" />
                              </div>
                            </div>

                            {/* Quip / Article preview tag */}
                            <p className="mt-1.5 line-clamp-1 font-mono text-[10px] text-[var(--text-muted)]">
                              {art ? art.title : panda.quip}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected Article Preview Card inside Office */}
                    {activeArticle && (
                      <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#1A1916] bg-card p-4 dark:border-[#3A3832] sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-mono text-[11px]">
                            <span className="rounded bg-[#FFC94F] px-2 py-0.5 font-bold text-[#17150E]">
                              {activeArticle.category}
                            </span>
                            <span className="text-[var(--text-muted)]">
                              {activeArticle.readingTime}
                            </span>
                          </div>
                          <h2 className="mt-1.5 truncate text-base font-bold text-foreground">
                            {activeArticle.title}
                          </h2>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {activeArticle.excerpt}
                          </p>
                        </div>
                        <Link
                          href={activeArticle.href}
                          className="btn-panda-yellow inline-flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold"
                        >
                          Open Article
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      {
                        title: "System Design Course",
                        desc: "22 beginner-friendly lessons covering DNS, Load Balancers, CDNs, Caching & Sharding.",
                        href: "/system-design",
                        tag: "COURSE",
                      },
                      {
                        title: "Panda Architecture Explorer",
                        desc: "Interactive Kubernetes & Docker topology playground with request flows.",
                        href: "/devops/architecture-explorer",
                        tag: "INTERACTIVE",
                      },
                      {
                        title: "Coding Challenges",
                        desc: "Solve AI, TypeScript, Python & SQL problems right in your browser.",
                        href: "/challenges",
                        tag: "HANDS-ON",
                      },
                      {
                        title: "AI News Briefings",
                        desc: "Daily developer-first AI engineering releases, benchmarks, and security coverage.",
                        href: "/news",
                        tag: "DAILY",
                      },
                    ].map((track) => (
                      <Link
                        key={track.href}
                        href={track.href}
                        className="panda-card flex flex-col justify-between rounded-xl p-5"
                      >
                        <div>
                          <span className="panda-num-badge">{track.tag}</span>
                          <h3 className="mt-3 text-lg font-bold text-foreground">{track.title}</h3>
                          <p className="mt-1.5 text-sm text-muted-foreground">{track.desc}</p>
                        </div>
                        <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--acc-text)]">
                          Open track <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Bottom Message Composer Bar */}
                <form
                  onSubmit={handleAskSubmit}
                  className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-card p-2 shadow-xs"
                >
                  <BookOpen className="ml-2 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={askQuery}
                    onChange={(e) => setAskQuery(e.target.value)}
                    placeholder="Ask Panda to search tutorials (e.g., Kubernetes, Kafka, CDN, LangGraph)..."
                    aria-label="Search Panda Coding School tutorials"
                    className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="btn-panda-yellow inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold"
                  >
                    Search
                    <Send className="h-3 w-3" />
                  </button>
                </form>
              </div>
            </div>
          </div>

          <p className="mt-3 text-center font-mono text-xs text-[var(--text-muted)]">
            Interactive preview — click any Panda desk or use the bar above to jump straight into a guide.
          </p>
        </div>

        {/* Wide Highlight Callout Card below Demo (matches Munder Difflin "Remote Office [NEW] [PRO]" card) */}
        <div className="mx-auto mt-8 max-w-[1100px] rounded-[20px] border border-border bg-card p-5 shadow-[var(--sh1)] sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-7">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-lg font-bold tracking-tight text-foreground">
              Panda Architecture Explorer
            </span>
            <span className="rounded-md bg-[#FFC94F] px-2 py-0.5 font-mono text-[11px] font-bold text-[#17150E]">
              NEW
            </span>
            <span className="panda-num-badge">INTERACTIVE</span>
            <p className="w-full text-sm text-muted-foreground sm:mt-0.5">
              Click nodes, simulate pod replicas, and trace live Kubernetes &amp; Docker traffic flows visually.
            </p>
          </div>
          <Link
            href="/devops/architecture-explorer"
            className="btn-panda-ink mt-4 inline-flex shrink-0 items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold sm:mt-0"
          >
            Launch Explorer
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
