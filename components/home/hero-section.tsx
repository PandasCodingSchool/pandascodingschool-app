"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, Cpu, Database, Sparkles, Workflow } from "lucide-react";
import type { GlobeArticleNode } from "@/types";

const NeuralCore3D = dynamic(
  () => import("./neural-core-3d").then((m) => m.NeuralCore3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-36 w-36 animate-pulse rounded-full border border-primary/30 bg-primary/5" />
      </div>
    ),
  }
);

function CountUpStat({ target, suffix = "+" }: { target: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reducedMotion = useReducedMotion();
  // Always initialize with `target` so SSR HTML, no-JS, and reduced-motion render the real count.
  const [val, setVal] = useState(target);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!inView || reducedMotion || hasAnimated.current || target <= 0) {
      setVal(target);
      return;
    }
    hasAnimated.current = true;
    const from = Math.max(1, Math.floor(target * 0.4));
    let start: number | null = null;
    const duration = 700;
    let raf = 0;
    const step = (ts: number) => {
      if (start === null) start = ts;
      const p = Math.min(1, (ts - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, reducedMotion]);

  return (
    <span ref={ref}>
      {val}
      {suffix}
    </span>
  );
}

const FLOATING_CARDS = [
  {
    label: "AI AGENTS",
    status: "ACTIVE",
    icon: Workflow,
    pos: "left-2 top-6 sm:left-4 sm:top-8",
    delay: 0,
  },
  {
    label: "RAG PIPELINE",
    status: "RUNNING",
    icon: Sparkles,
    pos: "right-2 top-10 sm:right-4 sm:top-12",
    delay: 0.6,
  },
  {
    label: "LLM INFERENCE",
    status: "ONLINE",
    icon: Cpu,
    pos: "bottom-12 left-2 sm:bottom-14 sm:left-4",
    delay: 1.1,
  },
  {
    label: "VECTOR DATABASE",
    status: "CONNECTED",
    icon: Database,
    pos: "bottom-6 right-2 sm:bottom-8 sm:right-4",
    delay: 1.6,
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
  const reducedMotion = Boolean(useReducedMotion());
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  const [hasPinSelected, setHasPinSelected] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <section className="relative overflow-hidden border-b border-border bg-[#F5F8FC] transition-colors dark:bg-[#0B1220]">
      {/* Subtle radial glow behind 3D Neural Core */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-8%] top-[8%] h-[480px] w-[480px] rounded-full bg-[#38BDF8]/18 blur-[120px] dark:bg-[#38BDF8]/12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-10%] left-[25%] h-[360px] w-[360px] rounded-full bg-[#6366F1]/12 blur-[120px] dark:bg-[#6366F1]/10"
      />

      <div className="mx-auto grid max-w-[1260px] items-center gap-10 px-6 py-12 sm:px-8 lg:min-h-[calc(100vh-84px)] lg:grid-cols-12 lg:gap-8 lg:py-14">
        {/* Left Column (~52%) */}
        <div className="flex min-w-0 flex-col lg:col-span-6 lg:pr-4">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex w-fit items-center gap-2.5 rounded-full border border-border bg-card/90 px-3.5 py-1.5 font-mono text-[11px] font-medium tracking-[0.14em] text-muted-foreground shadow-2xs backdrop-blur-sm"
          >
            <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_10px_var(--glow-primary)]" />
            ENGINEERING THE NEXT GENERATION OF AI
          </motion.div>

          <motion.h1
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 text-[clamp(42px,5.6vw,84px)] font-bold leading-[1.02] tracking-[-0.04em] text-foreground"
          >
            <span className="mb-3 block font-mono text-[clamp(14px,1.3vw,18px)] font-semibold uppercase tracking-[0.14em] text-primary">
              Panda Coding School
            </span>
            Build AI systems
            <br />
            that <span className="text-primary">actually ship.</span>
          </motion.h1>

          {/* Mobile 3D Core placement (between headline and description/CTA on small screens) */}
          {isDesktop === false && (
            <div className="relative my-6 h-[340px] w-full lg:hidden">
              <NeuralCore3D
                reducedMotion={reducedMotion}
                compact
                articles={globeArticles}
              />
            </div>
          )}

          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg"
          >
            Explore AI engineering, autonomous agents, cloud infrastructure and
            production systems through practical tutorials, real code and
            engineering insights.
          </motion.p>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex flex-wrap items-center gap-3.5"
          >
            <Link
              href="/blog"
              data-magnetic=""
              data-cursor="button"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-[0_6px_24px_var(--glow-primary)] transition-all hover:bg-[var(--primary-hover)]"
            >
              Explore Engineering
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/tools"
              data-magnetic=""
              data-cursor="button"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-card px-7 py-3.5 text-sm font-medium text-foreground shadow-2xs backdrop-blur-sm transition-colors hover:border-primary/50 hover:bg-accent hover:text-primary"
            >
              Explore AI Tools
            </Link>
          </motion.div>

          <p className="mt-5 font-mono text-xs tracking-wide text-muted-foreground">
            Real code. Real architectures. Real engineering.
          </p>

          {/* Compact Count-Up Stats */}
          <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-border/80 pt-6">
            <div>
              <dt className="font-mono text-2xl font-bold text-foreground sm:text-3xl">
                <CountUpStat target={articleCount} />
              </dt>
              <dd className="mt-1 text-xs text-muted-foreground">
                Deep Dives
              </dd>
            </div>
            <div>
              <dt className="font-mono text-2xl font-bold text-foreground sm:text-3xl">
                <CountUpStat target={toolCount} />
              </dt>
              <dd className="mt-1 text-xs text-muted-foreground">
                AI Tools
              </dd>
            </div>
            <div>
              <dt className="font-mono text-2xl font-bold text-foreground sm:text-3xl">
                <CountUpStat target={topicCount} />
              </dt>
              <dd className="mt-1 text-xs text-muted-foreground">
                Tags
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Column (~48%): Desktop Interactive 3D Neural Core + Floating Glass Cards */}
        <div className="relative hidden h-[520px] w-full min-w-0 items-center justify-center lg:col-span-6 lg:flex xl:h-[560px]">
          {isDesktop === true && (
            <NeuralCore3D
              reducedMotion={reducedMotion}
              compact={false}
              articles={globeArticles}
              onSelectionChange={setHasPinSelected}
            />
          )}

          {FLOATING_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.label}
                initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
                animate={
                  reducedMotion
                    ? { opacity: hasPinSelected ? 0.25 : 1 }
                    : {
                        opacity: hasPinSelected ? 0.25 : 1,
                        scale: 1,
                        y: [0, -6, 0],
                      }
                }
                transition={{
                  opacity: { duration: 0.5, delay: 0.2 + card.delay * 0.15 },
                  scale: { duration: 0.5, delay: 0.2 + card.delay * 0.15 },
                  y: {
                    duration: 4.2 + card.delay * 0.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                }}
                className={`pointer-events-none absolute ${card.pos} hidden items-center gap-2.5 rounded-xl border border-border bg-card/90 px-3.5 py-2.5 shadow-[0_12px_32px_var(--shadow-soft)] backdrop-blur-md dark:border-white/10 dark:bg-[#17243A]/85 sm:flex`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="leading-tight">
                  <div className="font-mono text-[10px] font-semibold tracking-wider text-foreground">
                    {card.label}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-primary">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {card.status}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
