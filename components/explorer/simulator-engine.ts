export interface SimulationStateInput {
  replicas: number;
  cpuUtilization: number;
  memoryLimitMb: number;
  workerNodes: number;
  podHealth: "healthy" | "oom-killed" | "crash-loop";
  nodeHealth: "all-ready" | "node-2-down";
}

export interface SimulatedEvent {
  type: "Normal" | "Warning";
  reason: string;
  object: string;
  message: string;
}

export interface SimulationResult {
  desiredReplicas: number;
  readyReplicas: number;
  pendingReplicas: number;
  failedReplicas: number;
  activeWorkerNodes: number;
  hpaRecommendedReplicas: number;
  nodeOverrides: Record<string, { statusLabel: string; tone: "ok" | "warn" | "error" }>;
  summary: string;
  explanations: string[];
  events: SimulatedEvent[];
}

export function runSimulation(input: SimulationStateInput): SimulationResult {
  const activeWorkerNodes =
    input.nodeHealth === "node-2-down"
      ? Math.max(1, input.workerNodes - 1)
      : input.workerNodes;

  // Deterministic rule: each Worker Node supports up to 3 replicas in this model
  const maxCapacity = activeWorkerNodes * 3;
  const scheduled = Math.min(input.replicas, maxCapacity);
  const pendingReplicas = Math.max(0, input.replicas - maxCapacity);

  const oomRisk = input.memoryLimitMb < 256 || input.podHealth === "oom-killed";
  const crashRisk = input.podHealth === "crash-loop";

  let readyReplicas = scheduled;
  let failedReplicas = 0;
  if (oomRisk || crashRisk) {
    failedReplicas = Math.max(1, Math.ceil(scheduled / 2));
    readyReplicas = Math.max(0, scheduled - failedReplicas);
  }

  const hpaRecommendedReplicas =
    input.cpuUtilization >= 75
      ? Math.min(6, Math.max(input.replicas, Math.ceil((input.replicas * input.cpuUtilization) / 60)))
      : input.replicas;

  const nodeOverrides: SimulationResult["nodeOverrides"] = {};
  const explanations: string[] = [];
  const events: SimulatedEvent[] = [];

  if (input.nodeHealth === "node-2-down") {
    nodeOverrides["worker-node-2"] = { statusLabel: "SIMULATED: NotReady", tone: "error" };
    nodeOverrides["kubelet-2"] = { statusLabel: "SIMULATED: Heartbeat Lost", tone: "error" };
    nodeOverrides["pod-2"] = { statusLabel: "SIMULATED: Evicted -> Rescheduling", tone: "warn" };
    explanations.push(
      "Worker Node 2 stopped renewing its kubelet Lease. Node Controller taints the node and ReplicaSet reschedules Pods onto remaining Ready nodes."
    );
    events.push({
      type: "Warning",
      reason: "NodeNotReady",
      object: "node/worker-node-2",
      message: "Simulated: kubelet stopped posting node status; Pods marked for eviction.",
    });
  } else {
    nodeOverrides["worker-node-2"] = { statusLabel: "SIMULATED: Ready", tone: "ok" };
  }

  if (oomRisk) {
    nodeOverrides["pod-1"] = { statusLabel: "SIMULATED: OOMKilled (137)", tone: "error" };
    nodeOverrides["container-1"] = { statusLabel: "SIMULATED: Exit 137", tone: "error" };
    explanations.push(
      input.memoryLimitMb < 256
        ? `Memory limit (${input.memoryLimitMb}Mi) is below the 256Mi working set, causing the Linux cgroup OOM killer to terminate the container (Exit Code 137).`
        : "Simulated OOMKilled state: container exceeded cgroup memory limits and kubelet restarted it."
    );
    events.push({
      type: "Warning",
      reason: "OOMKilling",
      object: "pod/api-service-7d9f",
      message: `Simulated: Memory cgroup out of memory: Killed process (limit ${input.memoryLimitMb}Mi).`,
    });
  } else if (crashRisk) {
    nodeOverrides["pod-1"] = { statusLabel: "SIMULATED: CrashLoopBackOff", tone: "error" };
    explanations.push(
      "Container exits with a non-zero status on startup. Kubelet applies exponential backoff (10s, 20s, 40s...) and removes the Pod from Service EndpointSlices."
    );
    events.push({
      type: "Warning",
      reason: "BackOff",
      object: "pod/api-service-7d9f",
      message: "Simulated: Back-off restarting failed container api.",
    });
  }

  if (pendingReplicas > 0) {
    nodeOverrides["scheduler"] = {
      statusLabel: `SIMULATED: ${pendingReplicas} Pending`,
      tone: "warn",
    };
    explanations.push(
      `${pendingReplicas} replica(s) are stuck in Pending because cluster node capacity (${maxCapacity} slots across ${activeWorkerNodes} Ready node(s)) is full.`
    );
    events.push({
      type: "Warning",
      reason: "FailedScheduling",
      object: "pod/api-service-pending",
      message: `Simulated: 0/${activeWorkerNodes} nodes available: Insufficient cpu/memory capacity.`,
    });
  }

  if (input.cpuUtilization >= 75) {
    nodeOverrides["controller-manager"] = {
      statusLabel: `SIMULATED: HPA Target ${hpaRecommendedReplicas}`,
      tone: "warn",
    };
    explanations.push(
      `CPU utilization (${input.cpuUtilization}%) exceeds a 70% HPA threshold. An HPA controller would recommend scaling to ${hpaRecommendedReplicas} replicas.`
    );
    events.push({
      type: "Normal",
      reason: "SuccessfulRescale",
      object: "hpa/api-service",
      message: `Simulated: New size recommendation: ${hpaRecommendedReplicas} replicas (CPU ${input.cpuUtilization}%).`,
    });
  }

  if (explanations.length === 0) {
    explanations.push(
      `All ${readyReplicas}/${input.replicas} desired Pods are Running & Ready across ${activeWorkerNodes} Worker Node(s) with healthy CPU (${input.cpuUtilization}%) and memory (${input.memoryLimitMb}Mi).`
    );
    events.push({
      type: "Normal",
      reason: "Scheduled",
      object: "deployment/api-service",
      message: `Simulated: Successfully reconciled ${readyReplicas}/${input.replicas} Ready replicas.`,
    });
  }

  const summary = `SIMULATED STATE: ${readyReplicas}/${input.replicas} Ready • ${pendingReplicas} Pending • ${failedReplicas} Unhealthy • ${activeWorkerNodes} Active Nodes`;

  return {
    desiredReplicas: input.replicas,
    readyReplicas,
    pendingReplicas,
    failedReplicas,
    activeWorkerNodes,
    hpaRecommendedReplicas,
    nodeOverrides,
    summary,
    explanations,
    events,
  };
}
