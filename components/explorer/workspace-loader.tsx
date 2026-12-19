"use client";

import dynamic from "next/dynamic";
import type { ArchitectureDefinition } from "@/types/architecture";

const ExplorerWorkspace = dynamic(
  () =>
    import("./explorer-workspace").then((m) => m.ExplorerWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[70vh] items-center justify-center bg-background font-mono text-sm text-primary">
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
