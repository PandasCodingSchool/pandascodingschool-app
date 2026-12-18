import type { Metadata } from "next";
import { ArchitectureCatalog } from "@/components/explorer/architecture-catalog";
import {
  getAllArchitectures,
  PLANNED_ARCHITECTURES,
} from "@/lib/architectures";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Panda Architecture Explorer — Interactive Cloud & DevOps Diagrams",
  description:
    "Explore real-world cloud and DevOps architectures. Inspect components, visualize Kubernetes traffic flows, and simulate scaling.",
  alternates: {
    canonical: `${siteConfig.url}/devops/architecture-explorer`,
  },
};

export default function ArchitectureExplorerPage() {
  return (
    <ArchitectureCatalog
      liveArchitectures={getAllArchitectures()}
      plannedArchitectures={PLANNED_ARCHITECTURES}
    />
  );
}
