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
      className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-white/[0.06] bg-[#121212]/90 transition-transform duration-500 ease-out group-hover:scale-[1.02]"
    >
      <div className="pointer-events-none absolute h-32 w-32 rounded-full bg-[#B8FF45]/10 blur-2xl transition-opacity duration-500 group-hover:opacity-90" />
      <svg
        viewBox="0 0 240 180"
        className="h-full w-full max-w-[260px] transition-transform duration-500 ease-out group-hover:rotate-3"
      >
        <circle
          cx="120"
          cy="92"
          r="62"
          fill="none"
          stroke="rgba(184,255,69,0.16)"
          strokeDasharray="3 4"
        />
        <circle
          cx="120"
          cy="92"
          r="42"
          fill="rgba(184,255,69,0.04)"
          stroke="rgba(255,255,255,0.08)"
        />
        {edges.map(([a, b], idx) => (
          <line
            key={idx}
            x1={nodes[a].cx}
            y1={nodes[a].cy}
            x2={nodes[b].cx}
            y2={nodes[b].cy}
            stroke="rgba(184,255,69,0.34)"
            strokeWidth="1.2"
          />
        ))}
        {nodes.map((n, idx) => (
          <circle
            key={idx}
            cx={n.cx}
            cy={n.cy}
            r={n.r}
            fill={n.glow ? "#B8FF45" : "#F5F5F0"}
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
      className="relative flex h-44 w-full flex-col justify-center gap-2.5 overflow-hidden rounded-xl border border-white/[0.06] bg-[#121212]/90 p-4 transition-transform duration-500 ease-out group-hover:scale-[1.02]"
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-[#B8FF45]/10 blur-2xl" />
      {nodes.map((node, i) => (
        <div
          key={node.name}
          style={{ transform: `translateX(${i * 8}px)` }}
          className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#181818]/90 px-3 py-2 font-mono text-[11px] transition-transform duration-300 group-hover:translate-x-2"
        >
          <span className="flex items-center gap-2 text-[#F5F5F0]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B8FF45]" />
            {node.name}
          </span>
          <span className="flex items-center gap-2 text-[#A3A3A3]">
            <span>{node.latency}</span>
            <span className="rounded bg-[#B8FF45]/15 px-1.5 py-0.5 text-[10px] text-[#B8FF45]">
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
      className="relative flex h-28 w-full items-center justify-between gap-2 overflow-hidden rounded-xl border border-white/[0.06] bg-[#121212]/90 px-4 transition-transform duration-300 group-hover:translate-y-[-2px]"
    >
      {["Gateway", "Event Bus", "Primary DB"].map((label, idx) => (
        <div key={label} className="flex items-center gap-2">
          <div className="rounded-lg border border-white/[0.08] bg-[#181818] px-2.5 py-2 text-center font-mono text-[10px] text-[#F5F5F0]">
            <div className="mx-auto mb-1 h-1.5 w-1.5 rounded-full bg-[#B8FF45]" />
            {label}
          </div>
          {idx < 2 && (
            <div className="h-[1px] w-4 bg-gradient-to-r from-[#B8FF45]/70 to-white/15 sm:w-6" />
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
      className="relative flex h-28 w-full flex-col justify-between overflow-hidden rounded-xl border border-white/[0.06] bg-[#121212]/90 p-3.5 font-mono text-[11px] transition-transform duration-300 group-hover:translate-y-[-2px]"
    >
      <div className="flex items-center justify-between text-[10px] text-[#A3A3A3]">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="ml-1">copilot-cli</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[#B8FF45]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#B8FF45]" />
          AI READY
        </span>
      </div>
      <div className="space-y-1 text-[#F5F5F0]">
        <div className="truncate">
          <span className="text-[#B8FF45]">$</span> npx panda-agent --verify
        </div>
        <div className="truncate text-[#A3A3A3]">
          ✓ 4 checks passed in 0.42s
        </div>
      </div>
    </div>
  );
}
