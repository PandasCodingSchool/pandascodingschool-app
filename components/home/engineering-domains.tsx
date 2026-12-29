import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Boxes,
  Compass,
  Cpu,
  Layers,
  Terminal,
} from "lucide-react";

const TRACKS = [
  {
    title: "AI Engineering & RAG",
    description:
      "Build production LLM apps with retrieval pipelines, evaluations, structured outputs, and tool calling.",
    href: "/blog/category/tutorials",
    icon: Bot,
    accent: false,
  },
  {
    title: "DevOps, Docker & K8s",
    description:
      "Write lean multi-stage Dockerfiles, ship safe Kubernetes manifests, and master Terraform IaC.",
    href: "/devops/architecture-explorer",
    icon: Boxes,
    accent: false,
  },
  {
    title: "Autonomous AI Agents",
    description:
      "Design stateful agent graphs with LangGraph, bounded step budgets, sandboxing, and human approval.",
    href: "/blog",
    icon: Cpu,
    accent: false,
  },
  {
    title: "Distributed Systems",
    description:
      "Learn event-driven architectures with Apache Kafka, message brokers, caching, and sharding.",
    href: "/blog/category/architecture",
    icon: Layers,
    accent: false,
  },
  {
    title: "Browser Coding Labs",
    description:
      "Practice real TypeScript, Python, JavaScript, and SQL problems right inside your browser.",
    href: "/challenges",
    icon: Terminal,
    accent: false,
  },
  {
    title: "22-Lesson System Design",
    description:
      "Step-by-step beginner roadmap from DNS and Load Balancers to CDNs, Caching, and Case Studies.",
    href: "/system-design",
    icon: Compass,
    accent: true,
  },
];

export function EngineeringDomains() {
  return (
    <section className="paper-surface relative border-b border-border py-20 lg:py-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div
          data-reveal=""
          className="mb-12 flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="panda-num-badge">01</span>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                CORE ENGINEERING TRACKS
              </span>
            </div>
            <h2 className="mt-4 text-[clamp(34px,5vw,66px)] font-extrabold leading-[0.96] tracking-[-0.045em] text-foreground">
              Everything you need to build real systems.
            </h2>
            <p className="mt-4 text-[17px] leading-relaxed text-muted-foreground">
              Six practical learning tracks designed by builders—zero fluff, real configs, and interactive visuals.
            </p>
          </div>

          <Link
            href="/blog"
            className="btn-panda-yellow inline-flex h-[46px] items-center gap-2 rounded-[11px] px-5 text-sm font-bold"
          >
            Browse All Guides
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* 3x2 Munder Difflin Style Grid (5 paper cards + 1 solid yellow accent card) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRACKS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                data-reveal=""
                style={{ "--rd": `${idx * 65}ms` } as React.CSSProperties}
                className={
                  item.accent
                    ? "group flex flex-col justify-between rounded-[20px] border border-[#E7B43E] bg-[#FFC94F] p-7 text-[#17150E] shadow-[var(--sh1)] transition-all duration-200 hover:-translate-y-1 hover:bg-[#FFD87A] hover:shadow-[var(--sh2)]"
                    : "panda-card group flex flex-col justify-between rounded-[20px] p-7"
                }
              >
                <div>
                  <span
                    className={
                      item.accent
                        ? "inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#17150E]/20 bg-[#17150E] text-[#FFC94F]"
                        : "inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#1A1916] bg-[#FFC94F] text-[#17150E]"
                    }
                  >
                    <Icon className="h-6 w-6" strokeWidth={2} />
                  </span>

                  <h3
                    className={`mt-5 text-[22px] font-bold tracking-[-0.03em] ${
                      item.accent ? "text-[#17150E]" : "text-foreground"
                    }`}
                  >
                    {item.title}
                  </h3>
                  <p
                    className={`mt-2.5 text-sm leading-relaxed ${
                      item.accent ? "text-[#17150E]/85" : "text-muted-foreground"
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                <div
                  className={`mt-6 inline-flex items-center gap-1.5 text-sm font-bold ${
                    item.accent
                      ? "text-[#17150E]"
                      : "text-[var(--acc-text)] group-hover:text-foreground"
                  }`}
                >
                  Open track
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
