"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import {
  CloudDomainVisual,
  NeuralDomainVisual,
  SystemsDomainVisual,
  ToolsDomainVisual,
} from "./domain-visuals";

const DOMAINS = [
  {
    eyebrow: "AI ENGINEERING / 01",
    title: "AI Engineering",
    description:
      "Build intelligent applications with LLMs, retrieval systems, autonomous agents and production-ready AI infrastructure.",
    tags: ["LLMs", "RAG", "AI Agents", "Model Deployment"],
    cta: "Explore AI Engineering",
    href: "/blog/category/tutorials",
    large: true,
    Visual: NeuralDomainVisual,
  },
  {
    eyebrow: "DEVOPS & CLOUD / 02",
    title: "DevOps & Cloud",
    description:
      "Build reliable deployment pipelines, automate infrastructure and operate scalable cloud-native systems.",
    tags: ["Kubernetes", "Docker", "CI/CD", "Terraform", "Cloud"],
    cta: "Explore DevOps",
    href: "/devops/architecture-explorer",
    large: true,
    Visual: CloudDomainVisual,
  },
  {
    eyebrow: "SYSTEMS / 03",
    title: "System Architecture",
    description:
      "Understand distributed systems, microservices, databases and scalable system design.",
    tags: ["Distributed Systems", "Microservices", "Databases", "Scalability"],
    cta: "Explore Architecture",
    href: "/blog/category/architecture",
    large: false,
    Visual: SystemsDomainVisual,
  },
  {
    eyebrow: "TOOLS / 04",
    title: "Developer Tools",
    description:
      "Discover AI coding assistants, automation platforms and tools that improve developer productivity.",
    tags: ["AI Coding Tools", "Automation", "Open Source", "Productivity"],
    cta: "Explore Developer Tools",
    href: "/tools",
    large: false,
    Visual: ToolsDomainVisual,
  },
];

export function EngineeringDomains() {
  const reducedMotion = useReducedMotion();

  return (
    <section className="relative bg-[#F1F5F9] text-[#101B2D] transition-colors dark:bg-[#111D30] dark:text-[#F8FAFC]">
      <div className="mx-auto max-w-[1260px] px-6 py-20 sm:px-8 lg:py-24">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 max-w-2xl"
        >
          <p className="font-mono text-xs font-semibold tracking-[0.18em] text-primary">
            CORE DOMAINS / 01
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
            Explore the engineering behind modern software.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            From intelligent AI systems to scalable cloud infrastructure,
            explore the technologies shaping modern engineering.
          </p>
        </motion.div>

        {/* Asymmetrical 2-column Bento Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
          {DOMAINS.map((domain, idx) => {
            const Visual = domain.Visual;
            const colSpan =
              idx === 0
                ? "lg:col-span-7"
                : idx === 1
                  ? "lg:col-span-5"
                  : idx === 2
                    ? "lg:col-span-5"
                    : "lg:col-span-7";

            return (
              <motion.div
                key={domain.title}
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`min-w-0 ${colSpan}`}
              >
                <Link
                  href={domain.href}
                  data-tilt=""
                  data-tilt-max="4"
                  data-cursor="Explore"
                  className={`group flex h-full flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-[0_2px_12px_var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:bg-accent/50 hover:shadow-[0_14px_36px_var(--glow-primary)] dark:hover:bg-[#17243A] sm:p-7 ${
                    domain.large ? "min-h-[410px]" : "min-h-[300px]"
                  }`}
                >
                  <div>
                    <Visual />

                    <div className="mt-6 font-mono text-[11px] font-semibold tracking-[0.16em] text-primary">
                      {domain.eyebrow}
                    </div>
                    <h3 className="mt-2 text-2xl font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
                      {domain.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {domain.description}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-border pt-4">
                    <ul className="flex flex-wrap gap-1.5">
                      {domain.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-md border border-border bg-secondary/70 px-2.5 py-1 font-mono text-[11px] text-muted-foreground"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                      {domain.cta}
                      <ArrowRight className="h-4 w-4 text-primary transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
