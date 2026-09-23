import React, { useMemo, useState } from 'react';
import { SeatDto, SeatStatus, SeatSection } from '@flash-reserve/shared-types';
import {
  Sparkles,
  Crown,
  Shield,
  Users,
  CheckCircle2,
  Lock,
  Filter,
  Theater,
  Wine,
  Eye,
  Info,
} from 'lucide-react';

interface TheatreSeatMapProps {
  seats: SeatDto[];
  selectedSeatId: string | null;
  onSeatClick: (seat: SeatDto) => void;
  disabled?: boolean;
}

export const TheatreSeatMap: React.FC<TheatreSeatMapProps> = ({
  seats,
  selectedSeatId,
  onSeatClick,
  disabled = false,
}) => {
  const [sectionFilter, setSectionFilter] = useState<'ALL' | 'VIP' | 'PREMIUM' | 'GENERAL' | 'AVAILABLE_ONLY'>('ALL');
  const [hoveredSeat, setHoveredSeat] = useState<SeatDto | null>(null);

  // Group seats by Section and then by Row Number
  const { boxRows, orchRows, balcRows, counts } = useMemo(() => {
    const box: Record<string, SeatDto[]> = {};
    const orch: Record<string, SeatDto[]> = {};
    const balc: Record<string, SeatDto[]> = {};

    let totalAvailable = 0;
    let boxAvail = 0;
    let orchAvail = 0;
    let balcAvail = 0;

    seats.forEach((seat) => {
      const row = seat.rowNumber;
      const isAvail = seat.status === SeatStatus.AVAILABLE;

      if (isAvail) totalAvailable++;

      if (row.startsWith('BOX')) {
        if (!box[row]) box[row] = [];
        box[row].push(seat);
        if (isAvail) boxAvail++;
      } else if (row.startsWith('ORCH')) {
        if (!orch[row]) orch[row] = [];
        orch[row].push(seat);
        if (isAvail) orchAvail++;
      } else {
        if (!balc[row]) balc[row] = [];
        balc[row].push(seat);
        if (isAvail) balcAvail++;
      }
    });

    // Sort seats in rows 1-20
    Object.values(box).forEach((arr) => arr.sort((a, b) => a.seatNumber - b.seatNumber));
    Object.values(orch).forEach((arr) => arr.sort((a, b) => a.seatNumber - b.seatNumber));
    Object.values(balc).forEach((arr) => arr.sort((a, b) => a.seatNumber - b.seatNumber));

    return {
      boxRows: box,
      orchRows: orch,
      balcRows: balc,
      counts: {
        totalAvailable,
        boxAvail,
        orchAvail,
        balcAvail,
        totalSeats: seats.length,
      },
    };
  }, [seats]);

  const getSeatStyle = (seat: SeatDto) => {
    const isSelected = selectedSeatId === seat.id;

    if (isSelected) {
      return 'bg-amber-400 border-white text-slate-950 font-black ring-4 ring-amber-400/80 shadow-[0_0_18px_rgba(251,191,36,0.95)] scale-110 z-20 animate-pulse';
    }

    if (seat.status === SeatStatus.CONFIRMED) {
      return 'bg-slate-900/90 border-slate-800 text-slate-600 opacity-40 cursor-not-allowed';
    }

    if (seat.status === SeatStatus.HELD) {
      if (seat.isHeldByMe) {
        return 'bg-amber-500 border-amber-300 text-amber-950 font-black shadow-[0_0_16px_rgba(245,158,11,0.9)] animate-pulse cursor-pointer hover:scale-110 z-10';
      }
      return 'bg-rose-950/90 border-rose-800/80 text-rose-400/70 opacity-60 cursor-not-allowed';
    }

    // Filter dimming
    if (sectionFilter === 'AVAILABLE_ONLY' && seat.status !== SeatStatus.AVAILABLE) {
      return 'opacity-15 bg-slate-900 border-slate-800 text-slate-700 cursor-not-allowed';
    }

    // Available state based on section
    if (seat.section === SeatSection.VIP) {
      return 'bg-amber-500/20 hover:bg-amber-400 border-amber-500/50 text-amber-300 hover:text-slate-950 hover:border-white hover:ring-2 hover:ring-amber-400/50 hover:shadow-[0_0_14px_rgba(245,158,11,0.8)] transition-colors cursor-pointer';
    }
    if (seat.section === SeatSection.PREMIUM) {
      return 'bg-rose-500/20 hover:bg-rose-400 border-rose-500/50 text-rose-300 hover:text-slate-950 hover:border-white hover:ring-2 hover:ring-rose-400/50 hover:shadow-[0_0_14px_rgba(244,63,94,0.8)] transition-colors cursor-pointer';
    }
    return 'bg-emerald-500/20 hover:bg-emerald-400 border-emerald-500/50 text-emerald-300 hover:text-slate-950 hover:border-white hover:ring-2 hover:ring-emerald-400/50 hover:shadow-[0_0_14px_rgba(16,185,129,0.8)] transition-colors cursor-pointer';
  };

  const getViewPerspective = (seat: SeatDto) => {
    if (seat.rowNumber.startsWith('BOX')) {
      return 'Royal Private Box • Elevated panoramic angle overlooking stage & chandelier';
    }
    if (seat.rowNumber.startsWith('ORCH')) {
      return 'Orchestra Stalls • Prime eye-level acoustics & direct view of stage actors';
    }
    return 'Royal Balcony • Grand auditorium elevation with sweeping proscenium view';
  };

  // Render a compact single seat button
  const renderSeatButton = (seat: SeatDto) => {
    const isClickable =
      !disabled &&
      (seat.status === SeatStatus.AVAILABLE || (seat.status === SeatStatus.HELD && seat.isHeldByMe));

    return (
      <button
        key={seat.id}
        type="button"
        onClick={() => isClickable && onSeatClick(seat)}
        onMouseEnter={() => setHoveredSeat(seat)}
        onMouseLeave={() => setHoveredSeat(null)}
        disabled={!isClickable}
        title={`${seat.rowNumber}-${seat.seatNumber} • ₹${seat.basePrice.toLocaleString()} (${seat.status})`}
        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-t-lg rounded-b-sm border text-[10px] font-mono font-bold flex items-center justify-center transition-all duration-150 relative select-none ${getSeatStyle(
          seat
        )}`}
      >
        <span>{seat.seatNumber}</span>

        {/* Micro-status indicators */}
        {seat.status === SeatStatus.CONFIRMED && (
          <Lock className="w-2.5 h-2.5 text-slate-500 absolute" />
        )}
        {seat.status === SeatStatus.HELD && seat.isHeldByMe && (
          <CheckCircle2 className="w-3 h-3 text-amber-950 absolute" />
        )}
      </button>
    );
  };

  // Render a row split into Left Wing (1-10) and Right Wing (11-20) with central aisle
  const renderRow = (rowKey: string, rowSeats: SeatDto[]) => {
    const leftWing = rowSeats.filter((s) => s.seatNumber <= 10);
    const rightWing = rowSeats.filter((s) => s.seatNumber > 10);

    return (
      <div key={rowKey} className="flex items-center justify-center gap-2 sm:gap-3 py-1">
        {/* Row Label (Left) */}
        <span className="w-14 sm:w-16 text-[11px] font-mono font-bold text-amber-300/80 text-right shrink-0 select-none">
          {rowKey}
        </span>

        {/* Left Wing (Seats 1-10) */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {leftWing.map(renderSeatButton)}
        </div>

        {/* Central Theatre Aisle */}
        <div className="w-6 sm:w-8 flex flex-col items-center justify-center shrink-0">
          <div className="h-6 w-0.5 bg-amber-500/20 rounded-full" />
        </div>

        {/* Right Wing (Seats 11-20) */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {rightWing.map(renderSeatButton)}
        </div>

        {/* Row Label (Right) */}
        <span className="w-14 sm:w-16 text-[11px] font-mono font-bold text-amber-300/80 text-left shrink-0 select-none">
          {rowKey}
        </span>
      </div>
    );
  };

  return (
    <div className="w-full select-none relative">
      {/* THEATRE QUICK FILTER CONTROLS */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 p-3 rounded-2xl glass-panel border border-amber-500/20 bg-gradient-to-r from-dark-950 via-dark-900 to-dark-950">
        <div className="flex items-center gap-2 text-xs text-amber-300/80">
          <Filter className="w-3.5 h-3.5 text-amber-400" />
          <span className="font-bold text-slate-200">Auditorium Filter:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <button
            onClick={() => setSectionFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              sectionFilter === 'ALL'
                ? 'bg-amber-400 text-slate-950 font-bold shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                : 'bg-dark-800 text-slate-300 hover:text-white'
            }`}
          >
            All 200 Seats
          </button>
          <button
            onClick={() => setSectionFilter('VIP')}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
              sectionFilter === 'VIP'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                : 'bg-dark-800 text-amber-300 hover:bg-amber-500/10'
            }`}
          >
            <Crown className="w-3 h-3 text-amber-400" />
            <span>Royal Boxes ({counts.boxAvail} left)</span>
          </button>
          <button
            onClick={() => setSectionFilter('PREMIUM')}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
              sectionFilter === 'PREMIUM'
                ? 'bg-rose-500 text-white font-bold shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                : 'bg-dark-800 text-rose-300 hover:bg-rose-500/10'
            }`}
          >
            <Theater className="w-3 h-3 text-rose-400" />
            <span>Orchestra Stalls ({counts.orchAvail} left)</span>
          </button>
          <button
            onClick={() => setSectionFilter('GENERAL')}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
              sectionFilter === 'GENERAL'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                : 'bg-dark-800 text-emerald-300 hover:bg-emerald-500/10'
            }`}
          >
            <Users className="w-3 h-3 text-emerald-400" />
            <span>Royal Balcony ({counts.balcAvail} left)</span>
          </button>
          <button
            onClick={() => setSectionFilter('AVAILABLE_ONLY')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              sectionFilter === 'AVAILABLE_ONLY'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                : 'bg-dark-800 text-cyan-300 hover:bg-cyan-500/10'
            }`}
          >
            Available Only ({counts.totalAvailable})
          </button>
        </div>
      </div>

      {/* GRAND PROSCENIUM OPERA STAGE VISUAL */}
      <div className="relative mb-10 text-center">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-28 bg-rose-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="w-full max-w-2xl mx-auto rounded-2xl bg-gradient-to-b from-rose-950/90 via-amber-950/40 to-slate-950 border-t-2 border-amber-400/80 border-x border-amber-500/30 p-5 shadow-[0_-10px_30px_rgba(245,158,11,0.15)] relative overflow-hidden">
          <div className="flex items-center justify-center gap-3 mb-1">
            <Crown className="w-4 h-4 text-amber-400" />
            <span className="text-xs sm:text-sm font-black uppercase tracking-[0.35em] text-amber-200 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]">
              ROYAL MAJESTIC OPERA STAGE
            </span>
            <Crown className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-[11px] text-amber-300/70 font-serif italic">
            "The Phantom of the Opera" • Andrew Lloyd Webber West End Gala Premiere
          </p>

          {/* Orchestra Pit Strip */}
          <div className="mt-3 pt-2.5 border-t border-amber-500/20 flex items-center justify-center gap-2 text-[10px] font-mono uppercase tracking-widest text-amber-400/80 bg-black/40 py-1 rounded-lg">
            <span>🎻</span>
            <span>Orchestra Pit & Maestro Conductor's Podium</span>
            <span>🎻</span>
          </div>
        </div>

        {/* Stage Direction Markers */}
        <div className="w-full max-w-2xl mx-auto flex items-center justify-between text-[10px] font-mono text-slate-500 px-4 mt-2">
          <span>← Stage Left (Prompt Side)</span>
          <span className="text-amber-500/60 font-bold uppercase tracking-wider">Center Aisle Walkway</span>
          <span>Stage Right (OP Side) →</span>
        </div>
      </div>

      {/* PERSISTENT AUDITORIUM SEAT INSPECTOR (Zero Layout Shift - Prevents Screen Shaking) */}
      <div className="mb-6 max-w-md mx-auto h-[72px]">
        {hoveredSeat ? (
          <div className="h-full p-3 rounded-2xl glass-panel border border-amber-400/50 shadow-2xl flex items-center justify-between gap-4 bg-dark-950/95 backdrop-blur-xl animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center font-black text-xs font-mono shrink-0">
                {hoveredSeat.rowNumber}-{hoveredSeat.seatNumber.toString().padStart(2, '0')}
              </div>
              <div className="overflow-hidden">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white truncate">
                    {hoveredSeat.rowNumber} • Seat {hoveredSeat.seatNumber}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase shrink-0">
                    {hoveredSeat.section}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Price: <strong className="text-amber-400 font-mono">₹{hoveredSeat.basePrice.toLocaleString()}</strong>
                </div>
                <div className="text-[10px] text-amber-300/80 italic mt-0.5 truncate">
                  {getViewPerspective(hoveredSeat)}
                </div>
              </div>
            </div>

            <div className="shrink-0">
              {hoveredSeat.status === SeatStatus.AVAILABLE && (
                <span className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Hold 10m
                </span>
              )}
              {hoveredSeat.status === SeatStatus.HELD && (
                <span className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {hoveredSeat.isHeldByMe ? 'Held by You' : 'Locked'}
                </span>
              )}
              {hoveredSeat.status === SeatStatus.CONFIRMED && (
                <span className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                  Sold Out
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full px-4 rounded-2xl border border-dashed border-amber-500/20 bg-dark-950/40 flex items-center justify-center gap-2 text-xs text-slate-400 select-none">
            <Eye className="w-3.5 h-3.5 text-amber-400/70" />
            <span>Hover over any seat to inspect tier acoustics, pricing & hold status</span>
          </div>
        )}
      </div>

      {/* SEATING AUDITORIUM SHELL */}
      <div className="glass-panel p-4 sm:p-8 rounded-3xl border border-amber-500/20 bg-dark-950/60 overflow-x-auto shadow-2xl">
        <div className="min-w-[620px] max-w-3xl mx-auto flex flex-col gap-6">
          {/* TIER 1: ROYAL PRIVATE BOXES */}
          {(sectionFilter === 'ALL' || sectionFilter === 'VIP' || sectionFilter === 'AVAILABLE_ONLY') &&
            Object.keys(boxRows).length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-950/20 border border-amber-500/30 relative">
                <div className="flex items-center justify-between mb-3 px-2">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-black uppercase tracking-wider text-amber-200">
                      Tier 1: Royal Private Loge Boxes
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-amber-400 font-bold">₹4,500</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      Plush VIP Velvet
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  {Object.entries(boxRows).map(([rowKey, rowSeats]) => renderRow(rowKey, rowSeats))}
                </div>
              </div>
            )}

          {/* TIER 2: ORCHESTRA STALLS (MAIN AUDITORIUM FLOOR) */}
          {(sectionFilter === 'ALL' || sectionFilter === 'PREMIUM' || sectionFilter === 'AVAILABLE_ONLY') &&
            Object.keys(orchRows).length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-rose-950/15 border border-rose-500/30 relative">
                <div className="flex items-center justify-between mb-3 px-2">
                  <div className="flex items-center gap-2">
                    <Theater className="w-4 h-4 text-rose-400" />
                    <span className="text-xs font-black uppercase tracking-wider text-rose-200">
                      Tier 2: Grand Orchestra Stalls (Center Floor)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-rose-400 font-bold">₹3,200</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
                      Direct Eye-Level Stage
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  {Object.entries(orchRows).map(([rowKey, rowSeats]) => renderRow(rowKey, rowSeats))}
                </div>
              </div>
            )}

          {/* TIER 3: ROYAL BALCONY & MEZZANINE */}
          {(sectionFilter === 'ALL' || sectionFilter === 'GENERAL' || sectionFilter === 'AVAILABLE_ONLY') &&
            Object.keys(balcRows).length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/40 border border-slate-800 relative">
                <div className="flex items-center justify-between mb-3 px-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-200">
                      Tier 3: Royal Balcony & Mezzanine (Elevated Tier)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-emerald-400 font-bold">₹1,800</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      Acoustic Sweet Spot
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  {Object.entries(balcRows).map(([rowKey, rowSeats]) => renderRow(rowKey, rowSeats))}
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};
