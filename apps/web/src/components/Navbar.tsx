import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useSeatStore } from '../stores/seatStore';
import { TimerBadge } from './TimerBadge';
import {
  Zap,
  Activity,
  Users,
  Ticket,
  LogIn,
  LogOut,
  ArrowRight,
  Layers,
  Menu,
  X,
  Radio,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { AuthModal } from './AuthModal';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout, switchDemoUser } = useAuthStore();
  const { activeHold } = useSeatStore();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-dark-950/85 backdrop-blur-2xl transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 via-sky-500 to-brand-400 flex items-center justify-center shadow-[0_0_22px_rgba(56,189,248,0.55)] group-hover:scale-105 group-hover:rotate-3 transition-all duration-200">
                <Zap className="w-5 h-5 text-slate-950 fill-slate-950" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-brand-400 bg-clip-text text-transparent">
                    FlashReserve
                  </span>
                  <span className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider uppercase bg-brand-500/20 text-brand-300 border border-brand-500/30 rounded-full">
                    v1.0
                  </span>
                </div>
                <span className="hidden sm:block text-[10px] text-slate-400 font-mono -mt-0.5">
                  High-Concurrency Engine
                </span>
              </div>
            </Link>

            {/* Real-time Health Telemetry Pill */}
            <div className="hidden xl:flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-500/30 text-[11px] font-mono text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Redis Lua: <strong>0ms Latency</strong></span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5 text-xs font-semibold">
            <Link
              to="/"
              className={`px-3 py-1.5 rounded-lg transition-all ${
                isActive('/')
                  ? 'bg-brand-500/15 text-brand-300 border border-brand-500/30 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                  : 'text-slate-300 hover:text-white hover:bg-dark-800/60'
              }`}
            >
              Events
            </Link>
            <Link
              to="/demo"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                isActive('/demo')
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                  : 'text-slate-300 hover:text-amber-300 hover:bg-dark-800/60'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Flash Swarm Demo</span>
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 text-[9px] font-extrabold border border-amber-500/30">
                LIVE
              </span>
            </Link>
            <Link
              to="/admin"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                isActive('/admin')
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                  : 'text-slate-300 hover:text-emerald-300 hover:bg-dark-800/60'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>Cluster Observability</span>
            </Link>
            <Link
              to="/scaling"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                isActive('/scaling')
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                  : 'text-slate-300 hover:text-cyan-300 hover:bg-dark-800/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span>K8s AutoScale</span>
            </Link>
          </nav>

          {/* Right Side: Active Hold, Demo Buttons, User Profile */}
          <div className="flex items-center gap-2.5">
            {/* Active Hold Alert */}
            {activeHold && (
              <div className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.25)] animate-pulse">
                <TimerBadge expiresAt={activeHold.expiresAt} />
                <button
                  onClick={() => navigate('/checkout')}
                  className="flex items-center gap-1 text-xs font-bold text-amber-300 hover:text-white transition-colors"
                >
                  <span>Seat {activeHold.rowNumber}{activeHold.seatNumber.toString().padStart(2, '0')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* User State */}
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/my-bookings"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-dark-800 hover:bg-dark-700 border border-slate-700 text-slate-200 hover:border-brand-500/40 transition-all shadow-sm"
                >
                  <Ticket className="w-3.5 h-3.5 text-brand-400" />
                  <span className="hidden sm:inline">My Tickets</span>
                </Link>

                {/* Profile Pill */}
                <div className="flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-xl bg-dark-800 border border-slate-700 text-xs">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-brand-500 to-indigo-500 flex items-center justify-center font-bold text-white text-[10px]">
                    {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
                  </div>
                  <span className="font-semibold text-slate-200 truncate max-w-[100px] hidden sm:inline">
                    {user.fullName}
                  </span>
                  <button
                    onClick={logout}
                    title="Sign Out"
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {/* 1-Click Fast Switchers */}
                <div className="hidden lg:flex items-center gap-1 bg-dark-900/90 p-0.5 rounded-xl border border-slate-800">
                  <button
                    onClick={() => switchDemoUser('userA')}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-lg text-slate-300 hover:text-sky-300 hover:bg-sky-500/15 transition-all"
                  >
                    ⚡ User A
                  </button>
                  <button
                    onClick={() => switchDemoUser('userB')}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-lg text-slate-300 hover:text-indigo-300 hover:bg-indigo-500/15 transition-all"
                  >
                    ⚡ User B
                  </button>
                </div>

                <Link
                  to="/login"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-brand-500 to-brand-400 hover:brightness-110 text-slate-950 shadow-[0_0_18px_rgba(56,189,248,0.45)] transition-all active:scale-95"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-xl bg-dark-800 border border-slate-700 text-slate-300 hover:text-white transition-colors"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-dark-950/95 backdrop-blur-2xl px-4 py-4 space-y-3">
            {!isAuthenticated && (
              <Link
                to="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-brand-500 to-brand-400 text-slate-950 shadow-[0_0_15px_rgba(56,189,248,0.4)] mb-2"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In / Create Account</span>
              </Link>
            )}
            <Link
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-xl text-sm font-semibold ${
                isActive('/') ? 'bg-brand-500/20 text-brand-300' : 'text-slate-300'
              }`}
            >
              Events
            </Link>
            <Link
              to="/demo"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold ${
                isActive('/demo') ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-300'
              }`}
            >
              <Users className="w-4 h-4 text-indigo-400" />
              <span>Split-Screen Concurrency Demo</span>
            </Link>
            <Link
              to="/admin"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold ${
                isActive('/admin') ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-300'
              }`}
            >
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Cluster Observability & NOC</span>
            </Link>
            <Link
              to="/scaling"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold ${
                isActive('/scaling') ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-300'
              }`}
            >
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>K8s AutoScale Visualizer</span>
            </Link>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-around">
              <button
                onClick={() => {
                  switchDemoUser('userA');
                  setIsMobileMenuOpen(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-dark-800 text-sky-300 border border-sky-500/30"
              >
                ⚡ Switch User A
              </button>
              <button
                onClick={() => {
                  switchDemoUser('userB');
                  setIsMobileMenuOpen(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-dark-800 text-indigo-300 border border-indigo-500/30"
              >
                ⚡ Switch User B
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Auth Modal */}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </>
  );
};
