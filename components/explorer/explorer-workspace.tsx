"use client";

import "@xyflow/react/dist/style.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
  type Edge,
  type ReactFlowInstance,
} from "@xyflow/react";
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { InfraNode, ZoneNode, type ArchitectureFlowNode } from "./custom-node";
import {
  runSimulation,
  type SimulationStateInput,
} from "./simulator-engine";
import { CodeEditor } from "@/components/code-editor";
import type {
  ArchitectureDefinition,
  ArchitectureFlow,
  ArchitectureNodeData,
} from "@/types/architecture";

const nodeTypes = { infraNode: InfraNode, zoneNode: ZoneNode };

type SectionId = string;

const K8S_SECTIONS: { id: SectionId; label: string; nodeIds: string[] }[] = [
  { id: "all", label: "Full Cluster", nodeIds: [] },
  {
    id: "outside",
    label: "Outside -> Cluster",
    nodeIds: ["client", "kubectl-cli", "load-balancer", "api-server"],
  },
  {
    id: "master",
    label: "Master Node (Control Plane)",
    nodeIds: ["api-server", "etcd", "controller-manager", "scheduler"],
  },
  {
    id: "worker-1",
    label: "Worker Node 1",
    nodeIds: [
      "worker-node-1",
      "kubelet-1",
      "kube-proxy-1",
      "container-runtime-1",
      "pod-1",
      "container-1",
    ],
  },
  {
    id: "worker-2",
    label: "Worker Node 2",
    nodeIds: [
      "worker-node-2",
      "kubelet-2",
      "kube-proxy-2",
      "container-runtime-2",
      "pod-2",
      "container-2",
    ],
  },
  {
    id: "workers",
    label: "All Worker Nodes",
    nodeIds: [
      "worker-node-1",
      "kubelet-1",
      "kube-proxy-1",
      "container-runtime-1",
      "pod-1",
      "container-1",
      "worker-node-2",
      "kubelet-2",
      "kube-proxy-2",
      "container-runtime-2",
      "pod-2",
      "container-2",
    ],
  },
  {
    id: "networking",
    label: "Cluster Networking",
    nodeIds: ["client", "load-balancer", "ingress", "service", "pod-network", "pod-1", "pod-2"],
  },
];

const CLUSTER_ZONES: ArchitectureFlowNode[] = [
  {
    id: "zone-cluster",
    type: "zoneNode",
    position: { x: 285, y: 12 },
    zIndex: -2,
    draggable: false,
    selectable: false,
    data: {
      sectionId: "all",
      title: "Kubernetes Cluster",
      subtitle: "Single Managed Cluster Boundary",
      width: 1085,
      height: 918,
      accentHex: "#38BDF8",
      isOuterCluster: true,
    },
  },
  {
    id: "zone-outside",
    type: "zoneNode",
    position: { x: 10, y: 12 },
    zIndex: -1,
    draggable: false,
    data: {
      sectionId: "outside",
      title: "Outside Request",
      subtitle: "Inbound",
      width: 245,
      height: 424,
      accentHex: "#F8FAFC",
    },
  },
  {
    id: "zone-networking",
    type: "zoneNode",
    position: { x: 305, y: 46 },
    zIndex: -1,
    draggable: false,
    data: {
      sectionId: "networking",
      title: "Cluster Networking",
      subtitle: "Ingress -> Service -> CNI",
      width: 1045,
      height: 158,
      accentHex: "#7CF2C8",
    },
  },
  {
    id: "zone-master",
    type: "zoneNode",
    position: { x: 305, y: 218 },
    zIndex: -1,
    draggable: false,
    data: {
      sectionId: "master",
      title: "Master Node (Control Plane)",
      subtitle: "Click to focus Control Plane",
      width: 765,
      height: 274,
      accentHex: "#38BDF8",
    },
  },
  {
    id: "zone-worker-1",
    type: "zoneNode",
    position: { x: 305, y: 516 },
    zIndex: -1,
    draggable: false,
    data: {
      sectionId: "worker-1",
      title: "Worker Node 1",
      subtitle: "Click to highlight Node 1",
      width: 510,
      height: 394,
      accentHex: "#9D8CFF",
    },
  },
  {
    id: "zone-worker-2",
    type: "zoneNode",
    position: { x: 840, y: 516 },
    zIndex: -1,
    draggable: false,
    data: {
      sectionId: "worker-2",
      title: "Worker Node 2",
      subtitle: "Click to highlight Node 2",
      width: 510,
      height: 394,
      accentHex: "#9D8CFF",
    },
  },
];

type BottomTab =
  | "overview"
  | "how-it-works"
  | "yaml"
  | "cli"
  | "troubleshooting"
  | "interview";

export function ExplorerWorkspace({
  architecture,
}: {
  architecture: ArchitectureDefinition;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rfInstance = useRef<ReactFlowInstance<ArchitectureFlowNode, Edge> | null>(null);

  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    () =>
      architecture.nodes.find((n) => n.id === "api-server" || n.id === "dockerd")
        ?.id ??
      architecture.nodes[0]?.id ??
      ""
  );
  const [activeSection, setActiveSection] = useState<SectionId>("all");
  const [activeFlowId, setActiveFlowId] = useState<string | null>(null);
  const [flowStepIdx, setFlowStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [simOpen, setSimOpen] = useState(false);
  const [bottomTab, setBottomTab] = useState<BottomTab>("overview");
  const [bottomSize, setBottomSize] = useState<"collapsed" | "normal" | "tall">(
    "normal"
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [yamlCode, setYamlCode] = useState(architecture.yamlManifest);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const [simInput, setSimInput] = useState<SimulationStateInput>({
    replicas: architecture.simulation.defaultReplicas,
    cpuUtilization: architecture.simulation.defaultCpuUtilization,
    memoryLimitMb: architecture.simulation.defaultMemoryLimitMb,
    workerNodes: architecture.simulation.defaultWorkerNodes,
    podHealth: architecture.simulation.defaultPodHealth,
    nodeHealth: architecture.simulation.defaultNodeHealth,
  });

  // Load persisted learning progress
  useEffect(() => {
    try {
      const saved = localStorage.getItem(
        `panda-arch-progress-${architecture.slug}`
      );
      if (saved) setCompletedIds(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, [architecture.slug]);

  const toggleSectionDone = (id: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        localStorage.setItem(
          `panda-arch-progress-${architecture.slug}`,
          JSON.stringify(next)
        );
      } catch {
        // ignore
      }
      return next;
    });
  };

  const isDocker = architecture.slug === "docker-engine";
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";

  const sections = useMemo(() => {
    if (architecture.sections && architecture.sections.length > 0) {
      return architecture.sections;
    }
    return architecture.slug === "kubernetes-cluster" ? K8S_SECTIONS : [];
  }, [architecture.sections, architecture.slug]);

  const simResult = useMemo(
    () => runSimulation(simInput, architecture.slug),
    [simInput, architecture.slug]
  );

  const activeFlow: ArchitectureFlow | null = useMemo(
    () => architecture.flows.find((f) => f.id === activeFlowId) ?? null,
    [architecture.flows, activeFlowId]
  );

  const currentStep = activeFlow ? activeFlow.steps[flowStepIdx] ?? null : null;

  // Auto-advance flow playback
  useEffect(() => {
    if (!isPlaying || !activeFlow) return;
    const timer = setInterval(() => {
      setFlowStepIdx((idx) => {
        if (idx + 1 >= activeFlow.steps.length) {
          setIsPlaying(false);
          return idx;
        }
        return idx + 1;
      });
    }, 2600);
    return () => clearInterval(timer);
  }, [isPlaying, activeFlow]);

  // Compute upstream & downstream neighbors for the selected node
  const neighborSet = useMemo(() => {
    const ids = new Set<string>();
    const edgeIds = new Set<string>();
    if (!selectedNodeId) return { ids, edgeIds };
    ids.add(selectedNodeId);
    for (const e of architecture.edges) {
      if (e.source === selectedNodeId || e.target === selectedNodeId) {
        ids.add(e.source);
        ids.add(e.target);
        edgeIds.add(e.id);
      }
    }
    return { ids, edgeIds };
  }, [selectedNodeId, architecture.edges]);

  const initialNodes: ArchitectureFlowNode[] = useMemo(() => {
    const infra: ArchitectureFlowNode[] = architecture.nodes.map((n) => ({
      id: n.id,
      type: "infraNode",
      position: n.position,
      data: {
        label: n.label,
        subtitle: n.subtitle,
        componentType: n.componentType,
        group: n.group,
      },
    }));
    const zones: ArchitectureFlowNode[] =
      architecture.zones && architecture.zones.length > 0
        ? architecture.zones.map((z) => ({
            id: z.id,
            type: "zoneNode",
            position: z.position,
            zIndex: z.isOuterCluster ? -2 : -1,
            draggable: false,
            selectable: !z.isOuterCluster,
            data: {
              sectionId: z.sectionId,
              title: z.title,
              subtitle: z.subtitle,
              width: z.width,
              height: z.height,
              accentHex: z.accentHex,
              isOuterCluster: z.isOuterCluster,
            },
          }))
        : architecture.slug === "kubernetes-cluster"
          ? CLUSTER_ZONES
          : [];
    return [...zones, ...infra];
  }, [architecture.nodes, architecture.zones, architecture.slug]);

  const initialEdges: Edge[] = useMemo(
    () =>
      architecture.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        type: "smoothstep",
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isDark ? "#525252" : "#64748B",
          width: 14,
          height: 14,
        },
        style: { stroke: isDark ? "rgba(255,255,255,0.22)" : "rgba(15,23,42,0.22)", strokeWidth: 1.5 },
        labelStyle: {
          fill: isDark ? "#A8B4C7" : "#475569",
          fontSize: 10,
          fontFamily: "var(--font-mono)",
        },
        labelBgStyle: { fill: isDark ? "#0B1220" : "#FFFFFF", fillOpacity: 0.9 },
      })),
    [architecture.edges]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const sectionNodeSet = useMemo(() => {
    if (activeSection === "all") return null;
    const found = sections.find((s) => s.id === activeSection);
    return found ? new Set(found.nodeIds) : null;
  }, [activeSection, sections]);

  // Sync visual highlights (selection, section focus, flow steps, simulation overrides)
  useEffect(() => {
    const flowNodes = currentStep ? new Set(currentStep.activeNodeIds) : null;
    const flowEdges = currentStep ? new Set(currentStep.activeEdgeIds) : null;

    setNodes((nds) =>
      nds.map((node) => {
        if (node.type === "zoneNode") {
          const zSec = node.data.sectionId;
          const isOuter = Boolean(node.data.isOuterCluster);
          const isActiveSection =
            activeSection !== "all" &&
            (zSec === activeSection ||
              (activeSection === "workers" &&
                (zSec === "worker-1" || zSec === "worker-2")));
          const isDimmed =
            activeSection !== "all" && !isOuter && !isActiveSection;
          return {
            ...node,
            data: {
              ...node.data,
              isActiveSection,
              isDimmed,
            },
          };
        }

        const isSelected = node.id === selectedNodeId;
        let isHighlighted = false;
        let isDimmed = false;

        if (flowNodes) {
          isHighlighted = flowNodes.has(node.id);
          isDimmed = !flowNodes.has(node.id);
        } else if (sectionNodeSet) {
          isHighlighted = sectionNodeSet.has(node.id);
          isDimmed = !sectionNodeSet.has(node.id);
        } else {
          isHighlighted = neighborSet.ids.has(node.id) && node.id !== selectedNodeId;
          isDimmed = false;
        }

        const simStatus = simOpen ? simResult.nodeOverrides[node.id] : undefined;

        return {
          ...node,
          data: {
            ...node.data,
            isSelected,
            isHighlighted,
            isDimmed,
            simStatus,
          },
        };
      })
    );

    setEdges((eds) =>
      eds.map((edge) => {
        const isFlowEdge = flowEdges ? flowEdges.has(edge.id) : false;
        const isSectionEdge =
          !flowEdges && sectionNodeSet
            ? sectionNodeSet.has(edge.source) && sectionNodeSet.has(edge.target)
            : false;
        const isNeighborEdge =
          !flowEdges && !sectionNodeSet && neighborSet.edgeIds.has(edge.id);
        const active = isFlowEdge || isSectionEdge || isNeighborEdge;

        return {
          ...edge,
          animated: active,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: active ? (isDark ? "#38BDF8" : "#0284C7") : isDark ? "#525252" : "#64748B",
            width: 14,
            height: 14,
          },
          style: {
            stroke: active
              ? isDark
                ? "#38BDF8"
                : "#0284C7"
              : isDark
                ? "rgba(255,255,255,0.16)"
                : "rgba(15,23,42,0.2)",
            strokeWidth: active ? 2.4 : 1.3,
            opacity: flowEdges || sectionNodeSet ? (active ? 1 : 0.18) : active ? 1 : 0.6,
          },
          labelStyle: {
            fill: isDark ? "#A8B4C7" : "#475569",
            fontSize: 10,
            fontFamily: "var(--font-mono)",
          },
          labelBgStyle: { fill: isDark ? "#0B1220" : "#FFFFFF", fillOpacity: 0.9 },
        };
      })
    );
  }, [
    selectedNodeId,
    activeSection,
    sectionNodeSet,
    neighborSet,
    currentStep,
    simOpen,
    simResult,
    isDark,
    setNodes,
    setEdges,
  ]);

  const selectedNodeData: ArchitectureNodeData = useMemo(
    () =>
      architecture.nodes.find((n) => n.id === selectedNodeId) ??
      architecture.nodes[0],
    [architecture.nodes, selectedNodeId]
  );

  const handleResetLayout = useCallback(() => {
    setNodes(initialNodes);
    setActiveSection("all");
    setActiveFlowId(null);
    setIsPlaying(false);
    setTimeout(() => {
      rfInstance.current?.fitView({ padding: 0.14, duration: 400 });
    }, 50);
  }, [initialNodes, setNodes]);

  const selectSection = useCallback(
    (sectionId: SectionId) => {
      const next: SectionId = activeSection === sectionId && sectionId !== "all" ? "all" : sectionId;
      setActiveFlowId(null);
      setIsPlaying(false);
      setActiveSection(next);

      const sec = sections.find((s) => s.id === next);
      if (sec && sec.nodeIds.length > 0) {
        setSelectedNodeId(sec.nodeIds[0]);
        setTimeout(() => {
          rfInstance.current?.fitView({
            nodes: sec.nodeIds.map((id) => ({ id })),
            padding: 0.25,
            duration: 450,
          });
        }, 40);
      } else {
        setTimeout(() => {
          rfInstance.current?.fitView({ padding: 0.14, duration: 450 });
        }, 40);
      }
    },
    [activeSection, sections]
  );

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedKey("share");
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const startFlow = (flowId: string) => {
    setActiveSection("all");
    setActiveFlowId(flowId);
    setFlowStepIdx(0);
    setIsPlaying(true);
    setTimeout(() => {
      rfInstance.current?.fitView({ padding: 0.14, duration: 400 });
    }, 40);
  };

  const progressPct = Math.round(
    (completedIds.length / Math.max(1, architecture.learningSections.length)) *
      100
  );

  return (
    <div
      ref={containerRef}
      className="flex min-h-[calc(100vh-76px)] flex-col bg-background text-foreground"
    >
      {/* Top Workspace Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card dark:bg-[#111D30] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/devops/architecture-explorer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/60 dark:bg-[#17243A] px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-[var(--border-strong)] hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Explorer
          </Link>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-bold text-foreground sm:text-lg">
                {architecture.title}
              </h1>
              <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-primary">
                {architecture.difficulty}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {architecture.estimatedMinutes} min
              </span>
            </div>
          </div>
        </div>

        {/* Workspace Actions & Flow Triggers */}
        <div className="flex flex-wrap items-center gap-2">
          {architecture.flows.map((flow) => {
            const active = activeFlowId === flow.id;
            return (
              <button
                key={flow.id}
                type="button"
                onClick={() =>
                  active ? setActiveFlowId(null) : startFlow(flow.id)
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-foreground hover:border-primary/50"
                }`}
              >
                <Play className="h-3 w-3 fill-current" />
                {flow.name}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSimOpen((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              simOpen
                ? "border border-primary bg-primary/15 text-primary"
                : "border border-border bg-card text-foreground hover:border-[var(--border-strong)]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Simulator
          </button>

          <button
            type="button"
            onClick={handleResetLayout}
            aria-label="Reset diagram layout"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card dark:bg-[#17243A] px-2.5 py-1.5 text-xs text-muted-foreground transition hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share architecture"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card dark:bg-[#17243A] px-2.5 py-1.5 text-xs text-muted-foreground transition hover:text-foreground"
          >
            {copiedKey === "share" ? (
              <Check className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {copiedKey === "share" ? "Copied" : "Share"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            className="rounded-lg border border-border bg-card dark:bg-[#17243A] p-1.5 text-muted-foreground transition hover:text-foreground"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Section Highlight Bar — Isolate Subsystems */}
      {sections.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-secondary/60 dark:bg-[#0B1220] px-4 py-2 sm:px-6">
          <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Focus Section:
          </span>
          {sections.map((sec) => {
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => selectSection(sec.id)}
                className={`rounded-full px-3 py-1 font-mono text-[11px] transition ${
                  active
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "border border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Split Workspace: Canvas + Right Inspector */}
      <div className="relative flex flex-1 flex-col lg:flex-row">
        {/* Main React Flow Canvas */}
        <div className="relative h-[520px] flex-1 bg-[#F5F8FC] dark:bg-[#0B1220] lg:h-[620px]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onInit={(inst) => {
              rfInstance.current = inst;
            }}
            onNodeClick={(_, node) => {
              if (node.type === "zoneNode") {
                const secId = node.data.sectionId as SectionId;
                selectSection(secId);
                return;
              }
              setActiveSection("all");
              setSelectedNodeId(node.id);
              setInspectorOpen(true);
            }}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.16 }}
            minZoom={0.35}
            maxZoom={1.7}
            proOptions={{ hideAttribution: true }}
          >
            <Background color={isDark ? "#273449" : "#CBD5E1"} gap={24} size={1} />
            <Controls className="!border !border-border !bg-card !text-foreground shadow-sm [&>button]:!border-border [&>button]:!bg-card [&>button]:!text-foreground" />
            <MiniMap
              nodeColor={(n) => (n.type === "zoneNode" ? "transparent" : isDark ? "#38BDF8" : "#0284C7")}
              nodeStrokeColor={(n) =>
                n.type === "zoneNode"
                  ? isDark
                    ? "rgba(56,189,248,0.25)"
                    : "rgba(2,132,199,0.25)"
                  : "transparent"
              }
              maskColor={isDark ? "rgba(11,18,32,0.78)" : "rgba(245,248,252,0.82)"}
              className="hidden !border !border-border !bg-card sm:block"
            />
          </ReactFlow>

          {/* Animated Flow Stepper HUD Overlay */}
          {activeFlow && currentStep && (
            <div className="absolute bottom-4 left-4 right-4 z-20 mx-auto max-w-2xl rounded-2xl border border-primary/40 bg-card/95 dark:bg-[#111D30]/95 p-4 shadow-2xl backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {activeFlow.name} • Step {currentStep.stepNumber} of{" "}
                  {activeFlow.steps.length}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous step"
                    onClick={() => {
                      setIsPlaying(false);
                      setFlowStepIdx((i) => Math.max(0, i - 1));
                    }}
                    className="rounded-lg border border-border bg-card dark:bg-[#17243A] p-1.5 text-foreground hover:border-primary/50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={isPlaying ? "Pause flow" : "Play flow"}
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3 w-3" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-current" /> Play
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Next step"
                    onClick={() => {
                      setIsPlaying(false);
                      setFlowStepIdx((i) =>
                        Math.min(activeFlow.steps.length - 1, i + 1)
                      );
                    }}
                    className="rounded-lg border border-border bg-card dark:bg-[#17243A] p-1.5 text-foreground hover:border-primary/50"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Restart flow"
                    onClick={() => {
                      setFlowStepIdx(0);
                      setIsPlaying(true);
                    }}
                    className="rounded-lg border border-border bg-card dark:bg-[#17243A] p-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Exit animation"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveFlowId(null);
                    }}
                    className="ml-1 rounded-lg border border-border bg-card dark:bg-[#17243A] p-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="mt-2 text-sm font-bold text-foreground">
                {currentStep.title}
              </h3>
              <p className="mt-1 text-xs text-foreground/90">
                {currentStep.summary}
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                Internal: {currentStep.internalDetail}
              </p>
            </div>
          )}

          {/* Deterministic Rule-Based Simulator Overlay */}
          {simOpen && (
            <div className="absolute left-4 top-4 z-20 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-primary/35 bg-card/95 dark:bg-[#111D30]/95 p-4 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {isDocker
                      ? "Container Runtime Simulator"
                      : "Rule-Based Cluster Simulator"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSimOpen(false)}
                  aria-label="Close simulator"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 rounded bg-primary/10 px-2 py-1 font-mono text-[10px] text-primary">
                {isDocker
                  ? "SIMULATED METRICS (not connected to a live Docker daemon)"
                  : "SIMULATED METRICS (not connected to a live cluster)"}
              </p>

              <div className="mt-3 space-y-3 text-xs">
                <div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {isDocker ? "Container Instances" : "Replicas"}
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      {simInput.replicas}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    value={simInput.replicas}
                    onChange={(e) =>
                      setSimInput((s) => ({
                        ...s,
                        replicas: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">CPU Utilization</span>
                    <span className="font-mono font-semibold text-foreground">
                      {simInput.cpuUtilization}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={simInput.cpuUtilization}
                    onChange={(e) =>
                      setSimInput((s) => ({
                        ...s,
                        cpuUtilization: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Memory Limit</span>
                    <span className="font-mono font-semibold text-foreground">
                      {simInput.memoryLimitMb} Mi
                    </span>
                  </div>
                  <input
                    type="range"
                    min={128}
                    max={1024}
                    step={64}
                    value={simInput.memoryLimitMb}
                    onChange={(e) =>
                      setSimInput((s) => ({
                        ...s,
                        memoryLimitMb: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full accent-primary"
                  />
                </div>

                <div className={`grid gap-2 ${isDocker ? "grid-cols-1" : "grid-cols-2"}`}>
                  {!isDocker && (
                    <label className="block">
                      <span className="text-muted-foreground">Worker Nodes</span>
                      <select
                        value={simInput.workerNodes}
                        onChange={(e) =>
                          setSimInput((s) => ({
                            ...s,
                            workerNodes: Number(e.target.value),
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-border bg-background dark:bg-[#17243A] px-2 py-1.5 text-xs text-foreground"
                      >
                        <option value={1}>1 Node</option>
                        <option value={2}>2 Nodes</option>
                        <option value={3}>3 Nodes</option>
                      </select>
                    </label>
                  )}
                  <label className="block">
                    <span className="text-muted-foreground">
                      {isDocker ? "Container Health" : "Pod Health"}
                    </span>
                    <select
                      value={simInput.podHealth}
                      onChange={(e) =>
                        setSimInput((s) => ({
                          ...s,
                          podHealth: e.target.value as SimulationStateInput["podHealth"],
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-border bg-background dark:bg-[#17243A] px-2 py-1.5 text-xs text-foreground"
                    >
                      <option value="healthy">Healthy</option>
                      <option value="oom-killed">OOMKilled (Exit 137)</option>
                      <option value="crash-loop">
                        {isDocker ? "Restart Loop" : "CrashLoopBackOff"}
                      </option>
                    </select>
                  </label>
                </div>

                {!isDocker && (
                  <label className="flex items-center justify-between rounded-lg border border-border bg-secondary/60 dark:bg-[#17243A] px-3 py-2">
                    <span className="text-muted-foreground">Simulate Node 2 Failure</span>
                    <input
                      type="checkbox"
                      checked={simInput.nodeHealth === "node-2-down"}
                      onChange={(e) =>
                        setSimInput((s) => ({
                          ...s,
                          nodeHealth: e.target.checked
                            ? "node-2-down"
                            : "all-ready",
                        }))
                      }
                      className="accent-primary"
                    />
                  </label>
                )}
              </div>

              <div className="mt-3 space-y-2 border-t border-border pt-3">
                <div className="font-mono text-[11px] font-semibold text-foreground">
                  {simResult.summary}
                </div>
                {simResult.explanations.map((exp, i) => (
                  <p key={i} className="text-[11px] leading-relaxed text-muted-foreground">
                    • {exp}
                  </p>
                ))}
                <div className="max-h-24 space-y-1 overflow-y-auto pt-1 font-mono text-[10px]">
                  {simResult.events.map((ev, i) => (
                    <div
                      key={i}
                      className={`rounded px-2 py-1 ${
                        ev.type === "Warning"
                          ? "bg-amber-500/12 text-amber-700 dark:text-[#FFB84D]"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      [{ev.reason}] {ev.object}: {ev.message}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!inspectorOpen && (
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="absolute right-4 top-4 z-10 rounded-full border border-border bg-secondary/60 dark:bg-card dark:bg-[#17243A] px-3.5 py-1.5 font-mono text-xs text-foreground shadow-lg hover:border-primary"
            >
              Open Inspector
            </button>
          )}
        </div>

        {/* Right Component Inspector Panel */}
        {inspectorOpen && (
          <aside className="flex w-full flex-col border-t border-border bg-card dark:bg-[#111D30] lg:h-[620px] lg:w-[380px] lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-primary">
                  {selectedNodeData.componentType}
                </div>
                <h2 className="text-base font-bold text-foreground">
                  {selectedNodeData.label}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Collapse inspector"
                onClick={() => setInspectorOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  Overview
                </h3>
                <p className="mt-1.5 leading-relaxed text-foreground/90">
                  {selectedNodeData.overview}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  Responsibilities
                </h3>
                <ul className="mt-1.5 space-y-1.5 text-xs text-muted-foreground">
                  {selectedNodeData.responsibilities.map((r) => (
                    <li key={r} className="flex gap-2">
                      <span className="text-primary">•</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  How It Works
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {selectedNodeData.howItWorks}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Configuration / Command
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy("node-cfg", selectedNodeData.configExample)
                    }
                    className="inline-flex items-center gap-1 font-mono text-[10px] text-primary"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedKey === "node-cfg" ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="mt-1.5 overflow-x-auto rounded-xl border border-[#273449] bg-[#0B1220] p-3 font-mono text-[11px] text-[#F8FAFC]">
                  {selectedNodeData.configExample}
                </pre>
              </div>

              {selectedNodeData.relatedComponents.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Related Components
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedNodeData.relatedComponents.map((relId) => (
                      <button
                        key={relId}
                        type="button"
                        onClick={() => setSelectedNodeId(relId)}
                        className="rounded-full border border-border bg-card dark:bg-[#17243A] px-2.5 py-1 font-mono text-[11px] text-foreground hover:border-primary/60 hover:text-primary"
                      >
                        {relId}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedNodeData.troubleshooting.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Troubleshooting
                  </h3>
                  {selectedNodeData.troubleshooting.map((t, i) => (
                    <div
                      key={i}
                      className="mt-2 rounded-xl border border-border bg-secondary/50 dark:bg-[#17243A] p-3 text-xs"
                    >
                      <div className="font-semibold text-amber-600 dark:text-[#FFB84D]">
                        {t.symptom}
                      </div>
                      <p className="mt-1 text-muted-foreground">{t.cause}</p>
                      <p className="mt-1 text-primary">Fix: {t.fix}</p>
                    </div>
                  ))}
                </div>
              )}

              {selectedNodeData.interviewQuestions.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Interview Question
                  </h3>
                  {selectedNodeData.interviewQuestions.map((qa, i) => (
                    <div
                      key={i}
                      className="mt-2 rounded-xl border border-border bg-secondary/50 dark:bg-[#17243A] p-3 text-xs"
                    >
                      <div className="font-semibold text-foreground">
                        Q: {qa.question}
                      </div>
                      <p className="mt-1.5 leading-relaxed text-muted-foreground">
                        {qa.answer}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Learning Progress Tracker */}
              <div className="rounded-xl border border-border bg-secondary/60 dark:bg-[#17243A] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">
                    Learning Progress
                  </span>
                  <span className="font-mono text-primary">
                    {progressPct}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="mt-3 space-y-1.5">
                  {architecture.learningSections.map((sec) => {
                    const done = completedIds.includes(sec.id);
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => toggleSectionDone(sec.id)}
                        className="flex w-full items-start gap-2 rounded-lg p-1.5 text-left text-xs transition hover:bg-accent"
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            done ? "text-primary" : "text-muted-foreground/40"
                          }`}
                        />
                        <span
                          className={
                            done
                              ? "text-muted-foreground line-through"
                              : "text-foreground"
                          }
                        >
                          {sec.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Collapsible & Resizable Learning Panel */}
      <section className="border-t border-border bg-card dark:bg-[#111D30]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ["overview", "Overview"],
                ["how-it-works", "How it works"],
                ["yaml", isDocker ? "Dockerfile & Compose" : "YAML / Configuration"],
                ["cli", "CLI commands"],
                ["troubleshooting", "Troubleshooting"],
                ["interview", "Interview questions"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setBottomTab(key);
                  if (bottomSize === "collapsed") setBottomSize("normal");
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  bottomTab === key
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setBottomSize((s) => (s === "tall" ? "normal" : "tall"))
              }
              className="rounded-lg border border-border bg-card dark:bg-[#17243A] px-2.5 py-1 font-mono text-[11px] text-muted-foreground hover:text-foreground"
            >
              {bottomSize === "tall" ? "Compact" : "Expand"}
            </button>
            <button
              type="button"
              aria-label="Toggle learning panel"
              onClick={() =>
                setBottomSize((s) =>
                  s === "collapsed" ? "normal" : "collapsed"
                )
              }
              className="rounded-lg border border-border bg-card dark:bg-[#17243A] p-1 text-muted-foreground hover:text-foreground"
            >
              {bottomSize === "collapsed" ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {bottomSize !== "collapsed" && (
          <div
            className={`overflow-y-auto px-4 py-6 sm:px-6 ${
              bottomSize === "tall" ? "max-h-[520px]" : "max-h-[300px]"
            }`}
          >
            <div className="mx-auto max-w-6xl">
              {bottomTab === "overview" && (
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="rounded-2xl border border-border bg-card dark:bg-[#17243A] p-5">
                    <div className="font-mono text-xs text-primary">
                      BEGINNER PERSPECTIVE
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                      {architecture.beginnerOverview}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-card dark:bg-[#17243A] p-5">
                    <div className="font-mono text-xs text-primary">
                      PRODUCTION ARCHITECTURE
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {architecture.advancedOverview}
                    </p>
                  </div>
                </div>
              )}

              {bottomTab === "how-it-works" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-border bg-card dark:bg-[#17243A] p-5">
                    <h3 className="font-semibold text-foreground">
                      Core Architectural Principles
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                      {architecture.howItWorksOverview.map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="text-primary">→</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-border bg-card dark:bg-[#17243A] p-5">
                    <h3 className="font-semibold text-foreground">
                      Common Mistakes to Avoid
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                      {architecture.commonMistakes.map((m) => (
                        <li key={m} className="flex gap-2">
                          <span className="text-amber-600 dark:text-[#FFB84D]">!</span>
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {bottomTab === "yaml" && (
                <div className="overflow-hidden rounded-2xl border border-border">
                  <div className="flex items-center justify-between border-b border-border bg-card dark:bg-[#17243A] px-4 py-2 font-mono text-xs">
                    <span className="text-muted-foreground">
                      {isDocker
                        ? "Dockerfile + docker-compose.yml (editable sandbox)"
                        : "deployment-and-service.yaml (editable sandbox)"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("yaml", yamlCode)}
                      className="inline-flex items-center gap-1 text-primary"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedKey === "yaml"
                        ? "Copied"
                        : isDocker
                          ? "Copy Config"
                          : "Copy YAML"}
                    </button>
                  </div>
                  <CodeEditor
                    value={yamlCode}
                    onChange={setYamlCode}
                    onRun={() => setSimOpen(true)}
                    label={
                      isDocker
                        ? "Dockerfile and Compose manifest editor"
                        : "Kubernetes YAML manifest editor"
                    }
                    language="javascript"
                    height="h-60"
                  />
                </div>
              )}

              {bottomTab === "cli" && (
                <div className="grid gap-3 md:grid-cols-2">
                  {architecture.cliCommands.map((c) => (
                    <div
                      key={c.command}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card dark:bg-[#17243A] p-4"
                    >
                      <div className="min-w-0">
                        <code className="block truncate font-mono text-xs font-semibold text-primary">
                          $ {c.command}
                        </code>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {c.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(c.command, c.command)}
                        className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
                        aria-label={`Copy ${c.command}`}
                      >
                        {copiedKey === c.command ? (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {bottomTab === "troubleshooting" && (
                <div className="grid gap-4 md:grid-cols-3">
                  {architecture.troubleshootingScenarios.map((sc) => (
                    <div
                      key={sc.symptom}
                      className="rounded-2xl border border-border bg-card dark:bg-[#17243A] p-4 text-xs"
                    >
                      <div className="font-semibold text-amber-600 dark:text-[#FFB84D]">
                        {sc.symptom}
                      </div>
                      <p className="mt-2 text-muted-foreground">
                        <strong className="text-foreground">Cause:</strong>{" "}
                        {sc.cause}
                      </p>
                      <p className="mt-2 text-primary">
                        <strong>Fix:</strong> {sc.fix}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {bottomTab === "interview" && (
                <div className="grid gap-4 md:grid-cols-3">
                  {architecture.interviewQuestions.map((qa) => (
                    <div
                      key={qa.question}
                      className="rounded-2xl border border-border bg-card dark:bg-[#17243A] p-4 text-xs"
                    >
                      <div className="font-semibold text-foreground">
                        {qa.question}
                      </div>
                      <p className="mt-2 leading-relaxed text-muted-foreground">
                        {qa.answer}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
