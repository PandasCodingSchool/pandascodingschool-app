"use client";

import dynamic from "next/dynamic";
import type { ArchitectureDefinition } from "@/types/architecture";

const ExplorerWorkspace = dynamic(
  () =>
    import("./explorer-workspace").then((m) => m.ExplorerWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#101010] font-mono text-sm text-[#B8FF45]">
        Loading Interactive Architecture Workspace...
      </div>
    ),
  }
);

export function WorkspaceClientLoader({
  architecture,
}: {
  architecture: ArchitectureDefinition;
}) {
  return <ExplorerWorkspace architecture={architecture} />;
}
