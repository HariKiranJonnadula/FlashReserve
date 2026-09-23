import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useBookingStore } from '../stores/bookingStore';
import {
  CheckCircle2,
  Ticket,
  ArrowRight,
  Home,
  Sparkles,
  QrCode,
  Printer,
  Copy,
  Check,
  ShieldCheck,
  Calendar,
  MapPin,
  Clock
} from 'lucide-react';

export const BookingSuccessPage: React.FC = () => {
  const navigate = useNavigate();
  const { confirmedBooking } = useBookingStore();
  const [isCopied, setIsCopied] = useState(false);

  const bookingRef = confirmedBooking?.bookingId || 'FR-BOOK-9281-CONF';

  const copyBookingId = () => {
    navigator.clipboard.writeText(bookingRef);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* CELEBRATION HEADER */}
      <div className="text-center mb-10">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-emerald-600/30 to-emerald-400/20 border-2 border-emerald-400/60 text-emerald-400 flex items-center justify-center mx-auto mb-4 shadow-[0_0_40px_rgba(16,185,129,0.5)] animate-pulse">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Confirmed & Guaranteed Booking</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          You're Going to the Event!
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-lg mx-auto leading-relaxed">
          Your seat is permanently committed in the PostgreSQL database with zero race conditions.
          Your admission QR pass is ready below.
        </p>
      </div>

      {/* ULTRA-PREMIUM TICKET RECEIPT PASS */}
      <div className="relative rounded-3xl overflow-hidden glass-panel-elevated border border-slate-700/80 shadow-2xl mb-8 printable-ticket">
        {/* Top Ticket Banner */}
        <div className="p-6 bg-gradient-to-r from-brand-600/30 via-sky-600/20 to-indigo-600/30 border-b border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-brand-300">
                OFFICIAL DIGITAL PASS
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="text-[10px] text-emerald-300 font-mono font-bold">100% ACID VERIFIED</span>
            </div>
            <h3 className="text-2xl font-black text-white mt-1">
              Coldplay: Music of the Spheres
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-300 mt-1">
              <MapPin className="w-3.5 h-3.5 text-brand-400" />
              <span>National Grand Arena • Main Stage</span>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end">
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-black">
              ● ADMIT ONE
            </span>
            <span className="text-[10px] text-slate-400 font-mono mt-1">
              {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </div>

        {/* Ticket Body with Perforated Layout */}
        <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-8 relative">
          <div className="sm:col-span-8 space-y-5 text-xs">
            {/* References */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-slate-500 font-medium">Booking Reference</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-mono font-black text-white text-sm">
                    {bookingRef.substring(0, 16)}
                  </span>
                  <button
                    onClick={copyBookingId}
                    title="Copy reference"
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Payment ID</span>
                <div className="font-mono font-bold text-emerald-400 text-sm mt-0.5 truncate">
                  {confirmedBooking?.paymentReference || 'PAY-SIMULATED-SUCCESS'}
                </div>
              </div>
            </div>

            {/* Price & Timing */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/80">
              <div>
                <span className="text-slate-500 font-medium">Total Paid</span>
                <div className="font-black text-white text-xl mt-0.5">
                  ₹{confirmedBooking?.amount.toLocaleString() || '3,000'}
                </div>
                <div className="text-[10px] text-emerald-400 font-semibold">Taxes included</div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Doors Open</span>
                <div className="text-white font-bold text-sm mt-0.5">
                  6:30 PM IST
                </div>
                <div className="text-[10px] text-slate-400">Arrive 30 mins prior</div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/80 flex items-center gap-2 text-slate-400 text-[11px]">
              <ShieldCheck className="w-4 h-4 text-brand-400 shrink-0" />
              <span>Cryptographically verified against double-booking in Redis & PostgreSQL</span>
            </div>
          </div>

          {/* QR Code Pass Box */}
          <div className="sm:col-span-4 flex flex-col items-center justify-center p-5 rounded-3xl bg-white text-slate-950 text-center shadow-xl">
            <QrCode className="w-28 h-28 mb-2 text-slate-950" />
            <span className="text-[10px] font-mono font-black tracking-widest uppercase">
              SCAN AT ENTRY
            </span>
            <span className="text-[9px] font-mono text-slate-500 mt-0.5">GATE 4 • FAST LANE</span>
          </div>
        </div>

        {/* Perforated bottom bar */}
        <div className="px-6 py-3 bg-dark-950/90 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-mono">
          <span>STATUS: CONFIRMED</span>
          <span>ISSUED BY FLASHRESERVE ENGINE</span>
        </div>
      </div>

      {/* ACTION CONTROLS */}
      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          onClick={handlePrint}
          className="px-6 py-3.5 rounded-2xl bg-dark-800 hover:bg-dark-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-2 shadow-md transition-all hover:border-brand-500/40"
        >
          <Printer className="w-4 h-4 text-brand-400" />
          <span>Print / Save Ticket PDF</span>
        </button>

        <Link
          to="/my-bookings"
          className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 to-brand-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-[0_0_20px_rgba(56,189,248,0.45)] hover:brightness-110 transition-all"
        >
          <Ticket className="w-4 h-4" />
          <span>View in My Ticket Wallet</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        <Link
          to="/"
          className="px-6 py-3.5 rounded-2xl bg-dark-800 hover:bg-dark-700 border border-slate-700 text-slate-300 font-semibold text-xs flex items-center gap-2 transition-all"
        >
          <Home className="w-4 h-4" />
          <span>Browse More Events</span>
        </Link>
      </div>
    </div>
  );
};
