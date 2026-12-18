import kubernetesCluster from "@/data/architectures/kubernetes-cluster.json";
import type { ArchitectureDefinition } from "@/types/architecture";

export interface PlannedArchitecture {
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  description: string;
  status: "live" | "coming-soon";
}

const ARCHITECTURES: ArchitectureDefinition[] = [
  kubernetesCluster as ArchitectureDefinition,
];

export const PLANNED_ARCHITECTURES: PlannedArchitecture[] = [
  {
    slug: "docker-multi-stage-builds",
    title: "Docker Multi-Stage Builds",
    category: "Containers",
    difficulty: "Beginner",
    description: "Layer caching, distroless runtime images, and minimal attack surface.",
    status: "coming-soon",
  },
  {
    slug: "argocd-gitops",
    title: "Argo CD GitOps Pipeline",
    category: "GitOps & CI/CD",
    difficulty: "Intermediate",
    description: "Pull-based continuous delivery, drift detection, and automated sync.",
    status: "coming-soon",
  },
  {
    slug: "kubernetes-autoscaling",
    title: "Kubernetes HPA & Karpenter Autoscaling",
    category: "Kubernetes",
    difficulty: "Advanced",
    description: "HorizontalPodAutoscaler metrics, Cluster Autoscaler, and bin-packing.",
    status: "coming-soon",
  },
  {
    slug: "prometheus-grafana-observability",
    title: "Prometheus & Grafana Observability",
    category: "Observability",
    difficulty: "Intermediate",
    description: "Metrics scraping, PromQL alerting rules, and RED dashboards.",
    status: "coming-soon",
  },
  {
    slug: "aws-three-tier",
    title: "AWS Three-Tier VPC Architecture",
    category: "Cloud",
    difficulty: "Intermediate",
    description: "Public ALB subnets, private app tier, and Multi-AZ RDS isolation.",
    status: "coming-soon",
  },
];

export function getAllArchitectures(): ArchitectureDefinition[] {
  return ARCHITECTURES;
}

export function getArchitectureBySlug(
  slug: string
): ArchitectureDefinition | null {
  return ARCHITECTURES.find((a) => a.slug === slug) ?? null;
}
