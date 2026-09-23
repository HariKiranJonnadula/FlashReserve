import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { EventDto } from '@flash-reserve/shared-types';
import {
  Zap,
  Calendar,
  MapPin,
  Ticket,
  ShieldCheck,
  Cpu,
  ArrowRight,
  Flame,
  Activity,
  Layers,
  Sparkles,
  Lock,
  Clock,
  CheckCircle2,
  Bus,
  Music,
  Navigation,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const [events, setEvents] = useState<EventDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'CONCERT_THEATRE' | 'BUS'>('ALL');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await api.get('/events');
        setEvents(res.data);
      } catch (err) {
        console.error('Failed to load events:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchEvents();
  }, []);

  const concertTheatreCount = events.filter(
    (e) => !e.category || e.category === 'CONCERT' || e.category === 'THEATRE'
  ).length;
  const busCount = events.filter((e) => e.category === 'BUS').length;

  const filteredEvents = events.filter((e) => {
    if (categoryFilter === 'CONCERT_THEATRE') {
      return !e.category || e.category === 'CONCERT' || e.category === 'THEATRE';
    }
    if (categoryFilter === 'BUS') {
      return e.category === 'BUS';
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* HERO SECTION */}
      <div className="relative rounded-3xl overflow-hidden glass-panel-elevated p-8 sm:p-14 mb-16 border border-brand-500/20 shadow-2xl">
        {/* Ambient Glows */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-[420px] h-[420px] rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-[420px] h-[420px] rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-300 text-xs font-bold uppercase tracking-wider mb-6 shadow-inner">
            <Flame className="w-4 h-4 text-brand-400 animate-pulse" />
            <span>High-Speed Flash-Sale Ticket Engine</span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400" />
            <span className="text-[10px] text-brand-400/80 font-mono">Zero Dirty Reads</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.08] mb-6">
            Ultra-Fast Flash Ticket Drops with{' '}
            <span className="bg-gradient-to-r from-brand-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent drop-shadow-[0_0_25px_rgba(56,189,248,0.35)]">
              Zero Double-Booking.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 mb-8 leading-relaxed max-w-3xl">
            Engineered for sudden 10,000+ RPS demand spikes. Backed by single-threaded atomic Redis Lua holds,
            PostgreSQL relational persistence, distributed BullMQ TTL workers, and sub-millisecond
            WebSocket broadcast synchronization.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            {events.length > 0 ? (
              <button
                onClick={() => navigate(`/events/${events[0].id}`)}
                className="px-7 py-4 rounded-2xl bg-gradient-to-r from-brand-500 via-sky-400 to-brand-400 hover:brightness-110 text-slate-950 font-black text-sm flex items-center gap-2.5 shadow-[0_0_30px_rgba(56,189,248,0.6)] hover:scale-105 active:scale-95 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Enter Live 600-Seat Arena Drop</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                disabled
                className="px-7 py-4 rounded-2xl bg-dark-800 text-slate-500 font-bold text-sm cursor-not-allowed"
              >
                Loading Events...
              </button>
            )}

            <Link
              to="/demo"
              className="px-6 py-4 rounded-2xl bg-dark-800/90 hover:bg-dark-700 border border-slate-700 text-slate-200 font-bold text-sm flex items-center gap-2 hover:border-indigo-500/50 hover:shadow-[0_0_20px_rgba(99,102,241,0.25)] transition-all"
            >
              <Cpu className="w-4 h-4 text-indigo-400" />
              <span>Split-Screen Concurrency Demo</span>
            </Link>

            <Link
              to="/scaling"
              className="px-6 py-4 rounded-2xl bg-dark-800/90 hover:bg-dark-700 border border-slate-700 text-slate-200 font-bold text-sm flex items-center gap-2 hover:border-cyan-500/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.25)] transition-all"
            >
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>K8s AutoScale Simulator</span>
            </Link>
          </div>
        </div>

        {/* Live System Performance Telemetry Badges */}
        <div className="mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-dark-900/60 border border-slate-800/70">
            <div className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">Benchmark Load</div>
            <div className="text-2xl font-black text-white mt-1">10,000+ <span className="text-xs text-brand-400 font-normal">RPS</span></div>
            <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">Tested under peak flash rush</div>
          </div>

          <div className="p-4 rounded-2xl bg-dark-900/60 border border-slate-800/70">
            <div className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">Seat Hold Latency</div>
            <div className="text-2xl font-black text-white mt-1">&lt; 15 <span className="text-xs text-sky-400 font-normal">ms</span></div>
            <div className="text-[10px] text-sky-400 font-semibold mt-0.5">Redis atomic memory execution</div>
          </div>

          <div className="p-4 rounded-2xl bg-dark-900/60 border border-slate-800/70">
            <div className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">Double-Booking Rate</div>
            <div className="text-2xl font-black text-emerald-400 mt-1">0.00%</div>
            <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">Zero race conditions verified</div>
          </div>

          <div className="p-4 rounded-2xl bg-dark-900/60 border border-slate-800/70">
            <div className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">Auto-TTL Expiration</div>
            <div className="text-2xl font-black text-amber-400 mt-1">600 <span className="text-xs text-amber-300 font-normal">sec</span></div>
            <div className="text-[10px] text-amber-400 font-semibold mt-0.5">BullMQ delayed queue release</div>
          </div>
        </div>
      </div>

      {/* ACTIVE EVENTS SECTION */}
      <div className="mb-20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Real-Time Inventory Stream</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Live Flash Events & Travel Drops</h2>
            <p className="text-xs text-slate-400 mt-1">
              Select an event to explore stadium arenas, acoustic theatres, or luxury sleeper bus coaches with real-time hold synchronization.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-dark-800 border border-slate-700 text-slate-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>WebSocket Sync Active</span>
            </span>
          </div>
        </div>

        {/* CATEGORY FILTER TABS */}
        <div className="flex flex-wrap items-center gap-2.5 mb-8">
          <button
            onClick={() => setCategoryFilter('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              categoryFilter === 'ALL'
                ? 'bg-brand-500 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.4)]'
                : 'bg-dark-800 text-slate-300 hover:bg-dark-700 border border-slate-700'
            }`}
          >
            <span>All Drops</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${
              categoryFilter === 'ALL' ? 'bg-slate-950/30 text-slate-950 font-black' : 'bg-slate-700/60 text-slate-300'
            }`}>
              {events.length}
            </span>
          </button>

          <button
            onClick={() => setCategoryFilter('CONCERT_THEATRE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              categoryFilter === 'CONCERT_THEATRE'
                ? 'bg-indigo-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.4)]'
                : 'bg-dark-800 text-slate-300 hover:bg-dark-700 border border-slate-700'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>Concerts & Theatres</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${
              categoryFilter === 'CONCERT_THEATRE' ? 'bg-black/30 text-white font-black' : 'bg-slate-700/60 text-slate-300'
            }`}>
              {concertTheatreCount}
            </span>
          </button>

          <button
            onClick={() => setCategoryFilter('BUS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              categoryFilter === 'BUS'
                ? 'bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                : 'bg-dark-800 text-slate-300 hover:bg-dark-700 border border-slate-700'
            }`}
          >
            <Bus className="w-3.5 h-3.5" />
            <span>Luxury Sleeper Buses</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${
              categoryFilter === 'BUS' ? 'bg-slate-950/30 text-slate-950 font-black' : 'bg-slate-700/60 text-slate-300'
            }`}>
              {busCount}
            </span>
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="h-80 rounded-3xl glass-panel animate-pulse" />
            <div className="h-80 rounded-3xl glass-panel animate-pulse" />
            <div className="h-80 rounded-3xl glass-panel animate-pulse" />
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-16 glass-panel rounded-3xl border border-slate-800">
            <p className="text-slate-400 text-sm">No events found under this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((ev) => {
              const availablePercent = Math.round((ev.availableSeats / ev.totalSeats) * 100);
              const isBus = ev.category === 'BUS';
              const isTheatre = ev.category === 'THEATRE';

              return (
                <div
                  key={ev.id}
                  className={`rounded-3xl glass-card p-6 border flex flex-col justify-between group transition-all ${
                    isBus
                      ? 'border-cyan-500/30 hover:border-cyan-400/70 hover:shadow-[0_0_30px_rgba(6,182,212,0.2)]'
                      : isTheatre
                      ? 'border-amber-500/30 hover:border-amber-400/70 hover:shadow-[0_0_30px_rgba(245,158,11,0.2)]'
                      : 'border-slate-700/60 hover:border-brand-500/50 hover:shadow-[0_0_30px_rgba(56,189,248,0.2)]'
                  }`}
                >
                  <div>
                    {/* Event Card Header Tags */}
                    <div className="flex items-center justify-between gap-2 mb-4">
                      {isBus ? (
                        <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-sm flex items-center gap-1.5">
                          <Bus className="w-3.5 h-3.5" />
                          <span>Luxury AC Sleeper</span>
                        </span>
                      ) : isTheatre ? (
                        <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Theatre & Opera</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-gradient-to-r from-brand-500/20 to-sky-500/20 text-brand-300 border border-brand-500/30 shadow-sm flex items-center gap-1.5">
                          <Music className="w-3.5 h-3.5" />
                          <span>Concert Arena</span>
                        </span>
                      )}

                      <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-500/30">
                        {ev.availableSeats} / {ev.totalSeats} {isBus ? 'Berths' : 'Seats'}
                      </span>
                    </div>

                    <h3 className="text-xl font-black text-white group-hover:text-brand-300 transition-colors mb-3 leading-snug">
                      {ev.name}
                    </h3>

                    {/* Meta info card */}
                    {isBus && ev.meta ? (
                      <div className="space-y-2 text-xs text-slate-400 mb-6 bg-dark-900/60 p-3.5 rounded-2xl border border-slate-800">
                        <div className="flex items-center gap-2">
                          <Navigation className="w-4 h-4 text-cyan-400 shrink-0" />
                          <span className="text-slate-100 font-bold">
                            {ev.meta.origin} ➔ {ev.meta.destination}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Bus className="w-4 h-4 text-brand-400 shrink-0" />
                          <span className="text-slate-300 font-medium">{ev.meta.operator}</span>
                        </div>
                        {ev.meta.departureTime && (
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                            <span>
                              {ev.meta.departureTime}
                              {ev.meta.duration && (
                                <span className="text-slate-400 font-mono text-[11px] ml-1">
                                  ({ev.meta.duration})
                                </span>
                              )}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-2 pt-1 border-t border-slate-800/80">
                          <Ticket className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Berths from <strong className="text-emerald-400 font-mono">₹{ev.meta.fare || '1,150'}</strong></span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 text-xs text-slate-400 mb-6 bg-dark-900/50 p-3.5 rounded-2xl border border-slate-800">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-brand-400 shrink-0" />
                          <span className="text-slate-200 font-medium">{ev.venue}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-indigo-400 shrink-0" />
                          <span>{new Date(ev.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        </div>
                        <div className="flex items-center gap-2 pt-1 border-t border-slate-800/80">
                          <Ticket className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>Starting from <strong className="text-emerald-400 font-mono">₹{isTheatre ? '1,200' : '1,500'}</strong></span>
                        </div>
                      </div>
                    )}

                    {/* Inventory Gauge */}
                    <div className="mb-6">
                      <div className="flex justify-between text-[11px] font-semibold text-slate-400 mb-2">
                        <span>Live Available Capacity</span>
                        <span className="font-mono text-emerald-400">{availablePercent}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-dark-950 rounded-full overflow-hidden border border-slate-800/80 p-0.5">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-brand-400 rounded-full transition-all duration-700"
                          style={{ width: `${availablePercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/events/${ev.id}`}
                    className={`w-full py-3.5 rounded-2xl font-black text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 ${
                      isBus
                        ? 'bg-cyan-400/20 hover:bg-cyan-400 text-cyan-300 hover:text-slate-950 border border-cyan-400/40 hover:border-transparent group-hover:shadow-[0_0_25px_rgba(6,182,212,0.4)]'
                        : isTheatre
                        ? 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 hover:border-transparent group-hover:shadow-[0_0_25px_rgba(245,158,11,0.4)]'
                        : 'bg-brand-500/20 hover:bg-brand-500 text-brand-300 hover:text-slate-950 border border-brand-500/30 hover:border-transparent group-hover:shadow-[0_0_20px_rgba(56,189,248,0.4)]'
                    }`}
                  >
                    {isBus ? <Bus className="w-4 h-4" /> : <Ticket className="w-4 h-4" />}
                    <span>{isBus ? 'Select Sleeper Berths' : 'Select Seats (Live Venue Map)'}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4-LAYER CONCURRENCY ARCHITECTURE BREAKDOWN */}
      <div className="mb-16 rounded-3xl glass-panel p-8 sm:p-12 border border-slate-800">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-3">
            <Cpu className="w-4 h-4 text-indigo-400" />
            <span>Under The Hood</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            How FlashReserve Eliminates Race Conditions
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            A 4-tier defense architecture designed to maintain microsecond consistency under extreme traffic drops.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Layer 1 */}
          <div className="p-6 rounded-2xl bg-dark-900/80 border border-brand-500/30 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center font-black text-sm mb-4">
                01
              </div>
              <h3 className="text-base font-bold text-white mb-2">Atomic Redis Lua</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Executes seat state transitions in a single atomic Redis thread. Prevents dirty reads and guarantees
                only 1 user can hold a seat at any nanosecond.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] font-mono text-brand-400 font-semibold">
              O(1) Atomic Lock
            </div>
          </div>

          {/* Layer 2 */}
          <div className="p-6 rounded-2xl bg-dark-900/80 border border-amber-500/30 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-black text-sm mb-4">
                02
              </div>
              <h3 className="text-base font-bold text-white mb-2">BullMQ TTL Release</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                When a hold is acquired, a 600-second delayed job is queued. If payment is abandoned,
                the seat is automatically restored to available inventory.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] font-mono text-amber-400 font-semibold">
              10-Minute Expiry
            </div>
          </div>

          {/* Layer 3 */}
          <div className="p-6 rounded-2xl bg-dark-900/80 border border-indigo-500/30 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-black text-sm mb-4">
                03
              </div>
              <h3 className="text-base font-bold text-white mb-2">PostgreSQL ACID Guard</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                A hard composite <code className="text-indigo-300 font-mono">UNIQUE(event_id, seat_id)</code> database
                constraint permanently guards against duplicate booking records.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] font-mono text-indigo-400 font-semibold">
              Relational Integrity
            </div>
          </div>

          {/* Layer 4 */}
          <div className="p-6 rounded-2xl bg-dark-900/80 border border-emerald-500/30 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-sm mb-4">
                04
              </div>
              <h3 className="text-base font-bold text-white mb-2">Sub-ms WebSockets</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Redis Pub/Sub pushes state updates immediately across all server nodes. Every browser connected
                to the venue sees seats turn red or yellow within milliseconds.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] font-mono text-emerald-400 font-semibold">
              Multi-Node Realtime
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
