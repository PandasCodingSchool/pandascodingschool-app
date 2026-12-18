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
          : data.isOuterCluster
            ? "rgba(184, 255, 69, 0.28)"
            : "rgba(255, 255, 255, 0.12)",
      }}
      className={`rounded-2xl border transition-all duration-300 ${
        data.isOuterCluster
          ? "border-dashed bg-[#131512]/55"
          : "bg-[#151517]/70"
      } ${data.isActiveSection ? "shadow-[0_0_32px_rgba(184,255,69,0.12)]" : ""} ${
        data.isDimmed ? "opacity-35" : "opacity-100"
      }`}
    >
      <div className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: data.accentHex }}
            className="h-2 w-2 rounded-full"
          />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#F5F5F0]">
            {data.title}
          </span>
        </div>
        <span className="font-mono text-[10px] text-[#A3A3A3]">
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
    accent: "text-[#F5F5F0] border-white/15 bg-white/5",
    Icon: Globe,
  },
  networking: {
    badge: "NETWORKING",
    accent: "text-[#7CF2C8] border-[#7CF2C8]/30 bg-[#7CF2C8]/10",
    Icon: Network,
  },
  "control-plane": {
    badge: "CONTROL PLANE",
    accent: "text-[#B8FF45] border-[#B8FF45]/30 bg-[#B8FF45]/10",
    Icon: ShieldCheck,
  },
  storage: {
    badge: "STATE STORE",
    accent: "text-[#FFB84D] border-[#FFB84D]/30 bg-[#FFB84D]/10",
    Icon: Database,
  },
  "worker-node": {
    badge: "WORKER NODE",
    accent: "text-[#9D8CFF] border-[#9D8CFF]/30 bg-[#9D8CFF]/10",
    Icon: Server,
  },
  workload: {
    badge: "WORKLOAD",
    accent: "text-[#B8FF45] border-[#B8FF45]/25 bg-[#B8FF45]/10",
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
    ? "border-[#B8FF45] ring-2 ring-[#B8FF45]/30 shadow-[0_0_28px_rgba(184,255,69,0.22)]"
    : data.isHighlighted
      ? "border-[#B8FF45]/80 shadow-[0_0_22px_rgba(184,255,69,0.16)]"
      : data.simStatus?.tone === "error"
        ? "border-[#FF6B6B]/70 shadow-[0_0_20px_rgba(255,107,107,0.15)]"
        : data.simStatus?.tone === "warn"
          ? "border-[#FFB84D]/70"
          : "border-white/10 hover:border-white/25";

  return (
    <div
      className={`min-w-[205px] max-w-[225px] rounded-xl border bg-[#161616]/95 px-3.5 py-3 text-left transition-all duration-200 ${borderClass} ${
        data.isDimmed ? "opacity-35" : "opacity-100"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-[#101010] !bg-[#B8FF45]/80"
      />
      <Handle
        type="target"
        id="top"
        position={Position.Top}
        className="!h-2 !w-2 !border-[#101010] !bg-[#B8FF45]/80"
      />

      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider border ${style.accent}`}
        >
          <Icon className="h-2.5 w-2.5" />
          {style.badge}
        </span>
      </div>

      <div className="mt-2 text-sm font-semibold leading-tight text-[#F5F5F0]">
        {data.label}
      </div>
      <div className="mt-0.5 font-mono text-[11px] text-[#A3A3A3]">
        {data.subtitle}
      </div>

      {data.simStatus && (
        <div
          className={`mt-2 truncate rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
            data.simStatus.tone === "error"
              ? "bg-[#FF6B6B]/15 text-[#FF8A8A]"
              : data.simStatus.tone === "warn"
                ? "bg-[#FFB84D]/15 text-[#FFB84D]"
                : "bg-[#B8FF45]/10 text-[#B8FF45]"
          }`}
        >
          {data.simStatus.statusLabel}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-[#101010] !bg-[#B8FF45]/80"
      />
      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-[#101010] !bg-[#B8FF45]/80"
      />
    </div>
  );
});
