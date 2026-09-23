import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { BookingSummaryDto, ReservationSummaryDto } from '@flash-reserve/shared-types';
import {
  Ticket,
  Calendar,
  Clock,
  QrCode,
  ShieldCheck,
  MapPin,
  Printer,
  ChevronRight,
  Activity,
  ArrowRight
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

export const MyBookingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();

  const [bookings, setBookings] = useState<BookingSummaryDto[]>([]);
  const [reservations, setReservations] = useState<ReservationSummaryDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
      return;
    }

    const loadHistory = async () => {
      try {
        const [bookingsRes, resvRes] = await Promise.all([
          api.get('/users/me/bookings'),
          api.get('/users/me/reservations'),
        ]);
        setBookings(bookingsRes.data || []);
        setReservations(resvRes.data || []);
      } catch (err) {
        console.error('Failed to load history:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadHistory();
  }, [isAuthenticated]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page Header */}
      <div className="mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-300 text-xs font-bold uppercase tracking-wider mb-3">
          <Ticket className="w-3.5 h-3.5 text-brand-400" />
          <span>User Ticket Wallet & Telemetry</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          My Tickets & Hold Activity
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Review your verified ticket passes and inspect your atomic reservation timestamps.
        </p>
      </div>

      {/* CONFIRMED TICKETS (DIGITAL WALLET CARDS) */}
      <div className="mb-14">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white">Confirmed Event Passes</h2>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {bookings.length} {bookings.length === 1 ? 'Pass' : 'Passes'}
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-52 rounded-3xl glass-panel animate-pulse" />
            <div className="h-52 rounded-3xl glass-panel animate-pulse" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-12 rounded-3xl glass-panel text-center border border-slate-800">
            <Ticket className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white mb-1">No Active Tickets Found</h3>
            <p className="text-xs text-slate-400 mb-6">
              You haven't reserved any tickets yet. Explore active flash drops to claim your seat.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-brand-500 hover:bg-brand-400 text-slate-950 font-black text-xs shadow-lg transition-all"
            >
              <span>Explore Live Flash Events</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-3xl glass-panel-elevated overflow-hidden border border-emerald-500/30 hover:border-emerald-500/60 transition-all hover:shadow-[0_0_25px_rgba(16,185,129,0.25)] flex flex-col justify-between group"
              >
                {/* Header */}
                <div className="p-5 bg-gradient-to-r from-emerald-950/40 via-dark-800 to-dark-900 border-b border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      CONFIRMED PASS
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(b.confirmedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <QrCode className="w-5 h-5 text-slate-400 group-hover:text-emerald-400 transition-colors" />
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                  <div>
                    <h3 className="text-lg font-black text-white group-hover:text-emerald-300 transition-colors">
                      {b.eventName}
                    </h3>
                    <div className="text-xs text-slate-400 mt-0.5">National Grand Arena • Main Stage</div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 bg-dark-900/80 p-3 rounded-2xl border border-slate-800">
                    <div>
                      <span className="text-[10px] text-slate-500 font-medium">Seat</span>
                      <div className="text-lg font-black text-white">{b.seatLabel}</div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-medium">Section</span>
                      <div className="text-xs font-bold text-brand-300 uppercase mt-1">{b.section}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 font-medium">Paid</span>
                      <div className="text-base font-black text-emerald-400 mt-0.5 font-mono">
                        ₹{b.amount.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Perforated */}
                <div className="p-4 bg-dark-900/90 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <div className="font-mono text-slate-400">
                    Ref: <span className="text-slate-200">{b.paymentReference}</span>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1 text-slate-400 hover:text-white font-semibold transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* HOLD ACTIVITY LOG (AUDIT TRAIL) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-sky-400" />
            <h2 className="text-lg font-bold text-white">Hold Activity Audit Log</h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">Redis & BullMQ Lifecycle</span>
        </div>

        {reservations.length === 0 ? (
          <div className="p-8 rounded-3xl glass-panel text-center text-xs text-slate-400 border border-slate-800">
            No recent hold activity logged.
          </div>
        ) : (
          <div className="rounded-3xl glass-panel overflow-hidden border border-slate-800 shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-dark-800/80 text-slate-400 border-b border-slate-800 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-4">Event Name</th>
                    <th className="p-4">Seat Location</th>
                    <th className="p-4">Hold Lifecycle Status</th>
                    <th className="p-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {reservations.map((r) => (
                    <tr key={r.id} className="hover:bg-dark-800/40 transition-colors">
                      <td className="p-4 font-bold text-white">{r.eventName}</td>
                      <td className="p-4 font-mono">
                        <span className="font-bold text-slate-200">{r.seatLabel}</span>{' '}
                        <span className="text-slate-400">({r.section})</span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            r.status === 'CONFIRMED'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : r.status === 'HELD'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                              : r.status === 'EXPIRED'
                              ? 'bg-slate-800 text-slate-400 border border-slate-700'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-slate-400">
                        {new Date(r.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
