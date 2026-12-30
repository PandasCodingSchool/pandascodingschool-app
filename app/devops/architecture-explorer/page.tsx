import type { Metadata } from "next";
import { ArchitectureCatalog } from "@/components/explorer/architecture-catalog";
import {
  getAllArchitectures,
  PLANNED_ARCHITECTURES,
} from "@/lib/architectures";
import { siteConfig } from "@/lib/config";
import { getBreadcrumbJsonLd, getWebPageJsonLd } from "@/lib/json-ld";

const archTitle = "Panda Architecture Explorer - Interactive Cloud Diagrams";
const archDesc =
  "Explore real-world cloud and DevOps architectures interactively. Inspect Kubernetes and Docker components, visualize traffic flows, and learn scaling.";

export const metadata: Metadata = {
  title: { absolute: archTitle },
  description: archDesc,
  alternates: {
    canonical: `${siteConfig.url}/devops/architecture-explorer`,
  },
  openGraph: {
    siteName: siteConfig.name,
    title: archTitle,
    description: archDesc,
    url: `${siteConfig.url}/devops/architecture-explorer`,
    images: [{ url: `${siteConfig.url}/opengraph-image`, width: 1200, height: 630, alt: archTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: archTitle,
    description: archDesc,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

export default function ArchitectureExplorerPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Architecture Explorer", url: "/devops/architecture-explorer" },
  ]);
  const webPageJsonLd = getWebPageJsonLd(
    archTitle,
    archDesc,
    "/devops/architecture-explorer"
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }}
      />
      <ArchitectureCatalog
        liveArchitectures={getAllArchitectures()}
        plannedArchitectures={PLANNED_ARCHITECTURES}
      />
    </>
  );
}
