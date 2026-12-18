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
    <section className="relative bg-[#101010]">
      <div className="mx-auto max-w-[1260px] px-6 py-20 sm:px-8 lg:py-24">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 max-w-2xl"
        >
          <p className="font-mono text-xs font-medium tracking-[0.18em] text-[#B8FF45]">
            CORE DOMAINS / 01
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F5F5F0] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
            Explore the engineering behind modern software.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#A3A3A3]">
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
                  className={`group flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#181818] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#B8FF45]/45 hover:shadow-[0_12px_40px_rgba(184,255,69,0.07)] sm:p-7 ${
                    domain.large ? "min-h-[410px]" : "min-h-[300px]"
                  }`}
                >
                  <div>
                    <Visual />

                    <div className="mt-6 font-mono text-[11px] font-medium tracking-[0.16em] text-[#B8FF45]">
                      {domain.eyebrow}
                    </div>
                    <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#F5F5F0] transition-colors group-hover:text-[#B8FF45]">
                      {domain.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#A3A3A3]">
                      {domain.description}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-white/[0.08] pt-4">
                    <ul className="flex flex-wrap gap-1.5">
                      {domain.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-md border border-white/[0.08] bg-[#121212] px-2.5 py-1 font-mono text-[11px] text-[#A3A3A3]"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#F5F5F0] transition-colors group-hover:text-[#B8FF45]">
                      {domain.cta}
                      <ArrowRight className="h-4 w-4 text-[#B8FF45] transition-transform duration-200 group-hover:translate-x-1" />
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
