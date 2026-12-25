import React, { useEffect, useState } from 'react';
import api, { API_ORIGIN } from '../services/api';
import {
  Activity,
  Database,
  Server,
  Cpu,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Zap,
  Radio,
  Clock,
  Layers,
  Users
} from 'lucide-react';
import axios from 'axios';
import { Link } from 'react-router-dom';

export const AdminPage: React.FC = () => {
  const [health, setHealth] = useState<any>(null);
  const [eventStats, setEventStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const [healthRes, eventsRes] = await Promise.all([
        axios.get(`${API_ORIGIN}/health`),
        api.get('/events'),
      ]);
      setHealth(healthRes.data);
      const ev = eventsRes.data[0];
      setEventStats(ev);
    } catch (err) {
      console.error('Failed to fetch admin stats:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 3000); // Live poll every 3s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-black uppercase tracking-wider mb-2 border border-emerald-500/30">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>NOC & Cluster Health Stream</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Cluster Telemetry & Health Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time observability of single-threaded Redis Lua scripts, PostgreSQL storage, and BullMQ delay workers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchStats}
            className="px-4 py-2.5 rounded-2xl bg-dark-800 hover:bg-dark-700 border border-slate-700 text-slate-200 transition-all flex items-center gap-2 text-xs font-bold shadow-md hover:border-brand-500/40"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-brand-400' : ''}`} />
            <span>Poll Cluster</span>
          </button>
        </div>
      </div>

      {/* CLUSTER HEALTH METRIC CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* System Gateway */}
        <div className="rounded-3xl glass-panel-elevated p-6 border border-slate-700/80 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                Core API Gateway
              </span>
              <span
                className={`px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider ${
                  health?.status === 'UP'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                ● {health?.status || 'ONLINE'}
              </span>
            </div>
            <div className="flex items-center gap-3.5">
              <div className="p-3.5 rounded-2xl bg-brand-500/20 text-brand-400 border border-brand-500/30">
                <Server className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xl font-black text-white">NestJS Framework</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Uptime: <strong className="font-mono text-slate-200">{Math.floor(health?.uptime || 0)}s</strong>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-6 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Rate Limiter: <strong className="text-emerald-400">ACTIVE</strong></span>
            <span>Protocols: <strong className="text-brand-400">REST + WS</strong></span>
          </div>
        </div>

        {/* Redis Engine */}
        <div className="rounded-3xl glass-panel-elevated p-6 border border-slate-700/80 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                In-Memory Cache
              </span>
              <span
                className={`px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider ${
                  health?.services?.redis === 'UP'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                ● {health?.services?.redis || 'ONLINE'}
              </span>
            </div>
            <div className="flex items-center gap-3.5">
              <div className="p-3.5 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xl font-black text-white">Redis 7 Cluster</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Hold Engine: <strong className="text-rose-300">Lua Atomic Script</strong>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-6 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Latency: <strong className="text-emerald-400">&lt; 1ms</strong></span>
            <span>Pub/Sub: <strong className="text-cyan-400">Multi-Node</strong></span>
          </div>
        </div>

        {/* PostgreSQL ACID Store */}
        <div className="rounded-3xl glass-panel-elevated p-6 border border-slate-700/80 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                Relational Persistence
              </span>
              <span
                className={`px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider ${
                  health?.services?.database === 'UP'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                ● {health?.services?.database || 'ONLINE'}
              </span>
            </div>
            <div className="flex items-center gap-3.5">
              <div className="p-3.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xl font-black text-white">PostgreSQL 16</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Schema Lock: <strong className="text-indigo-300">UNIQUE Composite</strong>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-6 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Isolation: <strong className="text-emerald-400">SERIALIZABLE</strong></span>
            <span>ORM: <strong className="text-indigo-300">Prisma</strong></span>
          </div>
        </div>
      </div>

      {/* LIVE SEAT INVENTORY STATS */}
      {eventStats && (
        <div className="rounded-3xl glass-panel-elevated p-6 sm:p-8 border border-slate-700/80 shadow-2xl mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-xl font-black text-white">Live Seat Inventory Breakdown</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Target Event: <span className="font-bold text-slate-200">{eventStats.name}</span>
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30 self-start sm:self-auto">
              Event ID: {eventStats.id.substring(0, 8)}...
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <div className="p-5 rounded-2xl bg-dark-900/80 border border-slate-800">
              <div className="text-xs text-slate-400 font-medium">Total Capacity</div>
              <div className="text-3xl font-black text-white mt-1">{eventStats.totalSeats}</div>
              <div className="text-[10px] text-slate-500 mt-0.5 font-mono">600 Allocated</div>
            </div>

            <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/40">
              <div className="text-xs text-emerald-300 font-medium">Available Inventory</div>
              <div className="text-3xl font-black text-emerald-400 mt-1">{eventStats.availableSeats}</div>
              <div className="text-[10px] text-emerald-500 font-semibold mt-0.5">Ready for immediate hold</div>
            </div>

            <div className="p-5 rounded-2xl bg-amber-950/30 border border-amber-500/40">
              <div className="text-xs text-amber-300 font-medium">Active 10m Holds</div>
              <div className="text-3xl font-black text-amber-400 mt-1">{eventStats.heldSeats}</div>
              <div className="text-[10px] text-amber-500 font-semibold mt-0.5">BullMQ delayed expiration</div>
            </div>

            <div className="p-5 rounded-2xl bg-indigo-950/30 border border-indigo-500/40">
              <div className="text-xs text-indigo-300 font-medium">Permanent Confirmed</div>
              <div className="text-3xl font-black text-indigo-400 mt-1">{eventStats.confirmedSeats}</div>
              <div className="text-[10px] text-indigo-500 font-semibold mt-0.5">Committed in PostgreSQL</div>
            </div>
          </div>

          {/* Direct Tools */}
          <div className="pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                to="/demo"
                className="px-4 py-2 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-xs font-bold hover:bg-indigo-500/30 transition-all flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Launch Concurrency Duel</span>
              </Link>
              <Link
                to="/scaling"
                className="px-4 py-2 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-xs font-bold hover:bg-cyan-500/30 transition-all flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Inspect K8s AutoScale</span>
              </Link>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">
              Auto-refreshed every 3 seconds
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
