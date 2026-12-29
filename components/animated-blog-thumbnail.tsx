import { PandaSprite, type PandaVariant } from "@/components/panda-mascot";

export type ThumbnailScene =
  | "iac"
  | "kubernetes"
  | "docker"
  | "linux"
  | "streaming"
  | "agents"
  | "ide"
  | "patterns";

interface AnimatedBlogThumbnailProps {
  slug: string;
  title: string;
  category: string;
  tags?: string[];
  className?: string;
  variant?: "card" | "hero";
  compact?: boolean;
  surface?: "auto" | "dark";
}

function resolveScene(
  slug: string,
  category: string,
  tags: string[] = []
): ThumbnailScene {
  const s = `${slug} ${category} ${tags.join(" ")}`.toLowerCase();
  if (s.includes("iac") || s.includes("terraform") || s.includes("opentofu")) {
    return "iac";
  }
  if (s.includes("kubernetes") || s.includes("k8s") || s.includes("kubectl")) {
    return "kubernetes";
  }
  if (s.includes("docker") || s.includes("container")) {
    return "docker";
  }
  if (
    s.includes("linux") ||
    s.includes("devops") ||
    s.includes("cicd") ||
    s.includes("monitoring")
  ) {
    return "linux";
  }
  if (s.includes("kafka") || s.includes("rabbitmq") || s.includes("event")) {
    return "streaming";
  }
  if (
    s.includes("agent") ||
    s.includes("langgraph") ||
    s.includes("chatgpt") ||
    s.includes("resume") ||
    s.includes("gen ai")
  ) {
    return "agents";
  }
  if (
    s.includes("cursor") ||
    s.includes("windsurf") ||
    s.includes("coding tools") ||
    s.includes("posthog")
  ) {
    return "ide";
  }
  return "patterns";
}

const SCENE_META: Record<
  ThumbnailScene,
  { badge: string; panda: PandaVariant }
> = {
  iac: { badge: "TERRAFORM · PLAN → APPLY", panda: "glasses" },
  kubernetes: { badge: "K8S · CLUSTER LOOP", panda: "cap" },
  docker: { badge: "DOCKER · MULTI-STAGE", panda: "headphones" },
  linux: { badge: "DEVOPS · SHELL TELEMETRY", panda: "coffee" },
  streaming: { badge: "STREAM · EVENT PARTITIONS", panda: "bamboo" },
  agents: { badge: "AI AGENTS · STATE GRAPH", panda: "wizard" },
  ide: { badge: "AI TOOLS · CODE WORKBENCH", panda: "laptop" },
  patterns: { badge: "ARCHITECTURE · BLUEPRINT", panda: "hoodie" },
};

function IacScene() {
  return (
    <div className="relative flex w-full max-w-[360px] items-center justify-between gap-2 px-3">
      <div className="thumb-anim-float w-[116px] rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-2.5 shadow-sm">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] text-[var(--tc-muted)]">
          <span>main.tf</span>
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--tc-ok)]" />
        </div>
        <div className="space-y-1 font-mono text-[9px]">
          <div className="rounded bg-[var(--tc-ok-bg)] px-1.5 py-0.5 font-semibold text-[var(--tc-ok)]">
            + aws_vpc
          </div>
          <div className="rounded bg-[var(--tc-gold-bg)] px-1.5 py-0.5 font-semibold text-[var(--tc-gold-text)]">
            ~ eks_node
          </div>
          <div className="rounded bg-[var(--tc-ok-bg)] px-1.5 py-0.5 text-[var(--tc-ok)]">
            0 destroy
          </div>
        </div>
      </div>

      <div className="relative flex-1">
        <svg viewBox="0 0 110 28" className="h-7 w-full overflow-visible">
          <line
            x1="0"
            y1="14"
            x2="110"
            y2="14"
            stroke="#E7B43E"
            strokeWidth="2"
            className="thumb-anim-dash"
          />
        </svg>
        <span className="thumb-anim-packet absolute top-[10px] left-0 h-2 w-2 rounded-full bg-[#FFC94F] ring-2 ring-[#E7B43E]" />
      </div>

      <div className="flex flex-col items-center gap-1.5 rounded-xl border border-[#E7B43E] bg-[var(--tc-card)] px-3 py-2 shadow-sm">
        <PandaSprite variant="glasses" className="h-9 w-8" />
        <span className="rounded bg-[#FFC94F] px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#17150E]">
          PLAN SAFE
        </span>
      </div>
    </div>
  );
}

function KubernetesScene() {
  return (
    <div className="relative flex w-full max-w-[350px] items-center justify-center gap-5 px-3">
      <div className="relative flex flex-col items-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#E7B43E] bg-[var(--tc-card)] shadow-sm">
          <div className="thumb-anim-orbit pointer-events-none absolute -inset-2 rounded-2xl border border-dashed border-[#E7B43E]/60" />
          <PandaSprite variant="cap" className="h-10 w-9" />
        </div>
        <span className="mt-1.5 font-mono text-[9px] font-bold text-[var(--tc-gold-text)]">
          API SERVER
        </span>
      </div>

      <svg viewBox="0 0 64 78" className="h-20 w-16 shrink-0">
        <path
          d="M0 39 C26 39, 32 14, 64 14"
          fill="none"
          stroke="#E7B43E"
          strokeWidth="1.8"
          className="thumb-anim-dash"
        />
        <path
          d="M0 39 L64 39"
          fill="none"
          stroke="#10B981"
          strokeWidth="1.8"
          className="thumb-anim-dash"
        />
        <path
          d="M0 39 C26 39, 32 64, 64 64"
          fill="none"
          stroke="#E7B43E"
          strokeWidth="1.8"
          className="thumb-anim-dash"
        />
      </svg>

      <div className="flex flex-col gap-2">
        {[
          { label: "pod-web-1", status: "Running", delay: "0s" },
          { label: "pod-api-2", status: "Ready", delay: "0.4s" },
          { label: "pod-worker", status: "Synced", delay: "0.8s" },
        ].map((pod) => (
          <div
            key={pod.label}
            style={{ animationDelay: pod.delay }}
            className="thumb-anim-float flex items-center gap-2 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-1 font-mono text-[9px] shadow-xs"
          >
            <span className="h-2 w-2 rounded-full bg-[var(--tc-ok)]" />
            <span className="text-[var(--tc-ink)]">{pod.label}</span>
            <span className="font-semibold text-[var(--tc-gold-text)]">
              {pod.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DockerScene() {
  return (
    <div className="flex w-full max-w-[350px] items-center justify-between gap-3 px-4">
      <div className="flex flex-col gap-1.5">
        <div className="thumb-anim-float flex items-center justify-between gap-4 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-3 py-1.5 font-mono text-[9px] text-[var(--tc-muted)]">
          <span>STAGE 1 · BUILD</span>
          <span className="font-semibold text-[var(--tc-gold-text)]">
            480MB
          </span>
        </div>
        <div
          style={{ animationDelay: "0.35s" }}
          className="thumb-anim-float flex items-center justify-between gap-4 rounded-lg border border-[#E7B43E] bg-[var(--tc-gold-bg)] px-3 py-1.5 font-mono text-[9px] font-semibold text-[var(--tc-ink)]"
        >
          <span>STAGE 2 · DISTROLESS</span>
          <span className="font-bold text-[var(--tc-ok)]">28MB</span>
        </div>
        <div className="relative mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--tc-bar)]">
          <span className="thumb-anim-packet absolute top-0 left-0 h-full w-10 rounded-full bg-[#FFC94F]" />
        </div>
      </div>

      <div className="flex flex-col items-center gap-1 rounded-xl border border-[#E7B43E] bg-[var(--tc-card)] px-3 py-2.5 shadow-sm">
        <PandaSprite variant="headphones" className="h-10 w-8" />
        <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-[var(--tc-gold-text)]">
          CONTAINER OK
        </span>
      </div>
    </div>
  );
}

function LinuxScene() {
  return (
    <div className="flex w-full max-w-[355px] items-center gap-3 px-3">
      <div className="relative flex-1 overflow-hidden rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-2.5 font-mono text-[9px] shadow-sm">
        <div className="mb-1.5 flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#FF6B6B]" />
          <span className="h-2 w-2 rounded-full bg-[#FFC94F]" />
          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
          <span className="ml-1 text-[8px] text-[var(--tc-muted)]">
            zsh · prod-01
          </span>
        </div>
        <div className="space-y-1 text-[var(--tc-ink)]">
          <div>
            <span className="font-bold text-[var(--tc-gold-text)]">$</span>{" "}
            systemctl status api
          </div>
          <div className="font-semibold text-[var(--tc-ok)]">
            ● active (running) 99.98%
          </div>
          <div className="flex items-end gap-1 pt-1">
            {[0.6, 0.9, 0.45, 0.85, 0.7, 0.95, 0.55, 0.8].map((h, i) => (
              <span
                key={i}
                style={{
                  height: `${Math.round(h * 18)}px`,
                  animationDelay: `${i * 0.16}s`,
                }}
                className="thumb-anim-bar w-2 rounded-t bg-[#FFC94F] ring-1 ring-[#E7B43E]/40"
              />
            ))}
          </div>
        </div>
        <div className="thumb-anim-scan pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-[#FFC94F]/20 to-transparent" />
      </div>

      <div className="thumb-anim-float-slow flex flex-col items-center rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-2 shadow-sm">
        <PandaSprite variant="coffee" className="h-10 w-8" />
      </div>
    </div>
  );
}

function StreamingScene() {
  return (
    <div className="flex w-full max-w-[355px] items-center justify-between gap-2 px-3">
      <div className="flex flex-1 flex-col gap-2">
        {["P0 · events", "P1 · orders", "P2 · traces"].map((lane, idx) => (
          <div
            key={lane}
            className="relative flex h-6 items-center overflow-hidden rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-2 font-mono text-[8px] text-[var(--tc-muted)]"
          >
            <span className="z-10 bg-[var(--tc-card)] pr-2">{lane}</span>
            <span
              style={{ animationDelay: `${idx * 0.75}s` }}
              className="thumb-anim-packet h-2 w-4 rounded-sm bg-[#FFC94F] ring-1 ring-[#E7B43E]"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-1 rounded-xl border border-[#E7B43E] bg-[var(--tc-card)] px-3 py-2 shadow-sm">
        <PandaSprite variant="bamboo" className="h-10 w-8" />
        <span className="font-mono text-[8px] font-bold text-[var(--tc-ok)]">
          CONSUMER
        </span>
      </div>
    </div>
  );
}

function AgentsScene() {
  return (
    <div className="flex w-full max-w-[360px] flex-col items-center gap-2.5 px-3">
      <div className="flex w-full items-center justify-between gap-1.5">
        <div className="thumb-anim-float rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-1.5 font-mono text-[9px] font-medium text-[var(--tc-ink)]">
          1. Plan
        </div>
        <svg viewBox="0 0 36 14" className="h-3.5 w-8 shrink-0">
          <line
            x1="0"
            y1="7"
            x2="36"
            y2="7"
            stroke="#E7B43E"
            strokeWidth="2"
            className="thumb-anim-dash"
          />
        </svg>
        <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#E7B43E] bg-[var(--tc-card)] px-2.5 py-1.5 shadow-sm">
          <PandaSprite variant="wizard" className="h-8 w-7" />
          <span className="font-mono text-[9px] font-bold text-[var(--tc-gold-text)]">
            Agent
          </span>
        </div>
        <svg viewBox="0 0 36 14" className="h-3.5 w-8 shrink-0">
          <line
            x1="0"
            y1="7"
            x2="36"
            y2="7"
            stroke="#10B981"
            strokeWidth="2"
            className="thumb-anim-dash"
          />
        </svg>
        <div
          style={{ animationDelay: "0.4s" }}
          className="thumb-anim-float rounded-lg border border-[var(--tc-ok)] bg-[var(--tc-ok-bg)] px-2.5 py-1.5 font-mono text-[9px] font-semibold text-[var(--tc-ok)]"
        >
          Tools
        </div>
      </div>

      <div className="flex w-full items-center justify-between rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-3 py-1 font-mono text-[8px] text-[var(--tc-muted)]">
        <span>state: step_verified</span>
        <span className="font-semibold text-[var(--tc-gold-text)]">
          ● loop guarded
        </span>
      </div>
    </div>
  );
}

function IdeScene() {
  return (
    <div className="flex w-full max-w-[355px] items-center gap-3 px-3">
      <div className="relative flex-1 overflow-hidden rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-2.5 font-mono text-[9px] shadow-sm">
        <div className="mb-1.5 flex items-center justify-between text-[8px] text-[var(--tc-muted)]">
          <span>agent.ts</span>
          <span className="font-semibold text-[var(--tc-gold-text)]">
            AI Tab ✓
          </span>
        </div>
        <div className="space-y-1">
          <div className="h-2 w-4/5 rounded bg-[var(--tc-bar)]" />
          <div className="h-2 w-3/5 rounded bg-[#FFC94F]" />
          <div className="h-2 w-11/12 rounded bg-[var(--tc-bar)]" />
          <div className="h-2 w-2/3 rounded bg-[#10B981]/60" />
        </div>
        <div className="thumb-anim-scan pointer-events-none absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-[#FFC94F]/25 to-transparent" />
      </div>

      <div className="thumb-anim-float flex flex-col items-center gap-1 rounded-xl border border-[#E7B43E] bg-[var(--tc-card)] px-3 py-2 shadow-sm">
        <PandaSprite variant="laptop" className="h-10 w-8" />
        <span className="font-mono text-[8px] font-bold text-[var(--tc-gold-text)]">
          2x SHIP
        </span>
      </div>
    </div>
  );
}

function PatternsScene() {
  return (
    <div className="flex w-full max-w-[350px] items-center justify-between gap-2.5 px-4">
      <div className="thumb-anim-float rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-2.5 font-mono text-[9px] text-[var(--tc-ink)] shadow-sm">
        <div className="font-bold text-[var(--tc-gold-text)]">Interface</div>
        <div className="mt-1 h-1.5 w-14 rounded bg-[var(--tc-bar)]" />
        <div className="mt-1 h-1.5 w-10 rounded bg-[var(--tc-bar)]" />
      </div>
      <svg viewBox="0 0 60 20" className="h-5 w-14 shrink-0">
        <line
          x1="0"
          y1="10"
          x2="60"
          y2="10"
          stroke="#E7B43E"
          strokeWidth="2"
          className="thumb-anim-dash"
        />
      </svg>
      <div className="flex flex-col items-center gap-1 rounded-xl border border-[#E7B43E] bg-[var(--tc-card)] px-3 py-2 shadow-sm">
        <PandaSprite variant="hoodie" className="h-10 w-8" />
        <span className="font-mono text-[8px] font-bold text-[var(--tc-gold-text)]">
          MODULAR
        </span>
      </div>
    </div>
  );
}

function renderScene(scene: ThumbnailScene) {
  switch (scene) {
    case "iac":
      return <IacScene />;
    case "kubernetes":
      return <KubernetesScene />;
    case "docker":
      return <DockerScene />;
    case "linux":
      return <LinuxScene />;
    case "streaming":
      return <StreamingScene />;
    case "agents":
      return <AgentsScene />;
    case "ide":
      return <IdeScene />;
    default:
      return <PatternsScene />;
  }
}

export function AnimatedBlogThumbnail({
  slug,
  title,
  category,
  tags = [],
  className = "",
  variant = "card",
  compact = false,
  surface = "auto",
}: AnimatedBlogThumbnailProps) {
  const scene = resolveScene(slug, category, tags);
  const meta = SCENE_META[scene];

  return (
    <div
      aria-label={title}
      className={`thumb-stage ${
        surface === "dark" ? "thumb-stage-dark" : ""
      } relative flex h-full w-full flex-col justify-between overflow-hidden select-none ${
        variant === "hero" ? "p-5 sm:p-7" : "p-3.5 sm:p-4"
      } ${className}`}
    >
      {/* Subtle ambient bamboo glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-[#FFC94F]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-[#E0803A]/10 blur-3xl"
      />

      {/* Top micro bar */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--tc-border)] bg-[var(--tc-card)] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--tc-gold-text)] shadow-2xs">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--tc-ok)]" />
          {meta.badge}
        </span>

        <span className="rounded border border-[var(--tc-border)] bg-[var(--tc-card)] px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-[var(--tc-muted)]">
          {category}
        </span>
      </div>

      {/* Animated Center Stage */}
      <div className="relative z-10 my-auto flex flex-1 items-center justify-center py-2">
        {renderScene(scene)}
      </div>

      {/* Bottom stationery footer bar */}
      {!compact && (
        <div className="relative z-10 flex items-center justify-between border-t border-[var(--tc-footer)] pt-2 font-mono text-[9px] text-[var(--tc-muted)]">
          <span className="truncate pr-2">pandascodingschool.com</span>
          <span className="shrink-0 font-bold text-[var(--tc-gold-text)]">
            LIVE PREVIEW
          </span>
        </div>
      )}
    </div>
  );
}
