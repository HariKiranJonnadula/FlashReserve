import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { EventDetailPage } from './pages/EventDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { BookingSuccessPage } from './pages/BookingSuccessPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { DemoPage } from './pages/DemoPage';
import { AdminPage } from './pages/AdminPage';
import { K8sScalingPage } from './pages/K8sScalingPage';
import { LoginPage } from './pages/LoginPage';
import { useAuthStore } from './stores/authStore';
import { Zap, ShieldCheck, Activity, Cpu, Layers } from 'lucide-react';

export const App: React.FC = () => {
  const { isAuthenticated, isGuest, fetchProfile } = useAuthStore();

  useEffect(() => {
    fetchProfile();
  }, []);

  return (
    <Router>
      <div className="min-h-screen cyber-grid-bg text-slate-100 flex flex-col justify-between selection:bg-brand-500 selection:text-white relative">
        {/* Subtle background ambient glows */}
        <div className="fixed top-0 left-1/4 -translate-x-1/2 w-[550px] h-[350px] bg-brand-500/10 rounded-full blur-[140px] pointer-events-none -z-10" />
        <div className="fixed top-1/3 right-10 w-[450px] h-[450px] bg-indigo-500/10 rounded-full blur-[160px] pointer-events-none -z-10" />
        <div className="fixed bottom-10 left-1/3 w-[500px] h-[300px] bg-cyan-500/8 rounded-full blur-[150px] pointer-events-none -z-10" />

        <div className="relative z-10 flex-1">
          <Navbar />
          <main>
            <Routes>
              <Route
                path="/"
                element={!isAuthenticated && !isGuest ? <LoginPage /> : <HomePage />}
              />
              <Route path="/events" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/events/:eventId" element={<EventDetailPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/booking-success" element={<BookingSuccessPage />} />
              <Route path="/my-bookings" element={<MyBookingsPage />} />
              <Route path="/demo" element={<DemoPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/scaling" element={<K8sScalingPage />} />
            </Routes>
          </main>
        </div>

        {/* HIGH-TECH FOOTER */}
        <footer className="border-t border-slate-800/80 bg-dark-950/80 backdrop-blur-xl py-10 mt-20 relative z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
              {/* Brand & Mission */}
              <div className="md:col-span-2 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-brand-400 flex items-center justify-center shadow-[0_0_15px_rgba(56,189,248,0.4)]">
                    <Zap className="w-4 h-4 text-slate-950 fill-slate-950" />
                  </div>
                  <span className="text-base font-extrabold tracking-tight text-white">
                    FlashReserve
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                    Active Cluster
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed max-w-md">
                  A modern, ultra-high concurrency flash ticket reservation platform engineered with
                  single-threaded Redis atomic Lua scripts, BullMQ delayed job expirations,
                  and PostgreSQL composite uniqueness locks.
                </p>
              </div>

              {/* Quick Navigation */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                  Architecture & Tools
                </h4>
                <ul className="space-y-2 text-xs text-slate-400">
                  <li>
                    <Link to="/demo" className="hover:text-brand-400 transition-colors flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Split-Screen Race Demo</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/scaling" className="hover:text-brand-400 transition-colors flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-cyan-400" />
                      <span>K8s HPA Scaling Simulator</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin" className="hover:text-brand-400 transition-colors flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Cluster Health & NOC</span>
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Concurrency Guarantees */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                  Reliability Specs
                </h4>
                <ul className="space-y-2 text-xs text-slate-400">
                  <li className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>0 Double-Booking Guarantee</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0" />
                    <span>&lt;15ms Atomic Hold Latency</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                    <span>600s Auto-Release TTL Worker</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                    <span>Redis Pub/Sub Real-Time Sync</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
              <p>© {new Date().getFullYear()} FlashReserve Inc. All rights reserved.</p>
              <div className="flex items-center gap-4">
                <span className="font-mono">Cluster Status: <strong className="text-emerald-400">OPERATIONAL</strong></span>
                <span className="text-slate-700">|</span>
                <span className="font-mono">Engine: <strong className="text-brand-400">Redis 7 + PG 16</strong></span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
};

export default App;
