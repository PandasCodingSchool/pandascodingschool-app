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

function runDockerSimulation(input: SimulationStateInput): SimulationResult {
  const oomRisk = input.memoryLimitMb < 256 || input.podHealth === "oom-killed";
  const crashRisk = input.podHealth === "crash-loop";
  const totalInstances = Math.max(1, input.replicas);

  let readyReplicas = totalInstances;
  let failedReplicas = 0;
  if (oomRisk || crashRisk) {
    failedReplicas = Math.max(1, Math.ceil(totalInstances / 2));
    readyReplicas = Math.max(0, totalInstances - failedReplicas);
  }

  const nodeOverrides: SimulationResult["nodeOverrides"] = {};
  const explanations: string[] = [];
  const events: SimulatedEvent[] = [];

  if (oomRisk) {
    nodeOverrides["app-container"] = {
      statusLabel: "SIMULATED: OOMKilled (Exit 137)",
      tone: "error",
    };
    nodeOverrides["cgroups-ns"] = {
      statusLabel: `SIMULATED: ${input.memoryLimitMb}Mi Cap Hit`,
      tone: "error",
    };
    explanations.push(
      input.memoryLimitMb < 256
        ? `Container cgroup limit (--memory=${input.memoryLimitMb}m) is below the 256Mi heap footprint; Linux kernel killed PID 1 with Exit Code 137.`
        : "Simulated OOMKilled state: containerd-shim caught Exit Code 137 after cgroup memory exhaustion."
    );
    events.push({
      type: "Warning",
      reason: "OOMKilled",
      object: "container/api-service",
      message: `Simulated: docker inspect reports State.OOMKilled=true ExitCode=137 (limit ${input.memoryLimitMb}Mi).`,
    });
  } else if (crashRisk) {
    nodeOverrides["app-container"] = {
      statusLabel: "SIMULATED: Restarting (Exit 1)",
      tone: "error",
    };
    nodeOverrides["containerd-shim"] = {
      statusLabel: "SIMULATED: Restart Policy Loop",
      tone: "warn",
    };
    explanations.push(
      "Container PID 1 exited non-zero on boot. With `--restart unless-stopped`, containerd re-invokes runc in exponential backoff and bridge endpoints drop."
    );
    events.push({
      type: "Warning",
      reason: "Restarting",
      object: "container/api-service",
      message: "Simulated: Restarting container (exit code 1) after failed healthcheck.",
    });
  } else {
    nodeOverrides["app-container"] = {
      statusLabel: `SIMULATED: Up (${totalInstances}x Healthy)`,
      tone: "ok",
    };
  }

  if (input.cpuUtilization >= 75) {
    nodeOverrides["cgroups-ns"] = {
      statusLabel: `SIMULATED: CPU ${input.cpuUtilization}% Throttled`,
      tone: "warn",
    };
    explanations.push(
      `CPU utilization (${input.cpuUtilization}%) is nearing the cgroup --cpus quota; consider scaling Compose replicas (--scale api=${Math.min(6, totalInstances + 1)}) behind a reverse proxy.`
    );
    events.push({
      type: "Normal",
      reason: "CPUThrottle",
      object: "cgroup/api-service",
      message: `Simulated: CPU throttling above 75% load across ${totalInstances} container instance(s).`,
    });
  }

  if (explanations.length === 0) {
    explanations.push(
      `All ${readyReplicas}/${totalInstances} Docker container(s) share read-only image layers via OverlayFS lowerdir and stay cleanly under cgroup limits (${input.memoryLimitMb}Mi RAM, ${input.cpuUtilization}% CPU).`
    );
    events.push({
      type: "Normal",
      reason: "Started",
      object: "compose/app-net",
      message: `Simulated: Bridge network DNS (127.0.0.11) and Named Volume pgdata healthy for ${readyReplicas} instance(s).`,
    });
  }

  const summary = `SIMULATED DOCKER HOST: ${readyReplicas}/${totalInstances} Up • ${failedReplicas} Exited • ${input.memoryLimitMb}Mi cgroup Cap`;

  return {
    desiredReplicas: totalInstances,
    readyReplicas,
    pendingReplicas: 0,
    failedReplicas,
    activeWorkerNodes: 1,
    hpaRecommendedReplicas: totalInstances,
    nodeOverrides,
    summary,
    explanations,
    events,
  };
}

export function runSimulation(
  input: SimulationStateInput,
  architectureSlug = "kubernetes-cluster"
): SimulationResult {
  if (architectureSlug === "docker-engine") {
    return runDockerSimulation(input);
  }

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
