"use client";

export function NeuralDomainVisual() {
  const nodes = [
    { cx: 95, cy: 52, r: 4.5, glow: true },
    { cx: 145, cy: 40, r: 3.5, glow: false },
    { cx: 175, cy: 82, r: 5, glow: true },
    { cx: 155, cy: 132, r: 4, glow: false },
    { cx: 105, cy: 144, r: 4.5, glow: true },
    { cx: 65, cy: 108, r: 3.5, glow: false },
    { cx: 120, cy: 92, r: 6.5, glow: true },
  ];
  const edges = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 0],
    [0, 6],
    [1, 6],
    [2, 6],
    [3, 6],
    [4, 6],
    [5, 6],
  ];

  return (
    <div
      aria-hidden="true"
      className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#0B1220] transition-transform duration-500 ease-out group-hover:scale-[1.02]"
    >
      <div className="pointer-events-none absolute h-32 w-32 rounded-full bg-[#38BDF8]/15 blur-2xl transition-opacity duration-500 group-hover:opacity-90" />
      <svg
        viewBox="0 0 240 180"
        className="h-full w-full max-w-[260px] transition-transform duration-500 ease-out group-hover:rotate-3"
      >
        <circle
          cx="120"
          cy="92"
          r="62"
          fill="none"
          stroke="rgba(99,102,241,0.28)"
          strokeDasharray="3 4"
        />
        <circle
          cx="120"
          cy="92"
          r="42"
          fill="rgba(56,189,248,0.06)"
          stroke="rgba(56,189,248,0.2)"
        />
        {edges.map(([a, b], idx) => (
          <line
            key={idx}
            x1={nodes[a].cx}
            y1={nodes[a].cy}
            x2={nodes[b].cx}
            y2={nodes[b].cy}
            stroke="rgba(56,189,248,0.42)"
            strokeWidth="1.2"
          />
        ))}
        {nodes.map((n, idx) => (
          <circle
            key={idx}
            cx={n.cx}
            cy={n.cy}
            r={n.r}
            fill={n.glow ? "#38BDF8" : "#F8FAFC"}
            opacity={n.glow ? 0.95 : 0.75}
          />
        ))}
      </svg>
    </div>
  );
}

export function CloudDomainVisual() {
  const nodes = [
    { name: "ingress-edge", status: "LIVE", latency: "4ms" },
    { name: "k8s-worker-01", status: "READY", latency: "12ms" },
    { name: "docker-runner", status: "SYNCED", latency: "8ms" },
  ];

  return (
    <div
      aria-hidden="true"
      className="relative flex h-44 w-full flex-col justify-center gap-2.5 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#0B1220] p-4 transition-transform duration-500 ease-out group-hover:scale-[1.02]"
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-[#38BDF8]/15 blur-2xl" />
      {nodes.map((node, i) => (
        <div
          key={node.name}
          style={{ transform: `translateX(${i * 8}px)` }}
          className="flex items-center justify-between rounded-lg border border-[#273449] bg-[#17243A]/90 px-3 py-2 font-mono text-[11px] transition-transform duration-300 group-hover:translate-x-2"
        >
          <span className="flex items-center gap-2 text-[#F8FAFC]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
            {node.name}
          </span>
          <span className="flex items-center gap-2 text-[#A8B4C7]">
            <span>{node.latency}</span>
            <span className="rounded bg-[#38BDF8]/15 px-1.5 py-0.5 text-[10px] text-[#38BDF8]">
              {node.status}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function SystemsDomainVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-28 w-full items-center justify-between gap-2 overflow-hidden rounded-xl border border-border bg-[#F8FAFC] px-4 transition-transform duration-300 group-hover:translate-y-[-2px] dark:border-[#273449] dark:bg-[#0B1220]"
    >
      {["Gateway", "Event Bus", "Primary DB"].map((label, idx) => (
        <div key={label} className="flex items-center gap-2">
          <div className="rounded-lg border border-border bg-card px-2.5 py-2 text-center font-mono text-[10px] font-medium text-foreground shadow-2xs dark:border-[#273449] dark:bg-[#17243A]">
            <div className="mx-auto mb-1 h-1.5 w-1.5 rounded-full bg-primary" />
            {label}
          </div>
          {idx < 2 && (
            <div className="h-[1px] w-4 bg-gradient-to-r from-[#0284C7] to-[#6366F1]/50 dark:from-[#38BDF8] sm:w-6" />
          )}
        </div>
      ))}
    </div>
  );
}

export function ToolsDomainVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-28 w-full flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#0B1220] p-3.5 font-mono text-[11px] transition-transform duration-300 group-hover:translate-y-[-2px]"
    >
      <div className="flex items-center justify-between text-[10px] text-[#A8B4C7]">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="ml-1">copilot-cli</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[#38BDF8]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
          AI READY
        </span>
      </div>
      <div className="space-y-1 text-[#F8FAFC]">
        <div className="truncate">
          <span className="text-[#38BDF8]">$</span> npx panda-agent --verify
        </div>
        <div className="truncate text-[#A8B4C7]">
          ✓ 4 checks passed in 0.42s
        </div>
      </div>
    </div>
  );
}
