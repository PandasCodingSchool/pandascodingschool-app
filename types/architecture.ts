export type ArchitectureCategory =
  | "Kubernetes"
  | "Containers"
  | "Cloud"
  | "GitOps & CI/CD"
  | "Observability";

export type ArchitectureDifficulty = "Beginner" | "Intermediate" | "Advanced";

export type ComponentGroup =
  | "external"
  | "networking"
  | "control-plane"
  | "worker-node"
  | "workload"
  | "storage";

export interface ComponentInterviewQA {
  question: string;
  answer: string;
}

export interface ComponentTroubleshooting {
  symptom: string;
  cause: string;
  fix: string;
}

export interface ArchitectureNodeData {
  id: string;
  label: string;
  subtitle: string;
  componentType: string;
  group: ComponentGroup;
  position: { x: number; y: number };
  overview: string;
  responsibilities: string[];
  howItWorks: string;
  configExample: string;
  commands: string[];
  relatedComponents: string[];
  troubleshooting: ComponentTroubleshooting[];
  interviewQuestions: ComponentInterviewQA[];
}

export interface ArchitectureEdgeData {
  id: string;
  source: string;
  target: string;
  label?: string;
  animated?: boolean;
}

export interface FlowStep {
  stepNumber: number;
  title: string;
  activeNodeIds: string[];
  activeEdgeIds: string[];
  summary: string;
  internalDetail: string;
}

export interface ArchitectureFlow {
  id: string;
  name: string;
  description: string;
  steps: FlowStep[];
}

export interface SimulationConfig {
  defaultReplicas: number;
  defaultCpuUtilization: number;
  defaultMemoryLimitMb: number;
  defaultWorkerNodes: number;
  defaultPodHealth: "healthy" | "oom-killed" | "crash-loop";
  defaultNodeHealth: "all-ready" | "node-2-down";
}

export interface LearningSectionItem {
  id: string;
  title: string;
  description: string;
}

export interface ArchitectureSectionDefinition {
  id: string;
  label: string;
  nodeIds: string[];
}

export interface ArchitectureZoneDefinition {
  id: string;
  sectionId: string;
  title: string;
  subtitle: string;
  position: { x: number; y: number };
  width: number;
  height: number;
  accentHex: string;
  isOuterCluster?: boolean;
}

export interface ArchitectureDefinition {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: ArchitectureCategory;
  difficulty: ArchitectureDifficulty;
  estimatedMinutes: number;
  featured: boolean;
  recentlyAdded: boolean;
  learningPath: string;
  tags: string[];
  prerequisites: string[];
  objectives: string[];
  beginnerOverview: string;
  advancedOverview: string;
  howItWorksOverview: string[];
  yamlManifest: string;
  cliCommands: { command: string; description: string }[];
  commonMistakes: string[];
  troubleshootingScenarios: ComponentTroubleshooting[];
  interviewQuestions: ComponentInterviewQA[];
  learningSections: LearningSectionItem[];
  sections?: ArchitectureSectionDefinition[];
  zones?: ArchitectureZoneDefinition[];
  nodes: ArchitectureNodeData[];
  edges: ArchitectureEdgeData[];
  flows: ArchitectureFlow[];
  simulation: SimulationConfig;
}
