import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Code2,
  Cpu,
  Layers,
  Terminal,
  Wrench,
} from "lucide-react";
import type { ArchitectureDefinition } from "@/types/architecture";

interface RelatedLink {
  title: string;
  href: string;
  kind: "Guide" | "System Design" | "Challenge";
  description: string;
}

const RELATED_BY_SLUG: Record<string, RelatedLink[]> = {
  "kubernetes-cluster": [
    {
      title: "Learn Kubernetes for DevOps in 2026 (With AI Workflows)",
      href: "/blog/kubernetes-ai-series",
      kind: "Guide",
      description:
        "Hands-on walkthrough of Pods, Deployments, Services, kubectl troubleshooting, and auditing AI-written manifests.",
    },
    {
      title: "What Is a Load Balancer? Traffic Routing Explained",
      href: "/system-design/what-is-a-load-balancer",
      kind: "System Design",
      description:
        "Understand Layer 4/7 load balancing, health checks, and how Ingress controllers route into cluster Services.",
    },
    {
      title: "Count Errors per Service (Log Parser Challenge)",
      href: "/challenges/count-service-errors",
      kind: "Challenge",
      description:
        "Practice parsing container and cluster service logs cleanly in the browser runner.",
    },
  ],
  "docker-engine": [
    {
      title: "Learn Docker for DevOps in 2026: Complete Container Guide",
      href: "/blog/docker-ai-series",
      kind: "Guide",
      description:
        "Master multi-stage Dockerfiles, container networking, Docker Compose, and production image security.",
    },
    {
      title: "Learn Linux for DevOps (With AI Workflows)",
      href: "/blog/learn-linux-for-devops",
      kind: "Guide",
      description:
        "Learn Linux namespaces, cgroups, processes, and systemd that power Docker containers underneath.",
    },
    {
      title: "How a Request Travels (DNS, TCP, HTTP & HTTPS)",
      href: "/system-design/how-a-request-travels",
      kind: "System Design",
      description:
        "Trace external HTTP requests from the browser into your containerized backend and database.",
    },
  ],
};

function groupTitle(group: string): string {
  switch (group) {
    case "external":
      return "Clients & CLI Entry";
    case "networking":
      return "Edge & Networking";
    case "control-plane":
      return "Control Plane / Engine";
    case "worker-node":
      return "Runtime & Node Execution";
    case "workload":
      return "Containers & Workloads";
    case "storage":
      return "State, Layers & Storage";
    default:
      return group;
  }
}

export function ArchitectureSeoHeader({
  architecture,
}: {
  architecture: ArchitectureDefinition;
}) {
  return (
    <section className="paper-surface border-b border-border px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px]">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground"
        >
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <Link
            href="/devops/architecture-explorer"
            className="hover:text-foreground"
          >
            Architecture Explorer
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground">
            {architecture.title}
          </span>
        </nav>

        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-4xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#FFC94F] px-2.5 py-0.5 font-mono text-xs font-bold text-[#17150E]">
                {architecture.category}
              </span>
              <span className="rounded-md border border-border bg-card px-2.5 py-0.5 font-mono text-xs text-foreground">
                {architecture.difficulty}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {architecture.estimatedMinutes} min interactive lab &amp; reference
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {architecture.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
              {architecture.beginnerOverview}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ArchitectureSeoGuide({
  architecture,
}: {
  architecture: ArchitectureDefinition;
}) {
  const related = RELATED_BY_SLUG[architecture.slug] ?? [];
  const groupedNodes = new Map<
    string,
    typeof architecture.nodes
  >();

  for (const node of architecture.nodes) {
    const key = node.group || "other";
    const list = groupedNodes.get(key) ?? [];
    list.push(node);
    groupedNodes.set(key, list);
  }

  const groupKeys = Array.from(groupedNodes.keys());

  return (
    <article className="border-t border-border bg-background px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1240px] space-y-14">
        {/* Technical Deep-Dive & Accessible Static Architecture Summary */}
        <section className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
              <Layers className="h-5 w-5 text-primary" />
              How {architecture.title} Works in Production
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              {architecture.advancedOverview}
            </p>
            <ul className="space-y-2.5 pt-2">
              {architecture.howItWorksOverview.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E7B43E]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Static SVG Layer Map for crawlers & zero-JS summary */}
          <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-5">
            <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              Static Architecture Summary
            </p>
            <svg
              viewBox="0 0 480 280"
              className="w-full rounded-xl border border-border bg-[#F5F4EF] dark:bg-[#131317]"
              role="img"
              aria-labelledby={`arch-svg-title-${architecture.slug}`}
            >
              <title id={`arch-svg-title-${architecture.slug}`}>
                {architecture.title} layer overview: {groupKeys.map(groupTitle).join(" -> ")}
              </title>
              <rect x="0" y="0" width="480" height="6" fill="#FFC94F" />
              {groupKeys.slice(0, 6).map((group, idx) => {
                const col = idx % 2;
                const row = Math.floor(idx / 2);
                const x = 18 + col * 228;
                const y = 24 + row * 82;
                const items = groupedNodes.get(group) ?? [];
                return (
                  <g key={group}>
                    <rect
                      x={x}
                      y={y}
                      width="216"
                      height="68"
                      rx="10"
                      fill="#FFFFFF"
                      stroke="#DEDBD2"
                      strokeWidth="1.5"
                    />
                    <text
                      x={x + 12}
                      y={y + 22}
                      fill="#8A5A00"
                      fontFamily="monospace"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {groupTitle(group).slice(0, 26)}
                    </text>
                    <text
                      x={x + 12}
                      y={y + 44}
                      fill="#1A1916"
                      fontFamily="sans-serif"
                      fontSize="11"
                    >
                      {items
                        .slice(0, 3)
                        .map((n) => n.label)
                        .join(" · ")
                        .slice(0, 32)}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="mt-3 text-xs text-muted-foreground">
              Click any node in the interactive workspace above to inspect live configuration manifests, CLI commands, and failure simulations.
            </p>
          </div>
        </section>

        {/* Component Responsibilities */}
        <section>
          <h2 className="mb-6 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
            <Cpu className="h-5 w-5 text-primary" />
            Component Responsibilities ({architecture.nodes.length} Components)
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {architecture.nodes.map((node) => (
              <div
                key={node.id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                    {groupTitle(node.group)}
                  </span>
                </div>
                <h3 className="text-base font-bold text-foreground">
                  {node.label}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {node.subtitle}
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {node.overview}
                </p>
                {node.responsibilities.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                    {node.responsibilities.slice(0, 3).map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Step-by-Step Request & Execution Flows */}
        <section>
          <h2 className="mb-6 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
            <BookOpen className="h-5 w-5 text-primary" />
            Step-by-Step Request &amp; Execution Flows
          </h2>
          <div className="grid gap-6 lg:grid-cols-2">
            {architecture.flows.map((flow) => (
              <div
                key={flow.id}
                className="rounded-2xl border border-border bg-card p-6"
              >
                <h3 className="text-lg font-bold text-foreground">
                  {flow.name}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {flow.description}
                </p>
                <ol className="mt-4 space-y-3">
                  {flow.steps.map((step) => (
                    <li
                      key={step.stepNumber}
                      className="rounded-lg border border-border/70 bg-background p-3.5 text-sm"
                    >
                      <div className="font-semibold text-foreground">
                        {step.stepNumber}. {step.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {step.summary}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        {/* Production Scenarios, Failure Conditions & CLI Troubleshooting */}
        <section className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
              <AlertTriangle className="h-5 w-5 text-primary" />
              Common Failure Conditions &amp; Troubleshooting
            </h2>
            <div className="space-y-4">
              {architecture.troubleshootingScenarios.map((item) => (
                <div
                  key={item.symptom}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <h3 className="text-base font-bold text-foreground">
                    {item.symptom}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    <strong className="text-foreground">Root cause:</strong>{" "}
                    {item.cause}
                  </p>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    <strong className="text-foreground">Fix:</strong>{" "}
                    {item.fix}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
              <Terminal className="h-5 w-5 text-primary" />
              Essential CLI Inspection Commands
            </h2>
            <div className="space-y-3 rounded-xl border border-border bg-card p-5">
              {architecture.cliCommands.map((cmd) => (
                <div
                  key={cmd.command}
                  className="border-b border-border/60 pb-3 last:border-b-0 last:pb-0"
                >
                  <code className="block overflow-x-auto rounded bg-[#131317] px-3 py-1.5 font-mono text-xs text-[#FFC94F]">
                    {cmd.command}
                  </code>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {cmd.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Frequently Asked Interview Questions */}
        {architecture.interviewQuestions.length > 0 && (
          <section>
            <h2 className="mb-6 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
              <Wrench className="h-5 w-5 text-primary" />
              Frequently Asked Architecture Questions
            </h2>
            <div className="space-y-4">
              {architecture.interviewQuestions.map((qa) => (
                <div
                  key={qa.question}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <h3 className="text-base font-bold text-foreground">
                    {qa.question}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {qa.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related Tutorials & Coding Challenges */}
        {related.length > 0 && (
          <section>
            <h2 className="mb-6 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
              <Code2 className="h-5 w-5 text-primary" />
              Related Tutorials, System Design &amp; Challenges
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/60"
                >
                  <div>
                    <span className="inline-block rounded bg-[#FFC94F]/20 px-2 py-0.5 font-mono text-[11px] font-bold text-[#8A5A00] dark:text-[#FFC94F]">
                      {item.kind}
                    </span>
                    <h3 className="mt-3 text-base font-bold text-foreground group-hover:text-primary">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">
                    Open resource <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
