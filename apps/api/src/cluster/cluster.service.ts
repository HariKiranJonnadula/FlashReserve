import { Injectable, Logger } from '@nestjs/common';

export interface PodInstance {
  id: string;
  name: string;
  type: 'api' | 'worker';
  status: 'Running' | 'ContainerCreating' | 'Terminating';
  ready: string;
  restarts: number;
  ageSeconds: number;
  node: string;
  cpuPercent: number;
  memoryMb: number;
  rps: number;
  createdAt: number;
}

export interface K8sEvent {
  id: string;
  timestamp: string;
  type: 'Normal' | 'Warning';
  reason: string;
  object: string;
  message: string;
}

export interface ClusterScalingState {
  targetCpuPercent: number;
  avgCpuPercent: number;
  currentReplicas: number;
  desiredReplicas: number;
  minReplicas: number;
  maxReplicas: number;
  activeUsers: number;
  totalRps: number;
  hpaStatus: 'STABLE' | 'SCALING_UP' | 'SCALING_DOWN' | 'COOLDOWN';
  scaleDownCooldownRemaining: number;
  pods: PodInstance[];
  events: K8sEvent[];
}

@Injectable()
export class ClusterService {
  private static instance: ClusterService | null = null;
  private readonly logger = new Logger(ClusterService.name);

  private readonly minReplicas = 2;
  private readonly maxReplicas = 10;
  private readonly targetCpu = 70;
  private readonly targetRpsPerPod = 120;

  private activeUsers = 25; // baseline users
  private currentReplicas = 2;
  private desiredReplicas = 2;
  private scaleDownCooldownRemaining = 0;
  private hpaStatus: 'STABLE' | 'SCALING_UP' | 'SCALING_DOWN' | 'COOLDOWN' = 'STABLE';

  private pods: PodInstance[] = [];
  private events: K8sEvent[] = [];
  private liveRequestsWindow: number[] = [];

  constructor() {
    ClusterService.instance = this;
    this.initBaselineCluster();
    setInterval(() => this.reconciliationLoop(), 2000);
  }

  public static recordIncomingHit() {
    if (ClusterService.instance) {
      ClusterService.instance.onIncomingHit();
    }
  }

  private onIncomingHit() {
    this.liveRequestsWindow.push(Date.now());
  }

  private generateUniquePodName(type: 'api' | 'worker'): { id: string; name: string } {
    const existing = new Set(this.pods.map((p) => p.name));
    let hash = Math.random().toString(36).substring(2, 7);
    const prefix = type === 'api' ? 'flashreserve-api-7b8f9c4' : 'flashreserve-worker-58df7a';
    while (existing.has(`${prefix}-${hash}`) || hash.length < 5) {
      hash = Math.random().toString(36).substring(2, 7);
    }
    return {
      id: `pod-${type}-${hash}`,
      name: `${prefix}-${hash}`,
    };
  }

  private initBaselineCluster() {
    const nodes = ['k8s-node-worker-01', 'k8s-node-worker-02'];
    for (let i = 0; i < this.minReplicas; i++) {
      const { id, name } = this.generateUniquePodName('api');
      this.pods.push({
        id,
        name,
        type: 'api',
        status: 'Running',
        ready: '1/1',
        restarts: 0,
        ageSeconds: 3600 + i * 400,
        node: nodes[i % nodes.length],
        cpuPercent: 22 + Math.floor(Math.random() * 8),
        memoryMb: 160 + Math.floor(Math.random() * 20),
        rps: 12 + Math.floor(Math.random() * 5),
        createdAt: Date.now() - (3600 + i * 400) * 1000,
      });
    }

    // Add baseline background worker pod
    const workerIdentity = this.generateUniquePodName('worker');
    this.pods.push({
      id: workerIdentity.id,
      name: workerIdentity.name,
      type: 'worker',
      status: 'Running',
      ready: '1/1',
      restarts: 0,
      ageSeconds: 4200,
      node: 'k8s-node-worker-01',
      cpuPercent: 14,
      memoryMb: 128,
      rps: 5,
      createdAt: Date.now() - 4200000,
    });

    this.addK8sEvent(
      'Normal',
      'SuccessfulRescale',
      'HorizontalPodAutoscaler/flashreserve-api-hpa',
      'HPA initialized. Target: 70% CPU, min: 2, max: 10 replicas.'
    );
  }

  private addK8sEvent(type: 'Normal' | 'Warning', reason: string, object: string, message: string) {
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];
    this.events.unshift({
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: timeStr,
      type,
      reason,
      object,
      message,
    });
    if (this.events.length > 30) {
      this.events = this.events.slice(0, 30);
    }
  }

  getScalingState(): ClusterScalingState {
    const apiPods = this.pods.filter((p) => p.type === 'api' && p.status !== 'Terminating');
    const runningApiPods = apiPods.filter((p) => p.status === 'Running');
    const currentCount = Math.max(this.minReplicas, runningApiPods.length);

    // Compute aggregate metrics
    const totalRps = Math.round(this.activeUsers * 1.8 + Math.random() * 6);
    const avgCpu = runningApiPods.length > 0
      ? Math.round(runningApiPods.reduce((sum, p) => sum + p.cpuPercent, 0) / runningApiPods.length)
      : 25;

    return {
      targetCpuPercent: this.targetCpu,
      avgCpuPercent: avgCpu,
      currentReplicas: currentCount,
      desiredReplicas: this.desiredReplicas,
      minReplicas: this.minReplicas,
      maxReplicas: this.maxReplicas,
      activeUsers: this.activeUsers,
      totalRps,
      hpaStatus: this.hpaStatus,
      scaleDownCooldownRemaining: this.scaleDownCooldownRemaining,
      pods: this.pods,
      events: this.events,
    };
  }

  simulateLoad(concurrentUsers: number): ClusterScalingState {
    this.activeUsers = Math.max(5, concurrentUsers);

    // Calculate simulated CPU demand based on concurrent users
    const totalLoadUnits = this.activeUsers * 1.8;
    const runningApiPods = this.pods.filter((p) => p.type === 'api' && p.status === 'Running');
    const divisor = Math.max(1, runningApiPods.length);
    
    // Raw utilization demand ratio (can exceed 100% when underprovisioned, as in real K8s metrics-server)
    const rawCpuDemand = Math.max(12, (totalLoadUnits / divisor) * 0.85);
    const displayCpuPerPod = Math.min(99, Math.round(rawCpuDemand));

    // Update pod metrics immediately for running pods
    this.pods.forEach((p) => {
      if (p.type === 'api' && p.status === 'Running') {
        p.cpuPercent = Math.min(99, Math.max(10, displayCpuPerPod + Math.floor(Math.random() * 6 - 3)));
        p.rps = Math.round((totalLoadUnits / divisor) + Math.random() * 4);
      }
    });

    // Run Kubernetes HPA formula:
    // desiredReplicas = ceil[ currentReplicas * ( currentAverageUtilization / targetUtilization ) ]
    const calculatedDesired = Math.ceil(
      runningApiPods.length * (rawCpuDemand / this.targetCpu)
    );
    const clampedDesired = Math.min(this.maxReplicas, Math.max(this.minReplicas, calculatedDesired));

    if (clampedDesired > runningApiPods.length) {
      // Need Scale UP: Immediate reaction (no cooldown)
      this.desiredReplicas = clampedDesired;
      this.scaleDownCooldownRemaining = 0;
      this.hpaStatus = 'SCALING_UP';
      this.triggerScaleUp(clampedDesired);
    } else if (clampedDesired < runningApiPods.length) {
      // Scale DOWN: Enforce stabilization window (30 seconds)
      this.desiredReplicas = clampedDesired;
      if (this.scaleDownCooldownRemaining === 0) {
        this.scaleDownCooldownRemaining = 20; // 20s cooldown timer
        this.hpaStatus = 'COOLDOWN';
        this.addK8sEvent(
          'Normal',
          'StabilizationWindow',
          'HorizontalPodAutoscaler/flashreserve-api-hpa',
          `Metric (${displayCpuPerPod}% CPU) below target 70%. Entering 20s stabilization window before scale-down.`
        );
      }
    } else {
      this.desiredReplicas = clampedDesired;
      this.hpaStatus = 'STABLE';
      this.scaleDownCooldownRemaining = 0;
    }

    return this.getScalingState();
  }

  private triggerScaleUp(newSize: number) {
    const apiPods = this.pods.filter((p) => p.type === 'api' && p.status !== 'Terminating');
    const podsToAdd = newSize - apiPods.length;
    if (podsToAdd <= 0) return;

    const nodes = ['k8s-node-worker-01', 'k8s-node-worker-02', 'k8s-node-worker-03', 'k8s-node-worker-04'];

    this.addK8sEvent(
      'Normal',
      'SuccessfulRescale',
      'HorizontalPodAutoscaler/flashreserve-api-hpa',
      `New size: ${newSize}; reason: cpu resource utilization exceeded target 70%`
    );

    for (let i = 0; i < podsToAdd; i++) {
      const { id, name: podName } = this.generateUniquePodName('api');
      const node = nodes[Math.floor(Math.random() * nodes.length)];

      const newPod: PodInstance = {
        id,
        name: podName,
        type: 'api',
        status: 'ContainerCreating',
        ready: '0/1',
        restarts: 0,
        ageSeconds: 0,
        node,
        cpuPercent: 12,
        memoryMb: 110,
        rps: 0,
        createdAt: Date.now(),
      };

      this.pods.push(newPod);

      this.addK8sEvent(
        'Normal',
        'Scheduled',
        `Pod/${podName}`,
        `Successfully assigned default/${podName} to ${node}`
      );
      this.addK8sEvent(
        'Normal',
        'Created',
        `Pod/${podName}`,
        `Created container flashreserve-api`
      );
    }
  }

  private triggerScaleDown(targetSize: number) {
    const apiPods = this.pods.filter((p) => p.type === 'api' && p.status === 'Running');
    const podsToRemove = apiPods.length - targetSize;
    if (podsToRemove <= 0) return;

    this.hpaStatus = 'SCALING_DOWN';
    this.addK8sEvent(
      'Normal',
      'SuccessfulRescale',
      'HorizontalPodAutoscaler/flashreserve-api-hpa',
      `New size: ${targetSize}; reason: load normalized below target threshold`
    );

    // Pick newest pods to terminate
    const candidates = apiPods.slice(-podsToRemove);
    candidates.forEach((pod) => {
      pod.status = 'Terminating';
      pod.ready = '0/1';
      (pod as any).terminatingAt = Date.now();
      this.addK8sEvent(
        'Normal',
        'Killing',
        `Pod/${pod.name}`,
        `Stopping container flashreserve-api (HPA graceful scale-down)`
      );
    });
  }

  private reconciliationLoop() {
    // 1. Age existing pods
    this.pods.forEach((p) => {
      p.ageSeconds += 2;
    });

    // 2. Transition ContainerCreating -> Running (simulates ~3-4s startup & image ready)
    this.pods.forEach((p) => {
      if (p.status === 'ContainerCreating' && p.ageSeconds >= 3) {
        p.status = 'Running';
        p.ready = '1/1';
        p.cpuPercent = Math.min(85, Math.max(25, Math.floor(Math.random() * 20 + 40)));
        this.addK8sEvent(
          'Normal',
          'Started',
          `Pod/${p.name}`,
          `Started container flashreserve-api (Readiness probe passed 1/1)`
        );
      }
    });

    // 3. Delete Terminating pods after grace period (simulates ~4s draining)
    const now = Date.now();
    this.pods = this.pods.filter((p) => {
      if (p.status !== 'Terminating') return true;
      const termAt = (p as any).terminatingAt || (p.createdAt + p.ageSeconds * 1000);
      return now - termAt < 4000;
    });

    // 4. Handle Cooldown window timer
    if (this.scaleDownCooldownRemaining > 0) {
      this.scaleDownCooldownRemaining -= 2;
      if (this.scaleDownCooldownRemaining <= 0) {
        this.scaleDownCooldownRemaining = 0;
        // Cooldown finished -> execute scale down
        this.triggerScaleDown(this.desiredReplicas);
      }
    } else {
      const runningCount = this.pods.filter((p) => p.type === 'api' && p.status === 'Running').length;
      if (runningCount === this.desiredReplicas) {
        this.hpaStatus = 'STABLE';
      }
    }

    // 5. Redistribute per-pod CPU dynamically across all active running pods
    const runningApi = this.pods.filter((p) => p.type === 'api' && p.status === 'Running');
    if (runningApi.length > 0) {
      const now = Date.now();
      this.liveRequestsWindow = this.liveRequestsWindow.filter((t) => now - t < 3000);
      const measuredLiveRps = Math.round(this.liveRequestsWindow.length / 3);
      const effectiveUsers = Math.max(this.activeUsers, Math.round(measuredLiveRps * 2));

      const totalDemand = effectiveUsers * 1.8;
      const perPod = totalDemand / runningApi.length;
      runningApi.forEach((p) => {
        p.cpuPercent = Math.min(99, Math.max(12, Math.round(perPod * 0.85 + (Math.random() * 6 - 3))));
        p.rps = Math.round(perPod + Math.random() * 2);
      });
    }
  }
}
