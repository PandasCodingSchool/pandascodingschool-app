"use client";

import { memo } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  Box,
  Cpu,
  Database,
  Globe,
  Layers,
  Network,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type { ComponentGroup } from "@/types/architecture";

export interface CustomNodePayload {
  label: string;
  subtitle: string;
  componentType: string;
  group: ComponentGroup;
  isSelected?: boolean;
  isHighlighted?: boolean;
  isDimmed?: boolean;
  simStatus?: { statusLabel: string; tone: "ok" | "warn" | "error" };
  [key: string]: unknown;
}

export type ArchitectureFlowNode =
  | Node<CustomNodePayload, "infraNode">
  | Node<ZoneNodePayload, "zoneNode">;

export interface ZoneNodePayload {
  sectionId: string;
  title: string;
  subtitle: string;
  width: number;
  height: number;
  accentHex: string;
  isOuterCluster?: boolean;
  isActiveSection?: boolean;
  isDimmed?: boolean;
  [key: string]: unknown;
}

export const ZoneNode = memo(function ZoneNode({
  data,
}: NodeProps<Node<ZoneNodePayload, "zoneNode">>) {
  return (
    <div
      style={{
        width: data.width,
        height: data.height,
        borderColor: data.isActiveSection
          ? data.accentHex
          : undefined,
      }}
      className={`rounded-2xl border transition-all duration-300 ${
        data.isOuterCluster
          ? "border-dashed border-primary/40 bg-[#EAF2FA]/60 dark:border-[#38BDF8]/35 dark:bg-[#0B1220]/65"
          : "border-[#CBD5E1] bg-white/75 dark:border-white/15 dark:bg-[#111D30]/70"
      } ${data.isActiveSection ? "shadow-[0_0_32px_var(--glow-primary)]" : ""} ${
        data.isDimmed ? "opacity-35" : "opacity-100"
      }`}
    >
      <div className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: data.accentHex }}
            className="h-2 w-2 rounded-full"
          />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-foreground">
            {data.title}
          </span>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">
          {data.subtitle}
        </span>
      </div>
    </div>
  );
});

const GROUP_STYLES: Record<
  ComponentGroup,
  { badge: string; accent: string; Icon: typeof Server }
> = {
  external: {
    badge: "EXTERNAL",
    accent: "text-[#101B2D] border-[#CBD5E1] bg-[#F1F5F9] dark:text-[#F8FAFC] dark:border-white/15 dark:bg-white/5",
    Icon: Globe,
  },
  networking: {
    badge: "NETWORKING",
    accent: "text-[#0F766E] border-[#14B8A6]/35 bg-[#F0FDFA] dark:text-[#7CF2C8] dark:border-[#7CF2C8]/30 dark:bg-[#7CF2C8]/10",
    Icon: Network,
  },
  "control-plane": {
    badge: "CONTROL PLANE",
    accent: "text-[#0369A1] border-[#0284C7]/25 bg-[#E0F2FE] dark:text-[#38BDF8] dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10",
    Icon: ShieldCheck,
  },
  storage: {
    badge: "STATE STORE",
    accent: "text-[#B45309] border-[#F59E0B]/35 bg-[#FFFBEB] dark:text-[#FFB84D] dark:border-[#FFB84D]/30 dark:bg-[#FFB84D]/10",
    Icon: Database,
  },
  "worker-node": {
    badge: "WORKER NODE",
    accent: "text-[#4F46E5] border-[#6366F1]/25 bg-[#EEF2FF] dark:text-[#9D8CFF] dark:border-[#9D8CFF]/30 dark:bg-[#9D8CFF]/10",
    Icon: Server,
  },
  workload: {
    badge: "WORKLOAD",
    accent: "text-[#0369A1] border-[#0284C7]/25 bg-[#E0F2FE] dark:text-[#38BDF8] dark:border-[#38BDF8]/25 dark:bg-[#38BDF8]/10",
    Icon: Box,
  },
};

function getSpecificIcon(id: string, group: ComponentGroup) {
  if (id.includes("kubectl")) return Terminal;
  if (id.includes("container-1") || id.includes("container-2")) return Layers;
  if (id.includes("scheduler") || id.includes("controller")) return Cpu;
  return GROUP_STYLES[group].Icon;
}

export const InfraNode = memo(function InfraNode({
  id,
  data,
}: NodeProps<Node<CustomNodePayload, "infraNode">>) {
  const style = GROUP_STYLES[data.group];
  const Icon = getSpecificIcon(id, data.group);

  const borderClass = data.isSelected
    ? "border-primary ring-2 ring-primary/30 shadow-[0_0_24px_var(--glow-primary)]"
    : data.isHighlighted
      ? "border-primary/80 shadow-[0_0_18px_var(--glow-primary)]"
      : data.simStatus?.tone === "error"
        ? "border-red-500/80 shadow-[0_0_18px_rgba(239,68,68,0.18)]"
        : data.simStatus?.tone === "warn"
          ? "border-amber-500/80"
          : "border-[var(--border-strong)] hover:border-primary/50 dark:border-white/10 dark:hover:border-white/25";

  return (
    <div
      className={`min-w-[205px] max-w-[225px] rounded-xl border bg-card px-3.5 py-3 text-left shadow-[0_2px_10px_var(--shadow-soft)] transition-all duration-200 dark:bg-[#17243A]/95 ${borderClass} ${
        data.isDimmed ? "opacity-35" : "opacity-100"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-card !bg-primary"
      />
      <Handle
        type="target"
        id="top"
        position={Position.Top}
        className="!h-2 !w-2 !border-card !bg-primary"
      />

      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider ${style.accent}`}
        >
          <Icon className="h-2.5 w-2.5" />
          {style.badge}
        </span>
      </div>

      <div className="mt-2 text-sm font-semibold leading-tight text-foreground">
        {data.label}
      </div>
      <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
        {data.subtitle}
      </div>

      {data.simStatus && (
        <div
          className={`mt-2 truncate rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
            data.simStatus.tone === "error"
              ? "bg-red-500/12 text-red-600 dark:bg-[#FF6B6B]/15 dark:text-[#FF8A8A]"
              : data.simStatus.tone === "warn"
                ? "bg-amber-500/15 text-amber-700 dark:bg-[#FFB84D]/15 dark:text-[#FFB84D]"
                : "bg-primary/12 text-primary"
          }`}
        >
          {data.simStatus.statusLabel}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-card !bg-primary"
      />
      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-card !bg-primary"
      />
    </div>
  );
});
