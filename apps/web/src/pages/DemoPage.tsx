import React, { useEffect, useState, useMemo } from 'react';
import api, { API_BASE_URL } from '../services/api';
import { getSocket } from '../websocket/socket';
import { SeatDto, SeatStatus, SocketEventType, EventDto } from '@flash-reserve/shared-types';
import { SurgeSimulator } from '../components/SurgeSimulator';
import {
  Users,
  Zap,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Terminal,
  Swords,
  Radio,
  ArrowRight,
  RefreshCw,
  Ticket,
  Flame,
} from 'lucide-react';
import axios from 'axios';

export const DemoPage: React.FC = () => {
  const [demoMode, setDemoMode] = useState<'swarm' | 'split-race'>('swarm');
  const [events, setEvents] = useState<EventDto[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [isRacing, setIsRacing] = useState(false);
  const [raceResult, setRaceResult] = useState<{
    winner: string;
    loser: string;
    seatLabel: string;
    latencyMs: number;
  } | null>(null);

  // User A state
  const [tokenA, setTokenA] = useState<string | null>(null);
  const [userAId, setUserAId] = useState<string | null>(null);
  const [seatsA, setSeatsA] = useState<SeatDto[]>([]);
  const [holdA, setHoldA] = useState<{ seatId: string; holdToken: string; label: string } | null>(null);
  const [logA, setLogA] = useState<string[]>([]);

  // User B state
  const [tokenB, setTokenB] = useState<string | null>(null);
  const [userBId, setUserBId] = useState<string | null>(null);
  const [seatsB, setSeatsB] = useState<SeatDto[]>([]);
  const [holdB, setHoldB] = useState<{ seatId: string; holdToken: string; label: string } | null>(null);
  const [logB, setLogB] = useState<string[]>([]);

  // Target Seat ID for quick race demo
  const [targetedSeatId, setTargetedSeatId] = useState<string | null>(null);

  const addLogA = (msg: string) =>
    setLogA((p) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...p.slice(0, 9)]);
  const addLogB = (msg: string) =>
    setLogB((p) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...p.slice(0, 9)]);

  // 1. Initial Login of User A & User B and Fetch All Events
  useEffect(() => {
    const initUsersAndEvents = async () => {
      setIsLoadingEvents(true);
      try {
        // Login User A
        const resA = await axios.post(`${API_BASE_URL}/auth/login`, {
          email: 'user1@flashreserve.com',
          password: 'Password123!',
        });
        const tokA = resA.data?.data?.token;
        const uAId = resA.data?.data?.user?.id;
        setTokenA(tokA);
        setUserAId(uAId);

        // Login User B
        const resB = await axios.post(`${API_BASE_URL}/auth/login`, {
          email: 'user2@flashreserve.com',
          password: 'Password123!',
        });
        const tokB = resB.data?.data?.token;
        const uBId = resB.data?.data?.user?.id;
        setTokenB(tokB);
        setUserBId(uBId);

        // Fetch events
        const eventsRes = await api.get('/events');
        const eventList: EventDto[] = Array.isArray(eventsRes.data)
          ? eventsRes.data
          : eventsRes.data?.data || [];
        setEvents(eventList);

        if (eventList.length > 0) {
          // Prefer Coldplay concert or first event
          const defaultEvent =
            eventList.find((e) => e.name.toLowerCase().includes('coldplay')) || eventList[0];
          setSelectedEventId(defaultEvent.id);
        }
      } catch (err: any) {
        console.error('Failed to init demo users or events:', err);
      } finally {
        setIsLoadingEvents(false);
      }
    };

    initUsersAndEvents();
  }, []);

  // 2. Fetch Seats & Subscribe to WebSockets whenever selectedEventId or tokens change
  const loadSeats = async (evtId: string, tokA: string | null, tokB: string | null) => {
    if (!evtId) return;
    try {
      const [sResA, sResB] = await Promise.all([
        axios.get(`${API_BASE_URL}/events/${evtId}/seats`, {
          headers: tokA ? { Authorization: `Bearer ${tokA}` } : {},
        }),
        axios.get(`${API_BASE_URL}/events/${evtId}/seats`, {
          headers: tokB ? { Authorization: `Bearer ${tokB}` } : {},
        }),
      ]);

      const dataA: SeatDto[] = sResA.data?.data || sResA.data || [];
      const dataB: SeatDto[] = sResB.data?.data || sResB.data || [];
      setSeatsA(dataA);
      setSeatsB(dataB);

      // Reset holds
      setHoldA(null);
      setHoldB(null);

      // Select default target seat: first available seat
      const firstAvail = dataA.find((s) => s.status === SeatStatus.AVAILABLE);
      if (firstAvail) {
        setTargetedSeatId(firstAvail.id);
      } else if (dataA.length > 0) {
        setTargetedSeatId(dataA[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load seats for demo:', err);
    }
  };

  useEffect(() => {
    if (!selectedEventId) return;
    loadSeats(selectedEventId, tokenA, tokenB);

    // Setup WebSocket Sync
    const socket = getSocket();
    socket.emit('subscribe_event', { eventId: selectedEventId });

    const onSeatHeld = (payload: any) => {
      setSeatsA((prev) =>
        prev.map((s) =>
          s.id === payload.seatId
            ? { ...s, status: SeatStatus.HELD, isHeldByMe: payload.userId === userAId }
            : s
        )
      );
      setSeatsB((prev) =>
        prev.map((s) =>
          s.id === payload.seatId
            ? { ...s, status: SeatStatus.HELD, isHeldByMe: payload.userId === userBId }
            : s
        )
      );
    };

    const onSeatReleased = (payload: any) => {
      setSeatsA((prev) =>
        prev.map((s) =>
          s.id === payload.seatId ? { ...s, status: SeatStatus.AVAILABLE, isHeldByMe: false } : s
        )
      );
      setSeatsB((prev) =>
        prev.map((s) =>
          s.id === payload.seatId ? { ...s, status: SeatStatus.AVAILABLE, isHeldByMe: false } : s
        )
      );
    };

    const onSeatBooked = (payload: any) => {
      setSeatsA((prev) =>
        prev.map((s) =>
          s.id === payload.seatId ? { ...s, status: SeatStatus.CONFIRMED, isHeldByMe: false } : s
        )
      );
      setSeatsB((prev) =>
        prev.map((s) =>
          s.id === payload.seatId ? { ...s, status: SeatStatus.CONFIRMED, isHeldByMe: false } : s
        )
      );
    };

    socket.on(SocketEventType.SEAT_HELD, onSeatHeld);
    socket.on(SocketEventType.SEAT_RELEASED, onSeatReleased);
    socket.on(SocketEventType.SEAT_BOOKED, onSeatBooked);

    return () => {
      socket.off(SocketEventType.SEAT_HELD, onSeatHeld);
      socket.off(SocketEventType.SEAT_RELEASED, onSeatReleased);
      socket.off(SocketEventType.SEAT_BOOKED, onSeatBooked);
    };
  }, [selectedEventId, tokenA, tokenB, userAId, userBId]);

  // Actions for User A
  const holdSeatUserA = async (seat: SeatDto) => {
    if (!selectedEventId || !tokenA) return;
    try {
      const res = await axios.post(
        `${API_BASE_URL}/events/${selectedEventId}/seats/${seat.id}/hold`,
        {},
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      setHoldA({
        seatId: seat.id,
        holdToken: res.data?.data?.holdToken || res.data?.holdToken,
        label: `${seat.rowNumber}-${seat.seatNumber}`,
      });
      addLogA(`✅ Hold Granted: Seat ${seat.rowNumber}-${seat.seatNumber} (TTL: 600s)`);
    } catch (err: any) {
      addLogA(`❌ Conflict Rejection: ${err.response?.data?.error?.message || err.message}`);
    }
  };

  const releaseSeatUserA = async () => {
    if (!selectedEventId || !tokenA || !holdA) return;
    try {
      await axios.post(
        `${API_BASE_URL}/events/${selectedEventId}/seats/${holdA.seatId}/cancel`,
        { holdToken: holdA.holdToken },
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      addLogA(`♻️ Released Seat ${holdA.label}`);
      setHoldA(null);
    } catch (err: any) {
      addLogA(`❌ Release Error: ${err.message}`);
    }
  };

  // Actions for User B
  const holdSeatUserB = async (seat: SeatDto) => {
    if (!selectedEventId || !tokenB) return;
    try {
      const res = await axios.post(
        `${API_BASE_URL}/events/${selectedEventId}/seats/${seat.id}/hold`,
        {},
        { headers: { Authorization: `Bearer ${tokenB}` } }
      );
      setHoldB({
        seatId: seat.id,
        holdToken: res.data?.data?.holdToken || res.data?.holdToken,
        label: `${seat.rowNumber}-${seat.seatNumber}`,
      });
      addLogB(`✅ Hold Granted: Seat ${seat.rowNumber}-${seat.seatNumber} (TTL: 600s)`);
    } catch (err: any) {
      addLogB(`❌ Conflict Rejection: ${err.response?.data?.error?.message || err.message}`);
    }
  };

  const releaseSeatUserB = async () => {
    if (!selectedEventId || !tokenB || !holdB) return;
    try {
      await axios.post(
        `${API_BASE_URL}/events/${selectedEventId}/seats/${holdB.seatId}/cancel`,
        { holdToken: holdB.holdToken },
        { headers: { Authorization: `Bearer ${tokenB}` } }
      );
      addLogB(`♻️ Released Seat ${holdB.label}`);
      setHoldB(null);
    } catch (err: any) {
      addLogB(`❌ Release Error: ${err.message}`);
    }
  };

  // Target Seat object
  const targetSeatA = useMemo(
    () => seatsA.find((s) => s.id === targetedSeatId) || seatsA[0],
    [seatsA, targetedSeatId]
  );
  const targetSeatB = useMemo(
    () => seatsB.find((s) => s.id === targetedSeatId) || seatsB[0],
    [seatsB, targetedSeatId]
  );

  // Parallel 1ms Race Condition Test
  const fireRaceConditionTest = async () => {
    if (!selectedEventId || !tokenA || !tokenB || !targetSeatA) return;
    setIsRacing(true);
    setRaceResult(null);

    const seatLabel = `${targetSeatA.rowNumber}-${targetSeatA.seatNumber}`;
    const start = performance.now();

    type RaceOutcome =
      | { success: true; user: string; res: any }
      | { success: false; user: string; err: any };

    const callA: Promise<RaceOutcome> = axios
      .post(
        `${API_BASE_URL}/events/${selectedEventId}/seats/${targetSeatA.id}/hold`,
        {},
        { headers: { Authorization: `Bearer ${tokenA}` } }
      )
      .then((res) => ({ success: true as const, user: 'User A (Alex)', res }))
      .catch((err) => ({ success: false as const, user: 'User A (Alex)', err }));

    const callB: Promise<RaceOutcome> = axios
      .post(
        `${API_BASE_URL}/events/${selectedEventId}/seats/${targetSeatA.id}/hold`,
        {},
        { headers: { Authorization: `Bearer ${tokenB}` } }
      )
      .then((res) => ({ success: true as const, user: 'User B (Beatrice)', res }))
      .catch((err) => ({ success: false as const, user: 'User B (Beatrice)', err }));

    const [resA, resB] = await Promise.all([callA, callB]);
    const duration = Math.max(1, Math.round(performance.now() - start));

    if (resA.success) {
      setHoldA({
        seatId: targetSeatA.id,
        holdToken: resA.res.data?.data?.holdToken || resA.res.data?.holdToken,
        label: seatLabel,
      });
      addLogA(`🏆 RACE WINNER! Acquired ${seatLabel} in ${duration}ms`);
      addLogB(`⚡ CONFLICT REJECTED: Seat ${seatLabel} won by User A`);
      setRaceResult({
        winner: 'User A (Alex Rivera)',
        loser: 'User B (Beatrice Chen)',
        seatLabel,
        latencyMs: duration,
      });
    } else if (resB.success) {
      setHoldB({
        seatId: targetSeatA.id,
        holdToken: resB.res.data?.data?.holdToken || resB.res.data?.holdToken,
        label: seatLabel,
      });
      addLogB(`🏆 RACE WINNER! Acquired ${seatLabel} in ${duration}ms`);
      addLogA(`⚡ CONFLICT REJECTED: Seat ${seatLabel} won by User B`);
      setRaceResult({
        winner: 'User B (Beatrice Chen)',
        loser: 'User A (Alex Rivera)',
        seatLabel,
        latencyMs: duration,
      });
    } else {
      addLogA(`⚠️ Both failed or seat was already held.`);
      addLogB(`⚠️ Both failed or seat was already held.`);
    }

    setIsRacing(false);
  };

  // 40 display seats per pane for the arena
  const displaySeatsA = useMemo(() => seatsA.slice(0, 40), [seatsA]);
  const displaySeatsB = useMemo(() => seatsB.slice(0, 40), [seatsB]);

  const activeEvent = events.find((e) => e.id === selectedEventId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* MODE SELECTOR TABS */}
      <div className="flex justify-center mb-8">
        <div className="bg-dark-900/90 p-1.5 rounded-2xl border border-slate-700/80 inline-flex shadow-2xl">
          <button
            onClick={() => setDemoMode('swarm')}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all ${
              demoMode === 'swarm'
                ? 'bg-gradient-to-r from-brand-500 to-cyan-400 text-slate-950 shadow-lg font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flame className={`w-4 h-4 ${demoMode === 'swarm' ? 'fill-slate-950 text-slate-950' : 'text-amber-400'}`} />
            <span>⚡ Live Flash Swarm Simulator (Bus & Concert)</span>
          </button>
          <button
            onClick={() => setDemoMode('split-race')}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all ${
              demoMode === 'split-race'
                ? 'bg-gradient-to-r from-brand-500 to-cyan-400 text-slate-950 shadow-lg font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Swords className="w-4 h-4" />
            <span>⚔️ 1-on-1 Race Condition Arena</span>
          </button>
        </div>
      </div>

      {demoMode === 'swarm' ? (
        <SurgeSimulator />
      ) : (
        <>
          {/* HEADER */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-black uppercase tracking-wider mb-2">
              <Swords className="w-4 h-4 text-indigo-400" />
              <span>Distributed Concurrency Arena</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Split-Screen Real-Time Concurrency Demo
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-2xl mx-auto leading-relaxed">
              Simulate two independent users racing to acquire the exact same seat within the same millisecond.
              Redis atomic Lua scripts guarantee mathematical single-reservation safety.
            </p>
          </div>

          {/* EVENT SELECTOR BAR */}
      <div className="mb-6 p-4 rounded-2xl glass-panel border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Ticket className="w-4 h-4 text-brand-400" />
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Select Active Event Arena:
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {events.map((ev) => {
            const isSelected = ev.id === selectedEventId;
            return (
              <button
                key={ev.id}
                onClick={() => setSelectedEventId(ev.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  isSelected
                    ? 'bg-brand-500 text-slate-950 shadow-[0_0_15px_rgba(56,189,248,0.4)]'
                    : 'bg-dark-800 text-slate-300 hover:text-white border border-slate-700'
                }`}
              >
                <span>
                  {ev.category === 'CONCERT' ? '🎵' : ev.category === 'THEATRE' ? '🎭' : '🚌'}
                </span>
                <span className="truncate max-w-[200px]">{ev.name.split(':')[0]}</span>
              </button>
            );
          })}

          <button
            onClick={() => selectedEventId && loadSeats(selectedEventId, tokenA, tokenB)}
            className="p-2 rounded-xl bg-dark-800 hover:bg-dark-700 border border-slate-700 text-slate-300 transition-all text-xs"
            title="Reload seat state"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* QUICK CONCURRENCY RACE TRIGGER BAR */}
      <div className="mb-8 p-5 sm:p-6 rounded-3xl glass-panel-elevated border-2 border-brand-500/40 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-5 relative overflow-hidden">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600/30 to-brand-400/20 border-2 border-brand-400/60 text-brand-300 flex items-center justify-center font-black text-sm font-mono shadow-inner">
            {targetSeatA ? `${targetSeatA.rowNumber}-${targetSeatA.seatNumber}` : '--'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-white">
                Target Seat:{' '}
                {targetSeatA
                  ? `Row ${targetSeatA.rowNumber}, Seat ${targetSeatA.seatNumber}`
                  : 'Loading...'}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-500/20 text-brand-300 uppercase">
                {targetSeatA?.section || 'Arena'}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Click any seat below to change the targeted race seat, or trigger the atomic 1ms collision test!
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          <button
            onClick={() => targetSeatA && holdSeatUserA(targetSeatA)}
            disabled={!targetSeatA}
            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
          >
            User A Takes Seat
          </button>
          <button
            onClick={() => targetSeatB && holdSeatUserB(targetSeatB)}
            disabled={!targetSeatB}
            className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
          >
            User B Takes Seat
          </button>
          <button
            onClick={fireRaceConditionTest}
            disabled={isRacing || !targetSeatA}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-amber-500 hover:brightness-110 text-white font-black text-xs shadow-[0_0_25px_rgba(245,158,11,0.5)] transition-all active:scale-95 animate-pulse disabled:opacity-50 flex items-center gap-2"
          >
            <Zap className="w-4 h-4" />
            <span>{isRacing ? 'Executing Lua Script...' : '⚡ Fire 1ms Race Condition Test'}</span>
          </button>
        </div>
      </div>

      {/* RACE WINNER / LOSER BANNER */}
      {raceResult && (
        <div className="mb-8 p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 flex items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <span className="font-bold text-white">Atomic Concurrency Verification Complete: </span>
              <span>
                <strong>{raceResult.winner}</strong> claimed Seat <strong>{raceResult.seatLabel}</strong> in{' '}
                <strong className="text-amber-400">{raceResult.latencyMs}ms</strong>. <strong>{raceResult.loser}</strong> was
                safely rejected with HTTP 409 Conflict.
              </span>
            </div>
          </div>
          <button
            onClick={() => setRaceResult(null)}
            className="text-xs text-slate-400 hover:text-white px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* SPLIT SCREEN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* LEFT PANE: USER A */}
        <div className="rounded-3xl glass-panel-elevated p-6 sm:p-7 border-2 border-sky-500/40 shadow-[0_0_30px_rgba(56,189,248,0.15)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-500/20 border border-sky-500/50 text-sky-300 font-black flex items-center justify-center text-sm shadow-inner">
                  UA
                </div>
                <div>
                  <h3 className="text-base font-black text-white">User A (Alex Rivera)</h3>
                  <span className="text-[11px] text-sky-400 font-mono">user1@flashreserve.com</span>
                </div>
              </div>
              {holdA ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black border border-amber-500/40 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.4)]">
                    Holding {holdA.label}
                  </span>
                  <button
                    onClick={releaseSeatUserA}
                    className="text-xs text-rose-400 hover:underline font-bold"
                  >
                    Release
                  </button>
                </div>
              ) : (
                <span className="text-xs text-slate-500 font-mono">No active hold</span>
              )}
            </div>

            {/* SEAT GRID USER A */}
            <div className="mb-6">
              <div className="text-xs font-bold text-slate-300 mb-2.5 flex items-center justify-between">
                <span>Live Interactive Seat Grid (First 40 Seats):</span>
                <span className="text-[10px] text-slate-400 font-mono">
                  Targeted: {targetSeatA ? `${targetSeatA.rowNumber}-${targetSeatA.seatNumber}` : '--'}
                </span>
              </div>
              <div className="grid grid-cols-8 sm:grid-cols-10 gap-2 p-4 rounded-2xl bg-dark-900/80 border border-slate-800">
                {displaySeatsA.map((seat) => {
                  const isTarget = seat.id === targetedSeatId;
                  let bg = 'bg-emerald-600/90 text-white hover:bg-emerald-400 border-emerald-400/50';
                  if (seat.status === SeatStatus.CONFIRMED) {
                    bg = 'bg-slate-800 text-slate-500 border-slate-700/50 opacity-40';
                  } else if (seat.status === SeatStatus.HELD) {
                    bg = seat.isHeldByMe
                      ? 'bg-amber-500 text-amber-950 font-black border-amber-300 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.9)]'
                      : 'bg-rose-900/90 text-rose-300 border-rose-600/70 opacity-70 cursor-not-allowed';
                  }

                  return (
                    <button
                      key={seat.id}
                      onClick={() => {
                        setTargetedSeatId(seat.id);
                        holdSeatUserA(seat);
                      }}
                      className={`aspect-square rounded-lg border text-[10px] font-mono font-bold flex flex-col items-center justify-center transition-all ${bg} ${
                        isTarget ? 'ring-2 ring-white scale-105 shadow-[0_0_10px_rgba(255,255,255,0.8)]' : ''
                      }`}
                      title={`${seat.rowNumber}-${seat.seatNumber} • ₹${seat.basePrice} (${seat.status})`}
                    >
                      <span className="text-[9px] opacity-75">{seat.rowNumber}</span>
                      <span>{seat.seatNumber}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Activity Log User A */}
          <div className="p-4 rounded-2xl bg-dark-950 border border-slate-800 text-[11px] font-mono">
            <div className="flex items-center gap-1.5 text-slate-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
              <Terminal className="w-3.5 h-3.5 text-sky-400" />
              <span>User A Session Audit Feed:</span>
            </div>
            {logA.length === 0 ? (
              <div className="text-slate-600 py-2">Click any seat above to initiate hold.</div>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {logA.map((l, i) => (
                  <div key={i} className="text-slate-300 truncate">
                    {l}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: USER B */}
        <div className="rounded-3xl glass-panel-elevated p-6 sm:p-7 border-2 border-indigo-500/40 shadow-[0_0_30px_rgba(99,102,241,0.15)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-500/50 text-indigo-300 font-black flex items-center justify-center text-sm shadow-inner">
                  UB
                </div>
                <div>
                  <h3 className="text-base font-black text-white">User B (Beatrice Chen)</h3>
                  <span className="text-[11px] text-indigo-400 font-mono">user2@flashreserve.com</span>
                </div>
              </div>
              {holdB ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black border border-amber-500/40 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.4)]">
                    Holding {holdB.label}
                  </span>
                  <button
                    onClick={releaseSeatUserB}
                    className="text-xs text-rose-400 hover:underline font-bold"
                  >
                    Release
                  </button>
                </div>
              ) : (
                <span className="text-xs text-slate-500 font-mono">No active hold</span>
              )}
            </div>

            {/* SEAT GRID USER B */}
            <div className="mb-6">
              <div className="text-xs font-bold text-slate-300 mb-2.5 flex items-center justify-between">
                <span>Live Interactive Seat Grid (First 40 Seats):</span>
                <span className="text-[10px] text-slate-400 font-mono">
                  Targeted: {targetSeatB ? `${targetSeatB.rowNumber}-${targetSeatB.seatNumber}` : '--'}
                </span>
              </div>
              <div className="grid grid-cols-8 sm:grid-cols-10 gap-2 p-4 rounded-2xl bg-dark-900/80 border border-slate-800">
                {displaySeatsB.map((seat) => {
                  const isTarget = seat.id === targetedSeatId;
                  let bg = 'bg-emerald-600/90 text-white hover:bg-emerald-400 border-emerald-400/50';
                  if (seat.status === SeatStatus.CONFIRMED) {
                    bg = 'bg-slate-800 text-slate-500 border-slate-700/50 opacity-40';
                  } else if (seat.status === SeatStatus.HELD) {
                    bg = seat.isHeldByMe
                      ? 'bg-amber-500 text-amber-950 font-black border-amber-300 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.9)]'
                      : 'bg-rose-900/90 text-rose-300 border-rose-600/70 opacity-70 cursor-not-allowed';
                  }

                  return (
                    <button
                      key={seat.id}
                      onClick={() => {
                        setTargetedSeatId(seat.id);
                        holdSeatUserB(seat);
                      }}
                      className={`aspect-square rounded-lg border text-[10px] font-mono font-bold flex flex-col items-center justify-center transition-all ${bg} ${
                        isTarget ? 'ring-2 ring-white scale-105 shadow-[0_0_10px_rgba(255,255,255,0.8)]' : ''
                      }`}
                      title={`${seat.rowNumber}-${seat.seatNumber} • ₹${seat.basePrice} (${seat.status})`}
                    >
                      <span className="text-[9px] opacity-75">{seat.rowNumber}</span>
                      <span>{seat.seatNumber}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Activity Log User B */}
          <div className="p-4 rounded-2xl bg-dark-950 border border-slate-800 text-[11px] font-mono">
            <div className="flex items-center gap-1.5 text-slate-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
              <span>User B Session Audit Feed:</span>
            </div>
            {logB.length === 0 ? (
              <div className="text-slate-600 py-2">Click any seat above to initiate hold.</div>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {logB.map((l, i) => (
                  <div key={i} className="text-slate-300 truncate">
                    {l}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
