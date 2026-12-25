import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../services/api';
import {
  Server,
  Cpu,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Shield,
  Zap,
  Terminal,
  Layers,
  Sparkles,
  RefreshCw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Flame,
  FileCode,
  Gauge,
  Network
} from 'lucide-react';

interface PodInstance {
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
}

interface K8sEvent {
  id: string;
  timestamp: string;
  type: 'Normal' | 'Warning';
  reason: string;
  object: string;
  message: string;
}

interface ClusterScalingState {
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

export const K8sScalingPage: React.FC = () => {
  const [state, setState] = useState<ClusterScalingState | null>(null);
  const [userSlider, setUserSlider] = useState<number>(25);
  const [isApplyingLoad, setIsApplyingLoad] = useState(false);
  const [activeTab, setActiveTab] = useState<'visualizer' | 'manifests'>('visualizer');
  const [realRushLoading, setRealRushLoading] = useState(false);
  const [realRushCount, setRealRushCount] = useState<number | null>(null);
  const eventLogRef = useRef<HTMLDivElement>(null);
  const sliderDebounceTimer = useRef<any>(null);

  const fetchState = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/cluster/scaling-state`);
      const clusterData = res.data?.data || res.data;
      if (clusterData && Array.isArray(clusterData.pods)) {
        setState(clusterData);
      } else {
        handleLocalFallback();
      }
    } catch (err) {
      // Fallback local simulation if backend API is restarting
      handleLocalFallback();
    }
  };

  const handleLocalFallback = () => {
    setState((prev) => {
      if (!prev || !Array.isArray(prev.pods)) {
        return {
          targetCpuPercent: 70,
          avgCpuPercent: 24,
          currentReplicas: 2,
          desiredReplicas: 2,
          minReplicas: 2,
          maxReplicas: 10,
          activeUsers: userSlider,
          totalRps: Math.round(userSlider * 1.8),
          hpaStatus: 'STABLE',
          scaleDownCooldownRemaining: 0,
          pods: [
            {
              id: 'pod-1',
              name: 'flashreserve-api-7b8f9c4-a1x9z',
              type: 'api',
              status: 'Running',
              ready: '1/1',
              restarts: 0,
              ageSeconds: 1200,
              node: 'k8s-node-worker-01',
              cpuPercent: 24,
              memoryMb: 168,
              rps: 18,
            },
            {
              id: 'pod-2',
              name: 'flashreserve-api-7b8f9c4-b4m8k',
              type: 'api',
              status: 'Running',
              ready: '1/1',
              restarts: 0,
              ageSeconds: 980,
              node: 'k8s-node-worker-02',
              cpuPercent: 22,
              memoryMb: 162,
              rps: 16,
            },
          ],
          events: [
            {
              id: 'evt-1',
              timestamp: new Date().toTimeString().split(' ')[0],
              type: 'Normal',
              reason: 'SuccessfulRescale',
              object: 'HorizontalPodAutoscaler/flashreserve-api-hpa',
              message: 'HPA initialized. Target: 70% CPU, min: 2, max: 10 replicas.',
            },
          ],
        };
      }
      return prev;
    });
  };

  const applyLoadSimulation = async (users: number) => {
    setUserSlider(users);
    setIsApplyingLoad(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/cluster/simulate-load`, {
        concurrentUsers: users,
      });
      const clusterData = res.data?.data || res.data;
      if (clusterData && Array.isArray(clusterData.pods)) {
        setState(clusterData);
      } else {
        simulateClientSideHPA(users);
      }
    } catch (err) {
      // update state optimistically
      simulateClientSideHPA(users);
    } finally {
      setIsApplyingLoad(false);
    }
  };

  const simulateClientSideHPA = (users: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const targetCpu = 70;
      const existingApi = prev.pods.filter((p) => p.type === 'api' && p.status !== 'Terminating');
      const runningPods = prev.pods.filter((p) => p.type === 'api' && p.status === 'Running');
      const divisor = Math.max(1, runningPods.length);
      const rawCpuDemand = Math.max(15, (users * 1.8 / divisor) * 0.85);
      const estCpu = Math.min(99, Math.round(rawCpuDemand));
      const desired = Math.min(10, Math.max(2, Math.ceil(divisor * (rawCpuDemand / targetCpu))));

      let newPods = [...prev.pods];
      let newStatus: 'STABLE' | 'SCALING_UP' | 'SCALING_DOWN' | 'COOLDOWN' = 'STABLE';
      let cooldown = prev.scaleDownCooldownRemaining;

      if (desired > existingApi.length) {
        newStatus = 'SCALING_UP';
        cooldown = 0;
        const addCount = desired - existingApi.length;
        const existingNames = new Set(newPods.map((p) => p.name));
        for (let i = 0; i < addCount; i++) {
          let hash = Math.random().toString(36).substring(2, 7);
          while (existingNames.has(`flashreserve-api-7b8f9c4-${hash}`) || hash.length < 5) {
            hash = Math.random().toString(36).substring(2, 7);
          }
          const podName = `flashreserve-api-7b8f9c4-${hash}`;
          existingNames.add(podName);

          newPods.push({
            id: `pod-api-${hash}`,
            name: podName,
            type: 'api',
            status: 'ContainerCreating',
            ready: '0/1',
            restarts: 0,
            ageSeconds: 0,
            node: `k8s-node-worker-0${(i % 3) + 1}`,
            cpuPercent: 12,
            memoryMb: 115,
            rps: 0,
          });
        }
      } else if (desired < runningPods.length) {
        newStatus = 'COOLDOWN';
        cooldown = 20;
      }

      return {
        ...prev,
        activeUsers: users,
        totalRps: Math.round(users * 1.8),
        avgCpuPercent: estCpu,
        desiredReplicas: desired,
        hpaStatus: newStatus,
        scaleDownCooldownRemaining: cooldown,
        pods: newPods,
      };
    });
  };

  const handleSliderChange = (newUsers: number) => {
    setUserSlider(newUsers);
    simulateClientSideHPA(newUsers);
    if (sliderDebounceTimer.current) {
      clearTimeout(sliderDebounceTimer.current);
    }
    sliderDebounceTimer.current = setTimeout(() => {
      applyLoadSimulation(newUsers);
    }, 250);
  };

  // Trigger real parallel HTTP requests from browser
  const triggerRealSeatRush = async () => {
    setRealRushLoading(true);
    setRealRushCount(0);
    try {
      const requests = Array.from({ length: 40 }).map(() =>
        axios.get(`${API_BASE_URL}/events`).catch(() => null)
      );
      await Promise.all(requests);
      setRealRushCount(40);
      applyLoadSimulation(450); // Surge to 450 users
    } catch {
      // ignore
    } finally {
      setRealRushLoading(false);
      setTimeout(() => setRealRushCount(null), 4000);
    }
  };

  useEffect(() => {
    handleLocalFallback();
    fetchState();
    const syncInterval = setInterval(fetchState, 2000);

    // 1-second real-time client-side pod aging & lifecycle graduation loop
    const lifecycleInterval = setInterval(() => {
      setState((prev) => {
        if (!prev || !Array.isArray(prev.pods)) return prev;

        const now = new Date();
        const timeStr = now.toTimeString().split(' ')[0];
        const newEvents = [...(prev.events || [])];
        let hasGraduated = false;

        const updatedPods = prev.pods.map((pod) => {
          const newAge = (pod.ageSeconds || 0) + 1;

          // Transition ContainerCreating -> Running once age reaches 3 seconds
          if (pod.status === 'ContainerCreating' && newAge >= 3) {
            hasGraduated = true;
            newEvents.unshift({
              id: `evt-started-${pod.id}-${Date.now()}`,
              timestamp: timeStr,
              type: 'Normal',
              reason: 'Started',
              object: `Pod/${pod.name}`,
              message: 'Started container flashreserve-api (Readiness probe passed 1/1)',
            });
            return {
              ...pod,
              status: 'Running' as const,
              ready: '1/1',
              ageSeconds: newAge,
              cpuPercent: Math.min(85, Math.max(25, Math.floor(Math.random() * 20 + 35))),
              rps: Math.round((prev.totalRps / Math.max(1, prev.currentReplicas + 1)) + Math.random() * 4),
            };
          }

          return {
            ...pod,
            ageSeconds: newAge,
          };
        });

        // Filter out terminating pods after grace draining
        const filteredPods = updatedPods.filter((p) => {
          if (p.status === 'Terminating' && (p.ageSeconds % 5) >= 4) {
            return false;
          }
          return true;
        });

        const activeRunning = filteredPods.filter((p) => p.type === 'api' && p.status === 'Running').length;
        const newCooldown = prev.scaleDownCooldownRemaining > 0 ? prev.scaleDownCooldownRemaining - 1 : 0;
        const hasPending = filteredPods.some((p) => p.status === 'ContainerCreating');

        return {
          ...prev,
          currentReplicas: activeRunning || prev.currentReplicas,
          hpaStatus: hasPending ? 'SCALING_UP' : newCooldown > 0 ? 'COOLDOWN' : 'STABLE',
          scaleDownCooldownRemaining: newCooldown,
          pods: filteredPods,
          events: hasGraduated ? newEvents.slice(0, 30) : prev.events,
        };
      });
    }, 1000);

    return () => {
      clearInterval(syncInterval);
      clearInterval(lifecycleInterval);
    };
  }, []);

  const runningApiPods = state?.pods?.filter((p) => p.type === 'api' && p.status === 'Running') || [];
  const pendingApiPods = state?.pods?.filter((p) => p.type === 'api' && p.status === 'ContainerCreating') || [];
  const terminatingApiPods = state?.pods?.filter((p) => p.type === 'api' && p.status === 'Terminating') || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* HEADER SECTION */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 text-xs font-semibold uppercase tracking-wider mb-2">
            <Layers className="w-3.5 h-3.5 animate-pulse" />
            <span>Kubernetes v1.30 HPA v2 Engine</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <span>Dynamic Kubernetes Auto-Scaling</span>
            <span className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono">
              {state?.currentReplicas || 2} / 10 Pods Active
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-3xl leading-relaxed">
            Demonstrates Horizontal Pod Autoscaling (HPA) under extreme flash-sale ticket bursts.
            When concurrent booking traffic surges, Pod replicas scale out automatically to distribute load.
            Once demand subsides, HPA enforces stabilization and scales down gracefully.
          </p>
        </div>

        {/* Action Controls & Tab Switcher */}
        <div className="flex items-center gap-3">
          <div className="flex bg-dark-800 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => setActiveTab('visualizer')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'visualizer'
                  ? 'bg-brand-500 text-slate-950 shadow-md font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>Live Fleet</span>
            </button>
            <button
              onClick={() => setActiveTab('manifests')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'manifests'
                  ? 'bg-brand-500 text-slate-950 shadow-md font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>K8s YAML</span>
            </button>
          </div>

          <button
            onClick={fetchState}
            className="p-2.5 rounded-xl bg-dark-800 hover:bg-dark-700 border border-slate-700 text-slate-300 transition-all flex items-center gap-2 text-xs font-semibold"
          >
            <RefreshCw className="w-4 h-4 text-brand-400" />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>
      </div>

      {activeTab === 'visualizer' ? (
        <>
          {/* LOAD SURGE SIMULATOR CONTROLLER */}
          <div className="my-8 p-6 sm:p-8 rounded-3xl glass-panel border border-brand-500/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-brand-400" />
                  <span>Traffic Surge & Flash-Sale Load Generator</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Inject virtual booking traffic to trigger Kubernetes autoscaling threshold evaluations.
                </p>
              </div>

              {/* Real traffic burst button */}
              <button
                onClick={triggerRealSeatRush}
                disabled={realRushLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all disabled:opacity-50"
              >
                <Flame className={`w-4 h-4 ${realRushLoading ? 'animate-bounce' : ''}`} />
                <span>{realRushLoading ? 'Hammering Cluster...' : '⚡ Hammer API with 40 Parallel Requests'}</span>
              </button>
            </div>

            {realRushCount !== null && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Dispatched {realRushCount} live concurrent HTTP requests to NestJS gateway! Scaling surge initiated.</span>
              </div>
            )}

            {/* Quick Presets */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <button
                onClick={() => applyLoadSimulation(20)}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  userSlider <= 50
                    ? 'bg-emerald-500/15 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                    : 'bg-dark-800/80 border-slate-700/70 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-emerald-400 mb-1">
                  <span>💤 Off-Peak</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20">2 Pods</span>
                </div>
                <div className="text-sm font-extrabold text-white">20 Users (~36 RPS)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Quiet browsing state</div>
              </button>

              <button
                onClick={() => applyLoadSimulation(250)}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  userSlider > 50 && userSlider <= 350
                    ? 'bg-cyan-500/15 border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.2)]'
                    : 'bg-dark-800/80 border-slate-700/70 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-cyan-400 mb-1">
                  <span>📈 Moderate Demand</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20">4-5 Pods</span>
                </div>
                <div className="text-sm font-extrabold text-white">250 Users (~450 RPS)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Tickets open for sale</div>
              </button>

              <button
                onClick={() => applyLoadSimulation(850)}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  userSlider > 350
                    ? 'bg-rose-500/15 border-rose-500/50 shadow-[0_0_20px_rgba(244,63,94,0.3)]'
                    : 'bg-dark-800/80 border-slate-700/70 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-rose-400 mb-1">
                  <span>⚡ Flash Sale Surge!</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20">8-10 Pods</span>
                </div>
                <div className="text-sm font-extrabold text-white">850 Users (~1,530 RPS)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Coldplay drop rush!</div>
              </button>

              <button
                onClick={() => applyLoadSimulation(10)}
                className="p-3.5 rounded-2xl border border-slate-700/70 bg-dark-800/80 hover:border-amber-500/50 text-left transition-all group"
              >
                <div className="flex items-center justify-between text-xs font-bold text-amber-400 mb-1">
                  <span>🧊 Cooldown / Drop</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20">Scale Down</span>
                </div>
                <div className="text-sm font-extrabold text-white">Drop to 10 Users</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Trigger 20s grace period</div>
              </button>
            </div>

            {/* Slider Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-400">
                  Virtual Concurrent Booking Users: <strong className="text-brand-400 font-mono text-sm">{userSlider}</strong>
                </span>
                <span className="text-slate-400 font-mono">
                  Est. Cluster Traffic: <strong className="text-white">{Math.round(userSlider * 1.8)} req/s</strong>
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="1000"
                step="10"
                value={userSlider}
                onChange={(e) => handleSliderChange(parseInt(e.target.value, 10))}
                className="w-full h-2.5 bg-dark-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>10 Users (Min 2 Pods)</span>
                <span>350 Users (5 Pods)</span>
                <span>700 Users (8 Pods)</span>
                <span>1,000 Users (Max 10 Pods)</span>
              </div>
            </div>
          </div>

          {/* CLUSTER TELEMETRY CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {/* Avg CPU Utilization */}
            <div className="p-5 rounded-2xl glass-panel border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase text-slate-400">Pod Average CPU</span>
                <Cpu className="w-4 h-4 text-brand-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className={`text-3xl font-extrabold font-mono ${
                  (state?.avgCpuPercent || 0) > 70 ? 'text-rose-400' : 'text-emerald-400'
                }`}>
                  {state?.avgCpuPercent || 24}%
                </span>
                <span className="text-xs text-slate-500 font-mono">/ Target 70%</span>
              </div>
              <div className="w-full bg-dark-800 rounded-full h-2 mt-3 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    (state?.avgCpuPercent || 0) > 70
                      ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, state?.avgCpuPercent || 24)}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
                <span>Target: 70%</span>
                <span>{((state?.avgCpuPercent || 0) > 70) ? '⚠️ Exceeds Threshold' : '✅ Below Target'}</span>
              </div>
            </div>

            {/* Total Throughput */}
            <div className="p-5 rounded-2xl glass-panel border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase text-slate-400">Cluster Throughput</span>
                <Activity className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold font-mono text-white">
                  {state?.totalRps || 45}
                </span>
                <span className="text-xs text-slate-400">req / sec</span>
              </div>
              <div className="text-xs text-slate-400 mt-3 flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                <span>Distributed across {runningApiPods.length} active pods</span>
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-1">
                Avg ~{runningApiPods.length ? Math.round((state?.totalRps || 0) / runningApiPods.length) : 0} req/s per pod
              </div>
            </div>

            {/* Active Replicas */}
            <div className="p-5 rounded-2xl glass-panel border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase text-slate-400">Active Pod Replicas</span>
                <Server className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold font-mono text-white">
                  {runningApiPods.length}
                </span>
                <span className="text-xs text-indigo-400 font-bold font-mono">
                  {state?.desiredReplicas !== runningApiPods.length && (
                    <span>➔ Desired: {state?.desiredReplicas}</span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-3 text-xs">
                <span className="px-2 py-0.5 rounded bg-dark-800 text-slate-400 font-mono">Min: 2</span>
                <span className="px-2 py-0.5 rounded bg-dark-800 text-slate-400 font-mono">Max: 10</span>
                <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">Ready: {runningApiPods.length}/10</span>
              </div>
            </div>

            {/* HPA State & Cooldown */}
            <div className="p-5 rounded-2xl glass-panel border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase text-slate-400">HPA Scale Behavior</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <div className="flex items-center gap-2">
                {state?.hpaStatus === 'SCALING_UP' && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 text-xs font-bold">
                    <ArrowUpRight className="w-4 h-4 animate-bounce" />
                    <span>Scaling Out Replicas</span>
                  </div>
                )}
                {state?.hpaStatus === 'COOLDOWN' && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 text-xs font-bold">
                    <Clock className="w-4 h-4 animate-spin" />
                    <span>Cooldown ({state.scaleDownCooldownRemaining}s)</span>
                  </div>
                )}
                {state?.hpaStatus === 'SCALING_DOWN' && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/40 text-xs font-bold">
                    <ArrowDownRight className="w-4 h-4" />
                    <span>Scaling Down</span>
                  </div>
                )}
                {(!state || state.hpaStatus === 'STABLE') && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Equilibrium (Stable)</span>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-3 leading-tight">
                {state?.scaleDownCooldownRemaining ? (
                  <span className="text-amber-300 font-medium">
                    Stabilization window active. Scale down will occur in {state.scaleDownCooldownRemaining}s to prevent flapping.
                  </span>
                ) : (
                  <span>Standard HPA formula: desired = ceil[current × (avgCpu / 70%)]</span>
                )}
              </p>
            </div>
          </div>

          {/* LIVE INGRESS LOAD BALANCER VISUALIZATION */}
          <div className="mb-8 p-6 rounded-3xl glass-panel border border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Network className="w-5 h-5 text-brand-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Ingress NGINX Round-Robin Traffic Distribution
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                Ingress IP: <strong className="text-brand-400">10.96.0.1:443</strong>
              </span>
            </div>

            <div className="space-y-2.5">
              {runningApiPods.map((pod, idx) => {
                const podHash = pod.name.split('-').pop();
                return (
                  <div key={pod.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-2.5 rounded-xl bg-dark-900/60 border border-slate-800/90 hover:border-cyan-500/40 transition-all">
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-300 min-w-0 sm:w-80">
                      <span className="px-1.5 py-0.5 rounded bg-dark-800 border border-slate-700 text-slate-400 text-[10px]">
                        Node {pod.node.split('-').pop()}
                      </span>
                      <span className="text-slate-500">➔</span>
                      <span className="text-slate-400 truncate">flashreserve-api</span>
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-bold font-mono text-[11px] shrink-0">
                        #{podHash}
                      </span>
                    </div>
                    <div className="flex-1 bg-dark-800 rounded-full h-3 overflow-hidden p-0.5 border border-slate-700/50">
                      <div
                        className="h-full bg-gradient-to-r from-brand-500 to-cyan-400 rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, (pod.rps / Math.max(1, (state?.totalRps || 100) / runningApiPods.length * 1.5)) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="text-right text-xs font-mono text-cyan-300 font-bold sm:w-28 shrink-0">
                      {pod.rps} req/s <span className="text-[10px] text-slate-500 font-normal">(HTTP)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* KUBERNETES POD FLEET GRID */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-bold text-white">Active Kubernetes Pods (API Gateway & Workers)</h2>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Running ({runningApiPods.length})
                </span>
                {pendingApiPods.length > 0 && (
                  <span className="flex items-center gap-1 text-amber-400 animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    Creating ({pendingApiPods.length})
                  </span>
                )}
                {terminatingApiPods.length > 0 && (
                  <span className="flex items-center gap-1 text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    Terminating ({terminatingApiPods.length})
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {state?.pods?.map((pod) => {
                const isRunning = pod.status === 'Running';
                const isCreating = pod.status === 'ContainerCreating';
                const isTerminating = pod.status === 'Terminating';
                const podHash = pod.name.split('-').pop();
                const podPrefix = pod.name.split('-').slice(0, -1).join('-');

                return (
                  <div
                    key={pod.id}
                    className={`p-5 rounded-2xl glass-card transition-all relative overflow-hidden ${
                      isCreating
                        ? 'border border-amber-500/60 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                        : isTerminating
                        ? 'border border-rose-500/60 opacity-60'
                        : pod.type === 'worker'
                        ? 'border border-purple-500/40 hover:border-purple-500/70 bg-purple-950/10'
                        : 'border border-slate-700/80 hover:border-brand-500/50'
                    }`}
                  >
                    {/* Status & Type Badges */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-dark-900 border border-slate-700 text-slate-400">
                          {pod.node}
                        </span>
                        {pod.type === 'worker' ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-1">
                            ⚙️ BullMQ Worker
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center gap-1">
                            🌐 API Gateway
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
                          isRunning
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : isCreating
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isRunning ? 'bg-emerald-400' : isCreating ? 'bg-amber-400' : 'bg-rose-400'
                          }`}
                        />
                        <span>{pod.status}</span>
                      </span>
                    </div>

                    {/* Pod Name with Highlighted Unique Hash */}
                    <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-white mb-1 overflow-hidden">
                      <span className="text-slate-300 truncate">{podPrefix}</span>
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-extrabold text-xs shrink-0">
                        #{podHash}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mb-4 flex items-center gap-2">
                      <span>Ready: <strong className="text-slate-200">{pod.ready}</strong></span>
                      <span>•</span>
                      <span>Restarts: <strong>{pod.restarts}</strong></span>
                      <span>•</span>
                      <span>Age: <strong>{Math.floor(pod.ageSeconds / 60)}m {pod.ageSeconds % 60}s</strong></span>
                    </div>

                    {/* Metrics Bars */}
                    {isRunning ? (
                      <div className="space-y-2.5 pt-3 border-t border-slate-800">
                        <div>
                          <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1">
                            <span>CPU Core Load</span>
                            <span className="font-mono">{pod.cpuPercent}%</span>
                          </div>
                          <div className="w-full bg-dark-900 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full ${
                                pod.cpuPercent > 70 ? 'bg-rose-500' : pod.type === 'worker' ? 'bg-purple-400' : 'bg-brand-400'
                              }`}
                              style={{ width: `${Math.min(100, pod.cpuPercent)}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                          <span>Memory: <strong className="text-slate-200">{pod.memoryMb} MiB</strong></span>
                          {pod.type === 'worker' ? (
                            <span>Jobs: <strong className="text-purple-300 font-bold">{pod.rps} /s</strong></span>
                          ) : (
                            <span>HTTP: <strong className="text-cyan-300 font-bold">{pod.rps} req/s</strong></span>
                          )}
                        </div>

                        {pod.type === 'worker' && (
                          <div className="text-[10px] text-purple-300/90 bg-purple-500/15 border border-purple-500/30 rounded-lg px-2 py-1 leading-tight mt-1">
                            ⚙️ <strong>BullMQ Redis Worker:</strong> Consumes async seat timeout release tasks (~5 jobs/s). Does NOT receive HTTP Ingress traffic.
                          </div>
                        )}
                      </div>
                    ) : isCreating ? (
                      <div className="pt-3 border-t border-amber-500/20 text-[11px] text-amber-300 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 animate-spin text-amber-400" />
                            <span>Pulling image & readiness check...</span>
                          </span>
                          <span className="font-mono text-amber-400 font-bold">
                            {Math.min(3, pod.ageSeconds || 0)}s / 3s
                          </span>
                        </div>
                        <div className="w-full bg-dark-900 rounded-full h-1.5 overflow-hidden border border-amber-500/30">
                          <div
                            className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-700 ease-out"
                            style={{
                              width: `${Math.min(100, Math.max(15, Math.round(((pod.ageSeconds || 0) / 3) * 100)))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-rose-500/20 text-[11px] text-rose-300 flex items-center gap-2">
                        <ArrowDownRight className="w-3.5 h-3.5" />
                        <span>Graceful connection draining (HPA scale down)</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* REAL-TIME KUBERNETES EVENT LOG */}
          <div className="rounded-3xl glass-panel border border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Kubernetes Cluster Event Stream (kubectl get events -w)
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Namespace: <strong className="text-slate-200">default</strong>
              </span>
            </div>

            <div
              ref={eventLogRef}
              className="bg-dark-950 rounded-2xl p-4 font-mono text-xs text-slate-300 max-h-64 overflow-y-auto space-y-2 border border-slate-800"
            >
              {state?.events && state.events.length > 0 ? (
                state.events.map((evt) => (
                  <div key={evt.id} className="flex items-start gap-3 leading-relaxed">
                    <span className="text-slate-500 shrink-0">{evt.timestamp}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-bold shrink-0 ${
                        evt.type === 'Normal'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {evt.reason}
                    </span>
                    <span className="text-cyan-400 font-semibold shrink-0">{evt.object}</span>
                    <span className="text-slate-300">{evt.message}</span>
                  </div>
                ))
              ) : (
                <div className="text-slate-500">Waiting for cluster events...</div>
              )}
            </div>
          </div>
        </>
      ) : (
        /* KUBERNETES MANIFESTS TAB */
        <div className="space-y-6 my-8">
          <div className="p-6 rounded-3xl glass-panel border border-slate-800">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <FileCode className="w-5 h-5 text-brand-400" />
              <span>k8s/api-hpa.yaml (Horizontal Pod Autoscaler v2)</span>
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Specifies the 70% CPU metric target and HTTP requests per second scaling rules, alongside scale-down stabilization policies.
            </p>
            <pre className="bg-dark-950 p-5 rounded-2xl text-xs font-mono text-slate-200 overflow-x-auto border border-slate-800">
{`apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: flashreserve-api-hpa
  namespace: default
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: flashreserve-api
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Pods
      pods:
        metric:
          name: http_requests_per_second
        target:
          type: AverageValue
          averageValue: "120"
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 0
      policies:
        - type: Percent
          value: 100
          periodSeconds: 15
        - type: Pods
          value: 4
          periodSeconds: 15
    scaleDown:
      stabilizationWindowSeconds: 60
      policies:
        - type: Percent
          value: 50
          periodSeconds: 30`}
            </pre>
          </div>

          <div className="p-6 rounded-3xl glass-panel border border-slate-800">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <FileCode className="w-5 h-5 text-indigo-400" />
              <span>k8s/api-deployment.yaml</span>
            </h3>
            <pre className="bg-dark-950 p-5 rounded-2xl text-xs font-mono text-slate-200 overflow-x-auto border border-slate-800">
{`apiVersion: apps/v1
kind: Deployment
metadata:
  name: flashreserve-api
spec:
  replicas: 2
  selector:
    matchLabels:
      app: flashreserve-api
  template:
    metadata:
      labels:
        app: flashreserve-api
    spec:
      containers:
        - name: api
          image: flashreserve-api:latest
          resources:
            requests:
              cpu: "250m"
              memory: "256Mi"
            limits:
              cpu: "1000m"
              memory: "512Mi"
          readinessProbe:
            httpGet:
              path: /health
              port: 3000`}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
