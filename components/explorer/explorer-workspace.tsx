"use client";

import "@xyflow/react/dist/style.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

type SectionId =
  | "all"
  | "outside"
  | "networking"
  | "master"
  | "worker-1"
  | "worker-2"
  | "workers";

const SECTIONS: { id: SectionId; label: string; nodeIds: string[] }[] = [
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
      accentHex: "#B8FF45",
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
      accentHex: "#F5F5F0",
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
      accentHex: "#B8FF45",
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

  const [selectedNodeId, setSelectedNodeId] = useState<string>("api-server");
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

  const simResult = useMemo(() => runSimulation(simInput), [simInput]);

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
    const zones = architecture.slug === "kubernetes-cluster" ? CLUSTER_ZONES : [];
    return [...zones, ...infra];
  }, [architecture.nodes, architecture.slug]);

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
          color: "#525252",
          width: 14,
          height: 14,
        },
        style: { stroke: "rgba(255,255,255,0.22)", strokeWidth: 1.5 },
        labelStyle: {
          fill: "#A3A3A3",
          fontSize: 10,
          fontFamily: "var(--font-mono)",
        },
        labelBgStyle: { fill: "#101010", fillOpacity: 0.85 },
      })),
    [architecture.edges]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const sectionNodeSet = useMemo(() => {
    if (activeSection === "all") return null;
    const found = SECTIONS.find((s) => s.id === activeSection);
    return found ? new Set(found.nodeIds) : null;
  }, [activeSection]);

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
            color: active ? "#B8FF45" : "#525252",
            width: 14,
            height: 14,
          },
          style: {
            stroke: active ? "#B8FF45" : "rgba(255,255,255,0.16)",
            strokeWidth: active ? 2.4 : 1.3,
            opacity: flowEdges || sectionNodeSet ? (active ? 1 : 0.18) : active ? 1 : 0.55,
          },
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

      const sec = SECTIONS.find((s) => s.id === next);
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
    [activeSection]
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
      className="flex min-h-[calc(100vh-76px)] flex-col bg-[#101010] text-[#F5F5F0]"
    >
      {/* Top Workspace Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#141414] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/devops/architecture-explorer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#181818] px-3 py-1.5 text-xs font-medium text-[#A3A3A3] transition hover:border-white/25 hover:text-[#F5F5F0]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Explorer
          </Link>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-bold text-[#F5F5F0] sm:text-lg">
                {architecture.title}
              </h1>
              <span className="rounded-full border border-[#B8FF45]/30 bg-[#B8FF45]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#B8FF45]">
                {architecture.difficulty}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-[#A3A3A3]">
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
                    ? "bg-[#B8FF45] text-[#101010]"
                    : "border border-white/10 bg-[#181818] text-[#F5F5F0] hover:border-[#B8FF45]/50"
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
                ? "border border-[#B8FF45] bg-[#B8FF45]/15 text-[#B8FF45]"
                : "border border-white/10 bg-[#181818] text-[#F5F5F0] hover:border-white/25"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Simulator
          </button>

          <button
            type="button"
            onClick={handleResetLayout}
            aria-label="Reset diagram layout"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#181818] px-2.5 py-1.5 text-xs text-[#A3A3A3] transition hover:text-[#F5F5F0]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share architecture"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#181818] px-2.5 py-1.5 text-xs text-[#A3A3A3] transition hover:text-[#F5F5F0]"
          >
            {copiedKey === "share" ? (
              <Check className="h-3.5 w-3.5 text-[#B8FF45]" />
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
            className="rounded-lg border border-white/10 bg-[#181818] p-1.5 text-[#A3A3A3] transition hover:text-[#F5F5F0]"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Section Highlight Bar — Isolate Outside / Master / Worker Nodes */}
      {architecture.slug === "kubernetes-cluster" && (
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] bg-[#121212] px-4 py-2 sm:px-6">
          <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#A3A3A3]">
            Focus Section:
          </span>
          {SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => selectSection(sec.id)}
                className={`rounded-full px-3 py-1 font-mono text-[11px] transition ${
                  active
                    ? "bg-[#B8FF45] font-semibold text-[#101010]"
                    : "border border-white/10 bg-[#181818] text-[#A3A3A3] hover:border-[#B8FF45]/50 hover:text-[#F5F5F0]"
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
        <div className="relative h-[520px] flex-1 bg-[#101010] lg:h-[620px]">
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
            <Background color="#242424" gap={24} size={1} />
            <Controls className="!border-white/10 !bg-[#181818] !text-[#F5F5F0]" />
            <MiniMap
              nodeColor={(n) => (n.type === "zoneNode" ? "transparent" : "#B8FF45")}
              nodeStrokeColor={(n) =>
                n.type === "zoneNode" ? "rgba(184,255,69,0.25)" : "transparent"
              }
              maskColor="rgba(16,16,16,0.78)"
              className="hidden !border !border-white/10 !bg-[#141414] sm:block"
            />
          </ReactFlow>

          {/* Animated Flow Stepper HUD Overlay */}
          {activeFlow && currentStep && (
            <div className="absolute bottom-4 left-4 right-4 z-20 mx-auto max-w-2xl rounded-2xl border border-[#B8FF45]/40 bg-[#141414]/95 p-4 shadow-2xl backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8FF45]">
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
                    className="rounded-lg border border-white/10 bg-[#181818] p-1.5 text-[#F5F5F0] hover:border-[#B8FF45]/50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={isPlaying ? "Pause flow" : "Play flow"}
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#B8FF45] px-2.5 py-1 text-xs font-semibold text-[#101010]"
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
                    className="rounded-lg border border-white/10 bg-[#181818] p-1.5 text-[#F5F5F0] hover:border-[#B8FF45]/50"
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
                    className="rounded-lg border border-white/10 bg-[#181818] p-1.5 text-[#A3A3A3] hover:text-[#F5F5F0]"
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
                    className="ml-1 rounded-lg border border-white/10 bg-[#181818] p-1.5 text-[#A3A3A3] hover:text-[#F5F5F0]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="mt-2 text-sm font-bold text-[#F5F5F0]">
                {currentStep.title}
              </h3>
              <p className="mt-1 text-xs text-[#F5F5F0]/90">
                {currentStep.summary}
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-[#A3A3A3]">
                Internal: {currentStep.internalDetail}
              </p>
            </div>
          )}

          {/* Deterministic Rule-Based Simulator Overlay */}
          {simOpen && (
            <div className="absolute left-4 top-4 z-20 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[#B8FF45]/35 bg-[#141414]/95 p-4 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#B8FF45]" />
                  <span className="font-mono text-xs font-semibold text-[#F5F5F0]">
                    Rule-Based Cluster Simulator
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSimOpen(false)}
                  aria-label="Close simulator"
                  className="text-[#A3A3A3] hover:text-[#F5F5F0]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 rounded bg-[#B8FF45]/10 px-2 py-1 font-mono text-[10px] text-[#B8FF45]">
                SIMULATED METRICS (not connected to a live cluster)
              </p>

              <div className="mt-3 space-y-3 text-xs">
                <div>
                  <div className="flex justify-between">
                    <span className="text-[#A3A3A3]">Replicas</span>
                    <span className="font-mono font-semibold text-[#F5F5F0]">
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
                    className="mt-1 w-full accent-[#B8FF45]"
                  />
                </div>

                <div>
                  <div className="flex justify-between">
                    <span className="text-[#A3A3A3]">CPU Utilization</span>
                    <span className="font-mono font-semibold text-[#F5F5F0]">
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
                    className="mt-1 w-full accent-[#B8FF45]"
                  />
                </div>

                <div>
                  <div className="flex justify-between">
                    <span className="text-[#A3A3A3]">Memory Limit</span>
                    <span className="font-mono font-semibold text-[#F5F5F0]">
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
                    className="mt-1 w-full accent-[#B8FF45]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[#A3A3A3]">Worker Nodes</span>
                    <select
                      value={simInput.workerNodes}
                      onChange={(e) =>
                        setSimInput((s) => ({
                          ...s,
                          workerNodes: Number(e.target.value),
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-white/10 bg-[#181818] px-2 py-1.5 text-xs text-[#F5F5F0]"
                    >
                      <option value={1}>1 Node</option>
                      <option value={2}>2 Nodes</option>
                      <option value={3}>3 Nodes</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[#A3A3A3]">Pod Health</span>
                    <select
                      value={simInput.podHealth}
                      onChange={(e) =>
                        setSimInput((s) => ({
                          ...s,
                          podHealth: e.target.value as SimulationStateInput["podHealth"],
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-white/10 bg-[#181818] px-2 py-1.5 text-xs text-[#F5F5F0]"
                    >
                      <option value="healthy">Healthy</option>
                      <option value="oom-killed">OOMKilled</option>
                      <option value="crash-loop">CrashLoopBackOff</option>
                    </select>
                  </label>
                </div>

                <label className="flex items-center justify-between rounded-lg border border-white/10 bg-[#181818] px-3 py-2">
                  <span className="text-[#A3A3A3]">Simulate Node 2 Failure</span>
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
                    className="accent-[#B8FF45]"
                  />
                </label>
              </div>

              <div className="mt-3 space-y-2 border-t border-white/[0.08] pt-3">
                <div className="font-mono text-[11px] font-semibold text-[#F5F5F0]">
                  {simResult.summary}
                </div>
                {simResult.explanations.map((exp, i) => (
                  <p key={i} className="text-[11px] leading-relaxed text-[#A3A3A3]">
                    • {exp}
                  </p>
                ))}
                <div className="max-h-24 space-y-1 overflow-y-auto pt-1 font-mono text-[10px]">
                  {simResult.events.map((ev, i) => (
                    <div
                      key={i}
                      className={`rounded px-2 py-1 ${
                        ev.type === "Warning"
                          ? "bg-[#FFB84D]/10 text-[#FFB84D]"
                          : "bg-white/5 text-[#A3A3A3]"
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
              className="absolute right-4 top-4 z-10 rounded-full border border-white/15 bg-[#181818] px-3.5 py-1.5 font-mono text-xs text-[#F5F5F0] shadow-lg hover:border-[#B8FF45]"
            >
              Open Inspector
            </button>
          )}
        </div>

        {/* Right Component Inspector Panel */}
        {inspectorOpen && (
          <aside className="flex w-full flex-col border-t border-white/[0.08] bg-[#141414] lg:h-[620px] lg:w-[380px] lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#B8FF45]">
                  {selectedNodeData.componentType}
                </div>
                <h2 className="text-base font-bold text-[#F5F5F0]">
                  {selectedNodeData.label}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Collapse inspector"
                onClick={() => setInspectorOpen(false)}
                className="rounded-lg p-1 text-[#A3A3A3] hover:bg-white/5 hover:text-[#F5F5F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#A3A3A3]">
                  Overview
                </h3>
                <p className="mt-1.5 leading-relaxed text-[#F5F5F0]/90">
                  {selectedNodeData.overview}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#A3A3A3]">
                  Responsibilities
                </h3>
                <ul className="mt-1.5 space-y-1.5 text-xs text-[#A3A3A3]">
                  {selectedNodeData.responsibilities.map((r) => (
                    <li key={r} className="flex gap-2">
                      <span className="text-[#B8FF45]">•</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#A3A3A3]">
                  How It Works
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A3A3A3]">
                  {selectedNodeData.howItWorks}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#A3A3A3]">
                    Configuration / Command
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy("node-cfg", selectedNodeData.configExample)
                    }
                    className="inline-flex items-center gap-1 font-mono text-[10px] text-[#B8FF45]"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedKey === "node-cfg" ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="mt-1.5 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#101010] p-3 font-mono text-[11px] text-[#F5F5F0]">
                  {selectedNodeData.configExample}
                </pre>
              </div>

              {selectedNodeData.relatedComponents.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#A3A3A3]">
                    Related Components
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedNodeData.relatedComponents.map((relId) => (
                      <button
                        key={relId}
                        type="button"
                        onClick={() => setSelectedNodeId(relId)}
                        className="rounded-full border border-white/10 bg-[#181818] px-2.5 py-1 font-mono text-[11px] text-[#F5F5F0] hover:border-[#B8FF45]/60 hover:text-[#B8FF45]"
                      >
                        {relId}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedNodeData.troubleshooting.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#A3A3A3]">
                    Troubleshooting
                  </h3>
                  {selectedNodeData.troubleshooting.map((t, i) => (
                    <div
                      key={i}
                      className="mt-2 rounded-xl border border-white/[0.08] bg-[#181818] p-3 text-xs"
                    >
                      <div className="font-semibold text-[#FFB84D]">
                        {t.symptom}
                      </div>
                      <p className="mt-1 text-[#A3A3A3]">{t.cause}</p>
                      <p className="mt-1 text-[#B8FF45]">Fix: {t.fix}</p>
                    </div>
                  ))}
                </div>
              )}

              {selectedNodeData.interviewQuestions.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#A3A3A3]">
                    Interview Question
                  </h3>
                  {selectedNodeData.interviewQuestions.map((qa, i) => (
                    <div
                      key={i}
                      className="mt-2 rounded-xl border border-white/[0.08] bg-[#181818] p-3 text-xs"
                    >
                      <div className="font-semibold text-[#F5F5F0]">
                        Q: {qa.question}
                      </div>
                      <p className="mt-1.5 leading-relaxed text-[#A3A3A3]">
                        {qa.answer}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Learning Progress Tracker */}
              <div className="rounded-xl border border-white/[0.08] bg-[#181818] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F5F5F0]">
                    Learning Progress
                  </span>
                  <span className="font-mono text-[#B8FF45]">
                    {progressPct}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-[#B8FF45] transition-all duration-300"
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
                        className="flex w-full items-start gap-2 rounded-lg p-1.5 text-left text-xs transition hover:bg-white/5"
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            done ? "text-[#B8FF45]" : "text-white/25"
                          }`}
                        />
                        <span
                          className={
                            done
                              ? "text-[#A3A3A3] line-through"
                              : "text-[#F5F5F0]"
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
      <section className="border-t border-white/[0.08] bg-[#141414]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ["overview", "Overview"],
                ["how-it-works", "How it works"],
                ["yaml", "YAML / Configuration"],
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
                    ? "bg-[#B8FF45] font-semibold text-[#101010]"
                    : "text-[#A3A3A3] hover:bg-white/5 hover:text-[#F5F5F0]"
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
              className="rounded-lg border border-white/10 bg-[#181818] px-2.5 py-1 font-mono text-[11px] text-[#A3A3A3] hover:text-[#F5F5F0]"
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
              className="rounded-lg border border-white/10 bg-[#181818] p-1 text-[#A3A3A3] hover:text-[#F5F5F0]"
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
                  <div className="rounded-2xl border border-white/[0.08] bg-[#181818] p-5">
                    <div className="font-mono text-xs text-[#B8FF45]">
                      BEGINNER PERSPECTIVE
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#F5F5F0]/90">
                      {architecture.beginnerOverview}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-[#181818] p-5">
                    <div className="font-mono text-xs text-[#B8FF45]">
                      PRODUCTION ARCHITECTURE
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#A3A3A3]">
                      {architecture.advancedOverview}
                    </p>
                  </div>
                </div>
              )}

              {bottomTab === "how-it-works" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#181818] p-5">
                    <h3 className="font-semibold text-[#F5F5F0]">
                      Core Architectural Principles
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-[#A3A3A3]">
                      {architecture.howItWorksOverview.map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="text-[#B8FF45]">→</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-[#181818] p-5">
                    <h3 className="font-semibold text-[#F5F5F0]">
                      Common Mistakes to Avoid
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-[#A3A3A3]">
                      {architecture.commonMistakes.map((m) => (
                        <li key={m} className="flex gap-2">
                          <span className="text-[#FFB84D]">!</span>
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {bottomTab === "yaml" && (
                <div className="overflow-hidden rounded-2xl border border-white/[0.08]">
                  <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#181818] px-4 py-2 font-mono text-xs">
                    <span className="text-[#A3A3A3]">
                      deployment-and-service.yaml (editable sandbox)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("yaml", yamlCode)}
                      className="inline-flex items-center gap-1 text-[#B8FF45]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedKey === "yaml" ? "Copied" : "Copy YAML"}
                    </button>
                  </div>
                  <CodeEditor
                    value={yamlCode}
                    onChange={setYamlCode}
                    onRun={() => setSimOpen(true)}
                    label="Kubernetes YAML manifest editor"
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
                      className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#181818] p-4"
                    >
                      <div className="min-w-0">
                        <code className="block truncate font-mono text-xs font-semibold text-[#B8FF45]">
                          $ {c.command}
                        </code>
                        <p className="mt-1 text-xs text-[#A3A3A3]">
                          {c.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(c.command, c.command)}
                        className="shrink-0 rounded p-1 text-[#A3A3A3] hover:text-[#F5F5F0]"
                        aria-label={`Copy ${c.command}`}
                      >
                        {copiedKey === c.command ? (
                          <Check className="h-3.5 w-3.5 text-[#B8FF45]" />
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
                      className="rounded-2xl border border-white/[0.08] bg-[#181818] p-4 text-xs"
                    >
                      <div className="font-semibold text-[#FFB84D]">
                        {sc.symptom}
                      </div>
                      <p className="mt-2 text-[#A3A3A3]">
                        <strong className="text-[#F5F5F0]">Cause:</strong>{" "}
                        {sc.cause}
                      </p>
                      <p className="mt-2 text-[#B8FF45]">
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
                      className="rounded-2xl border border-white/[0.08] bg-[#181818] p-4 text-xs"
                    >
                      <div className="font-semibold text-[#F5F5F0]">
                        {qa.question}
                      </div>
                      <p className="mt-2 leading-relaxed text-[#A3A3A3]">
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
