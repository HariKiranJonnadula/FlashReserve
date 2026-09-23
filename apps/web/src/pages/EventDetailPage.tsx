import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useSeatStore } from '../stores/seatStore';
import { useAuthStore } from '../stores/authStore';
import { SeatMap } from '../components/SeatMap';
import { BusSeatMap } from '../components/BusSeatMap';
import { TheatreSeatMap } from '../components/TheatreSeatMap';
import { SeatLegend } from '../components/SeatLegend';
import { TimerBadge } from '../components/TimerBadge';
import { AuthModal } from '../components/AuthModal';
import { subscribeToSeatsRealtime } from '../services/supabase';
import { EventDto, SeatDto, SeatStatus } from '@flash-reserve/shared-types';
import {
  Calendar,
  MapPin,
  Ticket,
  AlertCircle,
  ArrowRight,
  X,
  Sparkles,
  RefreshCw,
  Zap,
  ShieldCheck,
  CheckCircle2,
  Bus,
  Music,
  Clock,
  Navigation,
} from 'lucide-react';

export const EventDetailPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventDto | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const { user, isAuthenticated } = useAuthStore();
  const {
    seats,
    selectedSeatId,
    activeHold,
    isLoading,
    fetchSeats,
    selectSeat,
    holdSeat,
    cancelHold,
    setupSocketListeners,
  } = useSeatStore();

  const showToast = (text: string, type: 'error' | 'success' = 'error') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch Event Details & Seats on mount
  useEffect(() => {
    if (!eventId) return;

    const loadData = async () => {
      try {
        const res = await api.get(`/events/${eventId}`);
        setEvent(res.data);
      } catch (err: any) {
        showToast(err.message || 'Failed to load event details');
      }
      await fetchSeats(eventId, user?.id);
    };

    loadData();

    // Subscribe to real-time WebSocket events for this event room
    const cleanupSockets = setupSocketListeners(eventId, user?.id);

    // Subscribe to Supabase Realtime CDC changes on seats table
    const unsubscribeSupabase = subscribeToSeatsRealtime((payload) => {
      console.log('📡 Supabase Realtime CDC seat update:', payload);
      fetchSeats(eventId, user?.id);
    });

    return () => {
      cleanupSockets();
      unsubscribeSupabase();
    };
  }, [eventId, user?.id]);

  const handleSeatClick = async (seat: SeatDto) => {
    if (!eventId) return;

    // If seat is held by current user -> select or navigate
    if (seat.isHeldByMe) {
      selectSeat(seat.id);
      return;
    }

    if (seat.status !== SeatStatus.AVAILABLE) {
      showToast('This seat is currently unavailable or held by another user.');
      return;
    }

    // If user is not authenticated -> prompt login modal
    if (!isAuthenticated || !user) {
      selectSeat(seat.id);
      setIsAuthModalOpen(true);
      return;
    }

    // Execute atomic hold via Redis Lua
    try {
      selectSeat(seat.id);
      await holdSeat(eventId, seat.id, user.id);
      showToast(`Held Seat ${seat.rowNumber}${seat.seatNumber.toString().padStart(2, '0')} for 10 minutes!`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Seat conflict! Someone held this seat a millisecond before you.');
    }
  };

  const handleCancelHold = async () => {
    if (!eventId || !activeHold) return;
    try {
      await cancelHold(eventId, activeHold.seatId);
      showToast('Hold cancelled. Seat is now available for others.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to cancel hold');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-36">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 animate-bounce">
          <div
            className={`px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-bold border backdrop-blur-xl ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                : 'bg-rose-950/90 border-rose-500/60 text-rose-300 shadow-[0_0_20px_rgba(239,68,68,0.3)]'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* EVENT BANNER HEADER */}
      {event && (
        <div className="mb-8 rounded-3xl glass-panel-elevated p-6 sm:p-8 border border-slate-700/80 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/15 border border-brand-500/30 text-brand-300 text-xs font-bold uppercase tracking-wider mb-3">
              {event.category === 'BUS' ? (
                <>
                  <Bus className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-cyan-300">Luxury AC Sleeper Coach (2+1)</span>
                </>
              ) : event.category === 'THEATRE' ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-amber-300">Acoustic Theatre & Opera Hall</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                  <span>Live 600-Seat Concert Venue</span>
                </>
              )}
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-[10px] text-emerald-300 font-mono">Real-Time Sync</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-white mb-3 tracking-tight leading-tight">
              {event.name}
            </h1>

            {event.category === 'BUS' && event.meta ? (
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-slate-300">
                <div className="flex items-center gap-2 bg-dark-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                  <Navigation className="w-4 h-4 text-cyan-400" />
                  <span className="font-semibold text-white">
                    {event.meta.origin} ➔ {event.meta.destination}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-dark-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                  <Bus className="w-4 h-4 text-brand-400" />
                  <span className="text-slate-200">{event.meta.operator}</span>
                </div>
                {event.meta.departureTime && (
                  <div className="flex items-center gap-2 bg-dark-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span>Departs: <strong className="text-white">{event.meta.departureTime}</strong></span>
                  </div>
                )}
                {event.meta.duration && (
                  <div className="flex items-center gap-2 bg-dark-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400">Duration:</span>
                    <span className="font-mono text-cyan-300 font-bold">{event.meta.duration}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 bg-dark-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                  <Ticket className="w-4 h-4 text-emerald-400" />
                  <span>{event.totalSeats} Sleeper Berths</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-300">
                <div className="flex items-center gap-2 bg-dark-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                  <MapPin className="w-4 h-4 text-brand-400" />
                  <span className="font-semibold text-white">{event.venue}</span>
                </div>
                <div className="flex items-center gap-2 bg-dark-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                  <Calendar className="w-4 h-4 text-indigo-400" />
                  <span>{new Date(event.eventDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <div className="flex items-center gap-2 bg-dark-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                  <Ticket className="w-4 h-4 text-emerald-400" />
                  <span>{event.totalSeats} Total Seats</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
            <button
              onClick={() => fetchSeats(eventId!, user?.id)}
              className="p-2.5 rounded-2xl bg-dark-800 hover:bg-dark-700 border border-slate-700 hover:border-brand-500/50 text-slate-300 transition-all flex items-center gap-2 text-xs font-semibold"
              title="Refresh availability"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-brand-400' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <SeatLegend />
          </div>
        </div>
      )}

      {/* SEAT MAP CONTAINER (Bus Sleeper vs Opera/Theatre vs Concert Arena) */}
      <div className="mb-12">
        {event?.category === 'BUS' ? (
          <BusSeatMap
            seats={seats}
            selectedSeatId={selectedSeatId}
            onSeatClick={handleSeatClick}
            disabled={isLoading}
            busMeta={event.meta}
          />
        ) : event?.category === 'THEATRE' ? (
          <TheatreSeatMap
            seats={seats}
            selectedSeatId={selectedSeatId}
            onSeatClick={handleSeatClick}
            disabled={isLoading}
          />
        ) : (
          <SeatMap
            seats={seats}
            selectedSeatId={selectedSeatId}
            onSeatClick={handleSeatClick}
            disabled={isLoading}
          />
        )}
      </div>

      {/* STICKY BOTTOM VIP HOLD PASS DOCK */}
      {activeHold && (
        <div className="fixed bottom-6 left-0 right-0 z-40 px-4 sm:px-6 max-w-4xl mx-auto animate-fade-in-up">
          <div className="rounded-3xl glass-panel-elevated p-4 sm:p-5 border-2 border-amber-500/50 bg-dark-950/95 backdrop-blur-2xl shadow-[0_0_40px_rgba(245,158,11,0.3)] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-600/30 to-amber-400/20 border-2 border-amber-400/60 flex items-center justify-center text-amber-300 font-black text-base shadow-inner">
                {activeHold.rowNumber}{event?.category === 'BUS' ? `-${activeHold.seatNumber}` : activeHold.seatNumber.toString().padStart(2, '0')}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-black text-white">
                    {event?.category === 'BUS' ? (
                      <>
                        Berth {activeHold.rowNumber} (
                        {activeHold.seatNumber === 3
                          ? 'Single Sleeper'
                          : activeHold.seatNumber === 1
                          ? 'Window'
                          : 'Aisle'}
                        )
                      </>
                    ) : (
                      <>Seat {activeHold.rowNumber}{activeHold.seatNumber.toString().padStart(2, '0')}</>
                    )}
                  </span>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold uppercase tracking-wider border border-amber-500/30">
                    {activeHold.section} {event?.category === 'BUS' ? 'Deck' : 'Section'}
                  </span>
                </div>
                <div className="text-xs text-slate-300 mt-0.5 font-mono">
                  Price: <strong className="text-emerald-400 font-bold">₹{activeHold.price.toLocaleString()}</strong>
                  <span className="text-slate-500 text-[10px] ml-1.5">(Inclusive of all taxes)</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <TimerBadge expiresAt={activeHold.expiresAt} />

              <button
                type="button"
                onClick={handleCancelHold}
                className="px-3.5 py-2.5 rounded-xl bg-dark-800 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-300 text-xs font-bold transition-all flex items-center gap-1.5"
                title="Cancel this temporary hold"
              >
                <X className="w-3.5 h-3.5" />
                <span>Release</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 via-sky-400 to-brand-400 hover:brightness-110 text-slate-950 text-xs font-black shadow-[0_0_25px_rgba(56,189,248,0.6)] transition-all flex items-center gap-2 active:scale-95"
              >
                <span>Checkout Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </div>
  );
};
