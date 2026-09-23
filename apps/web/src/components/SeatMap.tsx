import React, { useMemo, useState } from 'react';
import { SeatDto, SeatStatus, SeatSection } from '@flash-reserve/shared-types';
import { Sparkles, Shield, Users, CheckCircle2, Lock, Filter, Music, Eye } from 'lucide-react';

interface SeatMapProps {
  seats: SeatDto[];
  selectedSeatId: string | null;
  onSeatClick: (seat: SeatDto) => void;
  disabled?: boolean;
}

export const SeatMap: React.FC<SeatMapProps> = ({
  seats,
  selectedSeatId,
  onSeatClick,
  disabled = false,
}) => {
  const [sectionFilter, setSectionFilter] = useState<'ALL' | 'VIP' | 'PREMIUM' | 'GENERAL' | 'AVAILABLE_ONLY'>('ALL');
  const [hoveredSeat, setHoveredSeat] = useState<SeatDto | null>(null);

  // Group seats by Section and then by Row Number
  const { vipRows, premiumRows, generalRows, counts } = useMemo(() => {
    const vip: Record<string, SeatDto[]> = {};
    const premium: Record<string, SeatDto[]> = {};
    const general: Record<string, SeatDto[]> = {};

    let totalAvailable = 0;
    let vipAvail = 0;
    let premAvail = 0;
    let genAvail = 0;

    seats.forEach((seat) => {
      const section = seat.section;
      const row = seat.rowNumber;
      const isAvail = seat.status === SeatStatus.AVAILABLE;

      if (isAvail) totalAvailable++;

      if (section === SeatSection.VIP) {
        if (!vip[row]) vip[row] = [];
        vip[row].push(seat);
        if (isAvail) vipAvail++;
      } else if (section === SeatSection.PREMIUM) {
        if (!premium[row]) premium[row] = [];
        premium[row].push(seat);
        if (isAvail) premAvail++;
      } else {
        if (!general[row]) general[row] = [];
        general[row].push(seat);
        if (isAvail) genAvail++;
      }
    });

    // Ensure seats in rows are sorted 1-20
    Object.values(vip).forEach((arr) => arr.sort((a, b) => a.seatNumber - b.seatNumber));
    Object.values(premium).forEach((arr) => arr.sort((a, b) => a.seatNumber - b.seatNumber));
    Object.values(general).forEach((arr) => arr.sort((a, b) => a.seatNumber - b.seatNumber));

    return {
      vipRows: vip,
      premiumRows: premium,
      generalRows: general,
      counts: { totalAvailable, vipAvail, premAvail, genAvail, totalSeats: seats.length },
    };
  }, [seats]);

  const getSeatStyle = (seat: SeatDto) => {
    const isSelected = selectedSeatId === seat.id;

    if (isSelected) {
      return 'bg-cyan-400 border-white text-slate-950 font-black ring-4 ring-cyan-400/80 shadow-[0_0_20px_rgba(6,182,212,1)] scale-110 z-20 animate-pulse';
    }

    if (seat.status === SeatStatus.CONFIRMED) {
      return 'bg-slate-800/80 border-slate-700/40 text-slate-500 opacity-40 cursor-not-allowed';
    }

    if (seat.status === SeatStatus.HELD) {
      if (seat.isHeldByMe) {
        return 'bg-amber-500 border-amber-300 text-amber-950 font-black shadow-[0_0_18px_rgba(245,158,11,0.85)] animate-pulse cursor-pointer hover:scale-110 z-10';
      }
      return 'bg-rose-900/85 border-rose-600/70 text-rose-300 opacity-70 cursor-not-allowed';
    }

    // Filter dimming if searching for specific sections
    if (sectionFilter === 'AVAILABLE_ONLY' && seat.status !== SeatStatus.AVAILABLE) {
      return 'opacity-15 bg-slate-800 border-slate-700 text-slate-600 cursor-not-allowed';
    }

    // Available state
    return 'bg-emerald-600 hover:bg-emerald-400 border-emerald-400/70 text-white hover:border-white hover:ring-2 hover:ring-emerald-400/50 hover:brightness-125 hover:shadow-[0_0_15px_rgba(16,185,129,0.85)] transition-colors cursor-pointer shadow-sm';
  };

  const renderSection = (
    sectionKey: 'VIP' | 'PREMIUM' | 'GENERAL',
    title: string,
    icon: React.ReactNode,
    rows: Record<string, SeatDto[]>,
    price: string,
    badgeColor: string
  ) => {
    if (sectionFilter !== 'ALL' && sectionFilter !== 'AVAILABLE_ONLY' && sectionFilter !== sectionKey) {
      return null;
    }

    const rowKeys = Object.keys(rows);
    if (rowKeys.length === 0) return null;

    return (
      <div className="mb-8 last:mb-0 transition-all duration-300">
        <div className="flex items-center justify-between mb-3 px-3">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-dark-800 border border-slate-700 text-white">
              {icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black tracking-wider uppercase text-slate-100">{title}</h4>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${badgeColor}`}>
                  {price}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">
                Rows {rowKeys[0]}–{rowKeys[rowKeys.length - 1]} • {rowKeys.length * 20} Seats
              </span>
            </div>
          </div>
        </div>

        <div className="glass-panel p-4 sm:p-6 rounded-3xl border border-slate-700/60 overflow-x-auto shadow-2xl">
          <div className="min-w-[660px] max-w-4xl mx-auto flex flex-col gap-2">
            {rowKeys.map((rowKey) => (
              <div key={rowKey} className="flex items-center gap-2.5 justify-center">
                <span className="w-8 text-xs font-mono font-bold text-slate-400 text-center select-none bg-dark-900/60 py-1 rounded shrink-0">
                  {rowKey}
                </span>
                <div className="grid grid-cols-20 gap-1.5 flex-1 max-w-3xl">
                  {rows[rowKey].map((seat) => {
                    const isClickable =
                      !disabled &&
                      (seat.status === SeatStatus.AVAILABLE ||
                        (seat.status === SeatStatus.HELD && seat.isHeldByMe));

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        onClick={() => isClickable && onSeatClick(seat)}
                        onMouseEnter={() => setHoveredSeat(seat)}
                        onMouseLeave={() => setHoveredSeat(null)}
                        disabled={!isClickable}
                        className={`w-full aspect-square rounded-[6px] border text-[9px] sm:text-[10px] flex items-center justify-center transition-all duration-150 relative select-none ${getSeatStyle(
                          seat
                        )}`}
                      >
                        <span className="truncate font-semibold">{seat.seatNumber}</span>

                        {/* Micro-status indicator */}
                        {seat.status === SeatStatus.CONFIRMED && (
                          <Lock className="w-2.5 h-2.5 text-slate-400 absolute" />
                        )}
                        {seat.status === SeatStatus.HELD && seat.isHeldByMe && (
                          <CheckCircle2 className="w-3 h-3 text-amber-950 absolute" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <span className="w-8 text-xs font-mono font-bold text-slate-400 text-center select-none bg-dark-900/60 py-1 rounded shrink-0">
                  {rowKey}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full select-none relative">
      {/* SECTION FILTER CONTROLS */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 p-3 rounded-2xl glass-panel border border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Filter className="w-3.5 h-3.5 text-brand-400" />
          <span className="font-bold text-slate-300">Quick Filter:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <button
            onClick={() => setSectionFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              sectionFilter === 'ALL'
                ? 'bg-brand-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(56,189,248,0.4)]'
                : 'bg-dark-800 text-slate-300 hover:text-white'
            }`}
          >
            All 600 Seats
          </button>
          <button
            onClick={() => setSectionFilter('VIP')}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
              sectionFilter === 'VIP'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                : 'bg-dark-800 text-amber-300 hover:bg-amber-500/10'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>VIP Front ({counts.vipAvail} left)</span>
          </button>
          <button
            onClick={() => setSectionFilter('PREMIUM')}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
              sectionFilter === 'PREMIUM'
                ? 'bg-sky-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(56,189,248,0.4)]'
                : 'bg-dark-800 text-sky-300 hover:bg-sky-500/10'
            }`}
          >
            <Shield className="w-3 h-3" />
            <span>Premium Center ({counts.premAvail} left)</span>
          </button>
          <button
            onClick={() => setSectionFilter('GENERAL')}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
              sectionFilter === 'GENERAL'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                : 'bg-dark-800 text-emerald-300 hover:bg-emerald-500/10'
            }`}
          >
            <Users className="w-3 h-3" />
            <span>General ({counts.genAvail} left)</span>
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

      {/* STAGE VISUAL (HIGH-TECH ARENA STAGE) */}
      <div className="relative mb-12 text-center">
        {/* Overhead Spotlights */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-24 bg-brand-400/20 rounded-full blur-2xl pointer-events-none" />
        <div className="w-full max-w-3xl mx-auto h-16 rounded-t-full bg-gradient-to-b from-brand-400/40 via-sky-500/15 to-transparent border-t-2 border-brand-400/80 flex flex-col items-center justify-center relative overflow-hidden shadow-[0_-15px_40px_rgba(56,189,248,0.35)]">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-brand-400/30 to-transparent animate-flash-scan" />
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-brand-300 animate-pulse" />
            <span className="text-xs sm:text-sm font-black uppercase tracking-[0.4em] text-brand-200 drop-shadow-[0_0_16px_rgba(56,189,248,1)]">
              MAIN STAGE & AUDIO VISUALIZER
            </span>
            <Music className="w-4 h-4 text-brand-300 animate-pulse" />
          </div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mt-0.5">
            Direct Line-of-Sight • High-Fidelity Acoustics
          </div>
        </div>
      </div>

      {/* PERSISTENT SEAT INSPECTOR (Zero Layout Shift - Prevents Screen Shaking) */}
      <div className="mb-6 max-w-md mx-auto h-[72px]">
        {hoveredSeat ? (
          <div className="h-full p-3 rounded-2xl glass-panel border border-brand-400/50 shadow-2xl flex items-center justify-between gap-4 bg-dark-950/90 backdrop-blur-xl animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500/20 border border-brand-500/40 text-brand-300 flex items-center justify-center font-black text-sm shrink-0">
                {hoveredSeat.rowNumber}{hoveredSeat.seatNumber.toString().padStart(2, '0')}
              </div>
              <div className="overflow-hidden">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white truncate">
                    Seat {hoveredSeat.rowNumber}{hoveredSeat.seatNumber.toString().padStart(2, '0')}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 font-bold uppercase shrink-0">
                    {hoveredSeat.section}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Price: <strong className="text-emerald-400 font-mono">₹{hoveredSeat.basePrice.toLocaleString()}</strong>
                </div>
              </div>
            </div>

            <div className="shrink-0">
              {hoveredSeat.status === SeatStatus.AVAILABLE && (
                <span className="px-3 py-1 rounded-xl text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Click to Hold 10m
                </span>
              )}
              {hoveredSeat.status === SeatStatus.HELD && (
                <span className="px-3 py-1 rounded-xl text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {hoveredSeat.isHeldByMe ? 'Held by You' : 'Held by Another'}
                </span>
              )}
              {hoveredSeat.status === SeatStatus.CONFIRMED && (
                <span className="px-3 py-1 rounded-xl text-[11px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                  Permanently Sold
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full px-4 rounded-2xl border border-dashed border-slate-800 bg-dark-900/30 flex items-center justify-center gap-2 text-xs text-slate-500 select-none">
            <Eye className="w-3.5 h-3.5 text-slate-500" />
            <span>Hover over any seat to inspect section, pricing & hold status</span>
          </div>
        )}
      </div>

      {/* SECTIONS */}
      {renderSection(
        'VIP',
        'VIP Front Tier',
        <Sparkles className="w-4 h-4 text-amber-400" />,
        vipRows,
        '₹5,000',
        'bg-amber-500/20 text-amber-300 border border-amber-500/30'
      )}

      {renderSection(
        'PREMIUM',
        'Premium Center Tier',
        <Shield className="w-4 h-4 text-sky-400" />,
        premiumRows,
        '₹3,000',
        'bg-sky-500/20 text-sky-300 border border-sky-500/30'
      )}

      {renderSection(
        'GENERAL',
        'General Elevated Tier',
        <Users className="w-4 h-4 text-emerald-400" />,
        generalRows,
        '₹1,500',
        'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
      )}
    </div>
  );
};
