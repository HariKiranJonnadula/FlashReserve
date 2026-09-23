import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSeatStore } from '../stores/seatStore';
import { useBookingStore } from '../stores/bookingStore';
import { useCountdownTimer } from '../hooks/useCountdownTimer';
import {
  Zap,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  CreditCard,
  Lock,
  ArrowLeft,
  QrCode,
  Sparkles,
  Barcode,
  Smartphone,
  Building
} from 'lucide-react';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeHold, clearActiveHold } = useSeatStore();
  const { simulatePayment, confirmBooking, isProcessing } = useBookingStore();

  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { formatted, isExpired, progressPercent } = useCountdownTimer(
    activeHold?.expiresAt,
    600,
    () => {
      setErrorMessage('Your hold has expired. This seat has been released back to inventory.');
    }
  );

  if (!activeHold) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-dark-800 border border-slate-700 flex items-center justify-center text-slate-400 shadow-xl">
          <AlertTriangle className="w-10 h-10 text-amber-400" />
        </div>
        <h2 className="text-3xl font-black text-white mb-2">No Active Seat Hold</h2>
        <p className="text-xs text-slate-400 mb-8 leading-relaxed">
          You don't currently have a reserved seat. Live seats during flash drops are held for 10 minutes.
          Please select an open seat from the venue map.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 to-brand-400 text-slate-950 font-black text-xs shadow-[0_0_25px_rgba(56,189,248,0.5)] hover:brightness-110 transition-all"
        >
          Browse Flash Events
        </button>
      </div>
    );
  }

  const seatLabel = `${activeHold.rowNumber}${activeHold.seatNumber.toString().padStart(2, '0')}`;

  const handleSimulatePayment = async (result: 'SUCCESS' | 'FAILED') => {
    setErrorMessage(null);

    if (isExpired) {
      setErrorMessage('Cannot process payment: Your 10-minute hold has expired.');
      return;
    }

    try {
      if (result === 'FAILED') {
        await simulatePayment(activeHold.holdToken, 'FAILED');
      } else {
        // 1. Simulate Payment Gateway Success
        const paymentRef = await simulatePayment(activeHold.holdToken, 'SUCCESS');

        // 2. Generate Idempotency Key for network safety
        const idempotencyKey =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `idemp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

        // 3. Confirm Booking in PostgreSQL + Redis
        await confirmBooking(
          activeHold.eventId,
          activeHold.seatId,
          activeHold.holdToken,
          paymentRef,
          idempotencyKey
        );

        // 4. Clear active hold from store and navigate to success receipt
        clearActiveHold();
        navigate('/booking-success');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Payment processing failed.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Return Button */}
      <button
        onClick={() => navigate(`/events/${activeHold.eventId}`)}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white mb-8 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span>Return to Live Arena Map</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Digital Ticket Pass & Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          {/* DIGITAL BOARDING PASS CARD */}
          <div className="rounded-3xl glass-panel-elevated overflow-hidden border border-slate-700/80 shadow-2xl relative">
            {/* Holographic Header */}
            <div className="p-6 bg-gradient-to-r from-brand-600/30 via-sky-600/20 to-indigo-600/30 border-b border-slate-700/80 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-brand-300">
                  FLASH RESERVATION PASS
                </span>
                <h3 className="text-xl font-black text-white mt-0.5">Live Concert Ticket</h3>
                <span className="text-xs text-slate-300 font-medium">National Grand Arena</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-black">
                  ● ACTIVE HOLD
                </span>
                <span className="text-[10px] text-slate-400 font-mono mt-1">10-Min Atomic Lock</span>
              </div>
            </div>

            {/* Ticket Content */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-3 gap-4 bg-dark-900/70 p-4 rounded-2xl border border-slate-800">
                <div>
                  <span className="text-[11px] text-slate-400 font-medium">Seat</span>
                  <div className="text-2xl font-black text-white">{seatLabel}</div>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 font-medium">Section</span>
                  <div className="text-sm font-black text-brand-400 uppercase mt-1">
                    {activeHold.section}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 font-medium">Row</span>
                  <div className="text-2xl font-black text-sky-400">{activeHold.rowNumber}</div>
                </div>
              </div>

              {/* Security & Idempotency Metadata */}
              <div className="space-y-2 text-xs border-t border-slate-800/80 pt-4 font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>Hold Token:</span>
                  <span className="text-slate-300 truncate max-w-[220px] font-bold">
                    {activeHold.holdToken}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Lock Protocol:</span>
                  <span className="text-emerald-400 font-semibold">Redis Lua Atomic Single-Step</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Persistence:</span>
                  <span className="text-indigo-400 font-semibold">PostgreSQL ACID Composite Lock</span>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="pt-4 border-t border-slate-800/80 space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Seat Admission:</span>
                  <span className="font-mono text-slate-200">₹{activeHold.price.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Flash Booking Fee:</span>
                  <span className="font-mono text-emerald-400 font-bold">₹0 (Waived)</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Taxes & GST:</span>
                  <span className="font-mono text-slate-200">Included</span>
                </div>
                <div className="flex justify-between text-base font-black text-white pt-2 border-t border-slate-800">
                  <span>Total Authoritative Amount:</span>
                  <span className="font-mono text-emerald-400 text-xl">
                    ₹{activeHold.price.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-950/80 border border-rose-500/60 text-rose-300 text-xs flex items-start gap-3 shadow-xl">
              <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Transaction Alert: </span>
                <span>{errorMessage}</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Countdown & Payment Simulator */}
        <div className="lg:col-span-5 space-y-6">
          {/* COUNTDOWN TIMER CARD */}
          <div
            className={`rounded-3xl glass-panel-elevated p-6 border-2 transition-all ${
              isExpired
                ? 'border-rose-500/80 bg-rose-950/40'
                : 'border-amber-500/50 bg-amber-950/25 shadow-[0_0_25px_rgba(245,158,11,0.2)]'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                Hold Expiration Clock
              </span>
              <span className="font-mono text-2xl font-black text-amber-300">
                {isExpired ? '00:00' : formatted}
              </span>
            </div>

            <div className="w-full h-3 bg-dark-950 rounded-full overflow-hidden mb-3 border border-slate-800/80 p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isExpired ? 'bg-rose-500' : 'bg-gradient-to-r from-amber-500 to-brand-400'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              {isExpired
                ? 'Your temporary hold expired. The seat was released to the Redis pool.'
                : 'Complete the simulated checkout before the clock runs out to claim this ticket.'}
            </p>
          </div>

          {/* PAYMENT SELECTOR & EXECUTION */}
          <div className="rounded-3xl glass-panel-elevated p-6 border border-slate-700/80 shadow-2xl">
            <div className="flex items-center gap-2 mb-4">
              <CreditCard className="w-4 h-4 text-brand-400" />
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                Select Simulated Gateway
              </h3>
            </div>

            {/* Payment Method Selector Tabs */}
            <div className="grid grid-cols-3 gap-2 mb-6">
              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`p-3 rounded-2xl border text-left transition-all flex flex-col items-center justify-center gap-1.5 ${
                  paymentMethod === 'upi'
                    ? 'bg-brand-500/20 border-brand-400 text-brand-300 shadow-[0_0_15px_rgba(56,189,248,0.3)]'
                    : 'bg-dark-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span className="text-[11px] font-bold">Instant UPI</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`p-3 rounded-2xl border text-left transition-all flex flex-col items-center justify-center gap-1.5 ${
                  paymentMethod === 'card'
                    ? 'bg-brand-500/20 border-brand-400 text-brand-300 shadow-[0_0_15px_rgba(56,189,248,0.3)]'
                    : 'bg-dark-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span className="text-[11px] font-bold">Fast Card</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('netbanking')}
                className={`p-3 rounded-2xl border text-left transition-all flex flex-col items-center justify-center gap-1.5 ${
                  paymentMethod === 'netbanking'
                    ? 'bg-brand-500/20 border-brand-400 text-brand-300 shadow-[0_0_15px_rgba(56,189,248,0.3)]'
                    : 'bg-dark-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Building className="w-4 h-4" />
                <span className="text-[11px] font-bold">NetBanking</span>
              </button>
            </div>

            {/* Simulated Action Buttons */}
            <div className="space-y-3">
              <button
                type="button"
                disabled={isProcessing || isExpired}
                onClick={() => handleSimulatePayment('SUCCESS')}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 hover:brightness-110 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(16,185,129,0.5)] transition-all active:scale-98 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? 'Confirming with Postgres & Redis...'
                    : `Authorize Payment (₹${activeHold.price.toLocaleString()})`}
                </span>
              </button>

              <button
                type="button"
                disabled={isProcessing || isExpired}
                onClick={() => handleSimulatePayment('FAILED')}
                className="w-full py-3 rounded-2xl bg-dark-900/80 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/40 text-rose-300 font-bold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                <span>Simulate Gateway Failure (Test Reversal)</span>
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-center gap-2 text-[11px] text-slate-500">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Idempotent submission with SHA-256 validation</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
