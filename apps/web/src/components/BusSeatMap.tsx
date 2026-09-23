import React, { useState, useMemo } from 'react';
import { SeatDto, SeatStatus, SeatSection } from '@flash-reserve/shared-types';
import { Lock, CheckCircle2, Moon, Sparkles, Navigation, ShieldCheck, ArrowRight, Eye } from 'lucide-react';

interface BusSeatMapProps {
  seats: SeatDto[];
  selectedSeatId: string | null;
  onSeatClick: (seat: SeatDto) => void;
  disabled?: boolean;
  busMeta?: any;
}

export const BusSeatMap: React.FC<BusSeatMapProps> = ({
  seats,
  selectedSeatId,
  onSeatClick,
  disabled = false,
  busMeta,
}) => {
  const [activeDeck, setActiveDeck] = useState<'BOTH' | 'LOWER' | 'UPPER'>('BOTH');
  const [hoveredSeat, setHoveredSeat] = useState<SeatDto | null>(null);

  // Group seats by deck: Lower (L) vs Upper (U)
  const { lowerDeckRows, upperDeckRows, stats } = useMemo(() => {
    const lower: Record<string, SeatDto[]> = {};
    const upper: Record<string, SeatDto[]> = {};

    let totalAvailable = 0;
    let lowerAvailable = 0;
    let upperAvailable = 0;

    seats.forEach((seat) => {
      const isAvailable = seat.status === SeatStatus.AVAILABLE;
      if (isAvailable) totalAvailable++;

      if (seat.rowNumber.startsWith('L')) {
        if (!lower[seat.rowNumber]) lower[seat.rowNumber] = [];
        lower[seat.rowNumber].push(seat);
        if (isAvailable) lowerAvailable++;
      } else if (seat.rowNumber.startsWith('U')) {
        if (!upper[seat.rowNumber]) upper[seat.rowNumber] = [];
        upper[seat.rowNumber].push(seat);
        if (isAvailable) upperAvailable++;
      }
    });

    // Sort berths by seatNumber (1 = Left Window, 2 = Left Aisle, 3 = Right Single)
    Object.values(lower).forEach((arr) => arr.sort((a, b) => a.seatNumber - b.seatNumber));
    Object.values(upper).forEach((arr) => arr.sort((a, b) => a.seatNumber - b.seatNumber));

    return {
      lowerDeckRows: lower,
      upperDeckRows: upper,
      stats: {
        totalSeats: seats.length,
        totalAvailable,
        lowerAvailable,
        upperAvailable,
      },
    };
  }, [seats]);

  const getBerthStyle = (seat: SeatDto) => {
    const isSelected = selectedSeatId === seat.id;

    if (isSelected) {
      return 'bg-cyan-400 border-white text-slate-950 font-black ring-4 ring-cyan-400/80 shadow-[0_0_25px_rgba(6,182,212,1)] scale-105 z-20 animate-pulse';
    }

    if (seat.status === SeatStatus.CONFIRMED) {
      return 'bg-slate-800/80 border-slate-700/40 text-slate-500 opacity-40 cursor-not-allowed';
    }

    if (seat.status === SeatStatus.HELD) {
      if (seat.isHeldByMe) {
        return 'bg-amber-500 border-amber-300 text-amber-950 font-black shadow-[0_0_20px_rgba(245,158,11,0.9)] animate-pulse cursor-pointer hover:scale-105 z-10';
      }
      return 'bg-rose-950/80 border-rose-600/70 text-rose-300 opacity-70 cursor-not-allowed';
    }

    // Available state
    if (seat.seatNumber === 3) {
      // Single Sleeper Berth (Premium)
      return 'bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 border-emerald-400/80 text-white hover:scale-105 hover:shadow-[0_0_15px_rgba(16,185,129,0.85)] cursor-pointer';
    }

    return 'bg-emerald-700 hover:bg-emerald-500 border-emerald-500/70 text-white hover:scale-105 hover:shadow-[0_0_15px_rgba(16,185,129,0.85)] cursor-pointer';
  };

  const getBerthLabel = (seat: SeatDto) => {
    if (seat.seatNumber === 3) return 'Single Sleeper';
    if (seat.seatNumber === 1) return 'Window Berth';
    return 'Aisle Berth';
  };

  const renderDeck = (deckTitle: string, rows: Record<string, SeatDto[]>, deckType: 'LOWER' | 'UPPER') => {
    const rowKeys = Object.keys(rows).sort();
    if (rowKeys.length === 0) return null;

    return (
      <div className="flex-1 min-w-[320px] max-w-[420px] mx-auto">
        {/* Deck Header */}
        <div className="flex items-center justify-between mb-3 px-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-200">
              {deckTitle}
            </h4>
          </div>
          <span className="text-[11px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
            {deckType === 'LOWER' ? stats.lowerAvailable : stats.upperAvailable} Berths Available
          </span>
        </div>

        {/* Bus Body Frame */}
        <div className="relative rounded-3xl p-4 sm:p-5 bg-gradient-to-b from-dark-900 via-dark-850 to-dark-900 border-2 border-slate-700/80 shadow-2xl overflow-hidden">
          {/* Top Windshield / Front Indicator */}
          <div className="mb-4 pb-3 border-b border-slate-800 flex items-center justify-between text-slate-400 px-2">
            <div className="flex items-center gap-2">
              <span className="text-base">🛞</span>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Driver Cabin (Front)
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono text-cyan-400/80 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/40">
              <Navigation className="w-3 h-3 rotate-45" />
              <span>Way Forward</span>
            </div>
          </div>

          {/* 2 + 1 Berth Rows */}
          <div className="space-y-3">
            {rowKeys.map((rowKey) => {
              const rowSeats = rows[rowKey];
              const leftWindow = rowSeats.find((s) => s.seatNumber === 1);
              const leftAisle = rowSeats.find((s) => s.seatNumber === 2);
              const rightSingle = rowSeats.find((s) => s.seatNumber === 3);

              const renderBerthButton = (seat?: SeatDto, isSingle: boolean = false) => {
                if (!seat) return <div className="w-full h-16 rounded-xl border border-dashed border-slate-800" />;

                const isClickable =
                  !disabled &&
                  (seat.status === SeatStatus.AVAILABLE ||
                    (seat.status === SeatStatus.HELD && seat.isHeldByMe));

                return (
                  <button
                    type="button"
                    onClick={() => isClickable && onSeatClick(seat)}
                    onMouseEnter={() => setHoveredSeat(seat)}
                    onMouseLeave={() => setHoveredSeat(null)}
                    disabled={!isClickable}
                    className={`relative w-full h-16 rounded-xl border flex flex-col justify-between p-1.5 transition-all select-none ${getBerthStyle(
                      seat
                    )}`}
                  >
                    {/* Pillow / Headrest indicator */}
                    <div className="w-full h-2 rounded-sm bg-white/20 border-b border-white/10 flex items-center justify-center">
                      <div className="w-4 h-1 rounded-full bg-white/30" />
                    </div>

                    {/* Berth Details */}
                    <div className="text-center my-auto">
                      <div className="font-extrabold text-xs tracking-tight">
                        {seat.rowNumber}-{seat.seatNumber}
                      </div>
                      <div className="text-[9px] font-mono font-bold opacity-90">
                        ₹{seat.basePrice.toLocaleString()}
                      </div>
                    </div>

                    {/* Status badge / icon */}
                    <div className="flex items-center justify-between text-[8px] font-bold uppercase tracking-wider px-0.5">
                      <span className="truncate">{isSingle ? 'Single' : seat.seatNumber === 1 ? 'Win' : 'Aisle'}</span>
                      {seat.status === SeatStatus.CONFIRMED && <Lock className="w-2.5 h-2.5 opacity-70" />}
                      {seat.status === SeatStatus.HELD && seat.isHeldByMe && (
                        <CheckCircle2 className="w-3 h-3 text-amber-950" />
                      )}
                    </div>
                  </button>
                );
              };

              return (
                <div key={rowKey} className="flex items-center gap-2">
                  {/* Left Side: Double Berth (Window + Aisle) */}
                  <div className="grid grid-cols-2 gap-1.5 flex-[2]">
                    {renderBerthButton(leftWindow, false)}
                    {renderBerthButton(leftAisle, false)}
                  </div>

                  {/* Center Gangway / Walking Aisle */}
                  <div className="w-7 h-16 flex flex-col items-center justify-center select-none opacity-40">
                    <div className="h-full w-0.5 border-r border-dashed border-slate-600" />
                    <span className="text-[8px] font-mono font-bold uppercase tracking-widest -rotate-90 my-auto text-slate-400">
                      AISLE
                    </span>
                    <div className="h-full w-0.5 border-r border-dashed border-slate-600" />
                  </div>

                  {/* Right Side: Single Sleeper Berth */}
                  <div className="flex-1">
                    {renderBerthButton(rightSingle, true)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Rear Bus Indicator */}
          <div className="mt-4 pt-3 border-t border-slate-800 text-center text-[10px] font-mono text-slate-500 uppercase tracking-widest">
            Back of Bus • Emergency Exit
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full select-none">
      {/* BUS METADATA & ROUTE STRIP */}
      {busMeta && (
        <div className="mb-6 p-4 sm:p-5 rounded-2xl glass-panel border border-cyan-500/20 bg-gradient-to-r from-dark-900 via-dark-850 to-dark-900 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                {busMeta.operator || 'Luxury Multi-Axle Travels'}
              </span>
              <h3 className="text-lg font-bold text-white mt-1.5 flex items-center gap-2">
                <span>{busMeta.origin || 'Origin'}</span>
                <ArrowRight className="w-4 h-4 text-cyan-400" />
                <span>{busMeta.destination || 'Destination'}</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">
                {busMeta.busType || 'Volvo Multi-Axle 9600 AC Sleeper (2+1)'} • {busMeta.duration || 'Overnight'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="p-2 rounded-xl bg-dark-800 border border-slate-700/80 text-left">
                <span className="text-[10px] text-slate-400 block">Departure</span>
                <span className="font-bold text-slate-100">{busMeta.departureTime || '09:30 PM'}</span>
              </div>
              <div className="p-2 rounded-xl bg-dark-800 border border-slate-700/80 text-left">
                <span className="text-[10px] text-slate-400 block">Arrival</span>
                <span className="font-bold text-slate-100">{busMeta.arrivalTime || '06:30 AM'}</span>
              </div>
            </div>
          </div>

          {/* Amenities Strip */}
          {busMeta.amenities && Array.isArray(busMeta.amenities) && (
            <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-400 font-semibold">Included Amenities:</span>
              {busMeta.amenities.map((item: string, idx: number) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-md bg-dark-800/80 border border-slate-700/60 text-slate-300 text-[10px]"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DECK TOGGLE SWITCH */}
      <div className="flex items-center justify-between mb-6 p-2 rounded-2xl glass-panel border border-slate-800 max-w-md mx-auto">
        <span className="text-xs font-bold text-slate-300 pl-3">Deck View:</span>
        <div className="flex items-center gap-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveDeck('BOTH')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeDeck === 'BOTH'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Both Decks (Side-by-Side)
          </button>
          <button
            type="button"
            onClick={() => setActiveDeck('LOWER')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeDeck === 'LOWER'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Lower Deck
          </button>
          <button
            type="button"
            onClick={() => setActiveDeck('UPPER')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeDeck === 'UPPER'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Upper Deck
          </button>
        </div>
      </div>

      {/* PERSISTENT BERTH INSPECTOR (Zero Layout Shift - Prevents Screen Shaking) */}
      <div className="mb-6 max-w-md mx-auto h-[72px]">
        {hoveredSeat ? (
          <div className="h-full p-3 rounded-2xl glass-panel border border-cyan-400/50 shadow-2xl flex items-center justify-between gap-4 bg-dark-950/95 backdrop-blur-xl animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 flex items-center justify-center font-black text-sm shrink-0">
                {hoveredSeat.rowNumber}-{hoveredSeat.seatNumber}
              </div>
              <div className="overflow-hidden">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white truncate">
                    Berth {hoveredSeat.rowNumber}-{hoveredSeat.seatNumber}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold shrink-0">
                    {getBerthLabel(hoveredSeat)}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Fare: <strong className="text-emerald-400 font-mono">₹{hoveredSeat.basePrice.toLocaleString()}</strong>
                </div>
              </div>
            </div>

            <div className="shrink-0">
              {hoveredSeat.status === SeatStatus.AVAILABLE && (
                <span className="px-3 py-1 rounded-xl text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Select Berth (10m Hold)
                </span>
              )}
              {hoveredSeat.status === SeatStatus.HELD && (
                <span className="px-3 py-1 rounded-xl text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {hoveredSeat.isHeldByMe ? 'Held by You' : 'Reserved'}
                </span>
              )}
              {hoveredSeat.status === SeatStatus.CONFIRMED && (
                <span className="px-3 py-1 rounded-xl text-[11px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                  Booked
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full px-4 rounded-2xl border border-dashed border-slate-800 bg-dark-900/30 flex items-center justify-center gap-2 text-xs text-slate-500 select-none">
            <Eye className="w-3.5 h-3.5 text-slate-500" />
            <span>Hover over any berth to inspect position, fare & availability</span>
          </div>
        )}
      </div>

      {/* DECKS CONTAINER */}
      <div className="flex flex-wrap items-start justify-center gap-8">
        {(activeDeck === 'BOTH' || activeDeck === 'LOWER') &&
          renderDeck('Lower Deck (Berths L1–L6)', lowerDeckRows, 'LOWER')}

        {(activeDeck === 'BOTH' || activeDeck === 'UPPER') &&
          renderDeck('Upper Deck (Berths U1–U6)', upperDeckRows, 'UPPER')}
      </div>
    </div>
  );
};
