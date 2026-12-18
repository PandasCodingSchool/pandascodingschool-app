"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Compass,
  Layers,
  Search,
  Sparkles,
} from "lucide-react";
import type { ArchitectureDefinition } from "@/types/architecture";
import type { PlannedArchitecture } from "@/lib/architectures";

const CATEGORIES = [
  "All",
  "Kubernetes",
  "Containers",
  "GitOps & CI/CD",
  "Cloud",
  "Observability",
];
const DIFFICULTIES = ["All", "Beginner", "Intermediate", "Advanced"];

const LEARNING_PATHS = [
  {
    title: "Cloud-Native & Kubernetes Engineer",
    steps: "Kubernetes Cluster -> HPA Autoscaling -> Argo CD GitOps",
    href: "/devops/architecture-explorer/kubernetes-cluster",
  },
  {
    title: "Production Containers & CI/CD",
    steps: "Docker Multi-Stage -> Azure DevOps CI/CD -> Blue-Green Deploys",
    href: "/blog/docker-ai-series",
  },
  {
    title: "Distributed Systems & Observability",
    steps: "Prometheus & Grafana -> Kafka Event Bus -> Multi-AZ AWS VPC",
    href: "/blog/kafka-vs-rabbitmq",
  },
];

export function ArchitectureCatalog({
  liveArchitectures,
  plannedArchitectures,
}: {
  liveArchitectures: ArchitectureDefinition[];
  plannedArchitectures: PlannedArchitecture[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");

  const filteredLive = useMemo(() => {
    const q = query.trim().toLowerCase();
    return liveArchitectures.filter((a) => {
      if (category !== "All" && a.category !== category) return false;
      if (difficulty !== "All" && a.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [liveArchitectures, query, category, difficulty]);

  const filteredPlanned = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plannedArchitectures.filter((a) => {
      if (category !== "All" && a.category !== category) return false;
      if (difficulty !== "All" && a.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
      );
    });
  }, [plannedArchitectures, query, category, difficulty]);

  return (
    <div className="bg-[#101010] text-[#F5F5F0]">
      {/* Hero */}
      <section className="border-b border-white/[0.08] bg-gradient-to-b from-[#151515] to-[#101010]">
        <div className="mx-auto max-w-[1260px] px-6 py-16 sm:px-8 lg:py-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B8FF45]/30 bg-[#B8FF45]/10 px-3.5 py-1 font-mono text-xs font-medium text-[#B8FF45]">
            <Compass className="h-3.5 w-3.5" />
            PANDA ARCHITECTURE EXPLORER
          </div>

          <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight text-[#F5F5F0] sm:text-5xl">
            Understand the Architecture Behind Production Systems
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#A3A3A3] sm:text-lg">
            Explore real-world cloud and DevOps architectures. Inspect
            components, visualize traffic flows, and understand how
            infrastructure works internally.
          </p>

          {/* Search & Filters */}
          <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#161616] p-4 sm:p-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A3A3A3]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search architectures (e.g. Kubernetes, etcd, Ingress, Docker)..."
                aria-label="Search architectures"
                className="w-full rounded-xl border border-white/10 bg-[#101010] py-2.5 pl-10 pr-4 text-sm text-[#F5F5F0] placeholder:text-[#A3A3A3] focus:border-[#B8FF45]/60 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      category === c
                        ? "bg-[#B8FF45] text-[#101010]"
                        : "border border-white/10 bg-[#181818] text-[#A3A3A3] hover:text-[#F5F5F0]"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`rounded-full px-3 py-1 font-mono text-xs transition ${
                      difficulty === d
                        ? "border border-[#B8FF45] bg-[#B8FF45]/15 text-[#B8FF45]"
                        : "border border-white/10 bg-[#181818] text-[#A3A3A3] hover:text-[#F5F5F0]"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured & Live Interactive Architectures */}
      <section className="mx-auto max-w-[1260px] px-6 py-16 sm:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#B8FF45]">
              Featured Interactive Workspaces
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#F5F5F0]">
              Interactive Architectures
            </h2>
          </div>
        </div>

        {filteredLive.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#181818] p-8 text-center text-sm text-[#A3A3A3]">
            No interactive architectures match your current filter.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {filteredLive.map((arch) => (
              <Link
                key={arch.slug}
                href={`/devops/architecture-explorer/${arch.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#B8FF45]/30 bg-[#181818] p-7 transition-all duration-200 hover:-translate-y-1 hover:border-[#B8FF45] hover:shadow-[0_0_36px_rgba(184,255,69,0.12)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8FF45]/15 px-3 py-0.5 font-mono text-xs font-semibold text-[#B8FF45]">
                      <Sparkles className="h-3 w-3" />
                      {arch.category} • Interactive
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#A3A3A3]">
                      <Clock className="h-3.5 w-3.5" />
                      {arch.estimatedMinutes} min • {arch.difficulty}
                    </span>
                  </div>

                  <h3 className="mt-4 text-2xl font-bold text-[#F5F5F0] transition-colors group-hover:text-[#B8FF45]">
                    {arch.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A3A3A3]">
                    {arch.description}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {arch.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-md border border-white/[0.08] bg-[#121212] px-2.5 py-1 font-mono text-[11px] text-[#A3A3A3]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4 text-sm font-semibold text-[#B8FF45]">
                  <span>Launch Interactive Explorer</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recently Added & Roadmap Templates */}
      <section className="border-t border-white/[0.08] bg-[#141414]/60">
        <div className="mx-auto max-w-[1260px] px-6 py-16 sm:px-8">
          <p className="font-mono text-xs uppercase tracking-widest text-[#B8FF45]">
            Recently Added & Upcoming Blueprints
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#F5F5F0]">
            Architecture Blueprints Library
          </h2>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPlanned.map((item) => (
              <div
                key={item.slug}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#181818] p-6"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-[#A3A3A3]">{item.category}</span>
                    <span className="rounded border border-white/10 bg-[#121212] px-2 py-0.5 text-[#A3A3A3]">
                      Roadmap • {item.difficulty}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#F5F5F0]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#A3A3A3]">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Learning Paths */}
      <section className="border-t border-white/[0.08] bg-[#101010]">
        <div className="mx-auto max-w-[1260px] px-6 py-16 sm:px-8">
          <div className="mb-8 flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#B8FF45]" />
            <h2 className="text-2xl font-bold text-[#F5F5F0]">
              Guided Learning Paths
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {LEARNING_PATHS.map((lp) => (
              <Link
                key={lp.title}
                href={lp.href}
                className="group rounded-2xl border border-white/[0.08] bg-[#181818] p-6 transition hover:border-[#B8FF45]/50"
              >
                <h3 className="font-semibold text-[#F5F5F0] group-hover:text-[#B8FF45]">
                  {lp.title}
                </h3>
                <p className="mt-2 font-mono text-xs text-[#A3A3A3]">
                  {lp.steps}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
