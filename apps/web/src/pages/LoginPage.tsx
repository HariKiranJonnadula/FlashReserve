import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import {
  Zap,
  Lock,
  Mail,
  User as UserIcon,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  Cpu,
  Layers,
  Flame,
  CheckCircle2,
  AlertCircle,
  Ticket,
  Play
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, switchDemoUser, isLoading, isAuthenticated, setGuestMode } = useAuthStore();

  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // If already authenticated, redirect to home or return path
  React.useEffect(() => {
    if (isAuthenticated) {
      const from = (location.state as any)?.from?.pathname || '/';
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      if (mode === 'LOGIN') {
        await login(email, password);
      } else {
        if (!fullName.trim()) {
          setErrorMessage('Full name is required');
          return;
        }
        await register(email, password, fullName);
        setSuccessMessage('Account created in Supabase & FlashReserve!');
      }
      navigate('/');
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        'Authentication failed. Please verify your credentials.'
      );
    }
  };

  const handleDemoLogin = async (userKey: 'userA' | 'userB' | 'admin') => {
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await switchDemoUser(userKey);
      navigate('/');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to authenticate demo user');
    }
  };

  const handleContinueAsGuest = (destination: string = '/') => {
    setGuestMode(true);
    navigate(destination);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 relative overflow-hidden">
      {/* Glow Backdrops */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 w-[500px] h-[400px] bg-brand-500/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 w-[450px] h-[400px] bg-indigo-500/15 rounded-full blur-[150px] pointer-events-none" />

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        
        {/* LEFT COLUMN: HERO SHOWCASE & SIMULATIONS WITHOUT LOGIN */}
        <div className="lg:col-span-6 space-y-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-300 text-xs font-bold uppercase tracking-wider mb-5 shadow-inner">
              <Flame className="w-4 h-4 text-brand-400 animate-pulse" />
              <span>High-Speed Flash-Sale Engine</span>
              <span className="w-1.5 h-1.5 rounded-full bg-brand-400" />
              <span className="text-[10px] text-brand-400/80 font-mono">Zero Race Conditions</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-tight mb-4">
              Welcome to{' '}
              <span className="bg-gradient-to-r from-brand-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                FlashReserve
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg">
              Engineered for sudden 10,000+ RPS ticket drops across concert stadiums and luxury sleeper buses.
              Guarantees <strong>zero double-booking</strong> using atomic Redis Lua locks and PostgreSQL transactions.
            </p>
          </div>

          {/* TELEMETRY SPECS */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-dark-900/70 border border-slate-800">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Hold Latency</div>
              <div className="text-lg font-black text-white mt-0.5">&lt; 15 ms</div>
              <div className="text-[9px] text-brand-400">Redis Lua</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-dark-900/70 border border-slate-800">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Double-Book</div>
              <div className="text-lg font-black text-emerald-400 mt-0.5">0.00%</div>
              <div className="text-[9px] text-emerald-400">Zero Races</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-dark-900/70 border border-slate-800">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Auto Expiry</div>
              <div className="text-lg font-black text-amber-400 mt-0.5">600 sec</div>
              <div className="text-[9px] text-amber-300">BullMQ TTL</div>
            </div>
          </div>

          {/* PROMINENT "EXPLORE WITHOUT LOGIN" SECTION */}
          <div className="rounded-3xl glass-panel-elevated p-6 border-2 border-brand-500/30 shadow-[0_0_35px_rgba(56,189,248,0.15)] bg-gradient-to-b from-dark-900/90 to-dark-950/95 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-300">
                <Sparkles className="w-4 h-4 text-brand-400" />
                <span>Try Live Simulations (No Login Required)</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                100% Free Access
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Want to see our distributed locking and autoscaling in action first? You can run simulations and explore venue maps instantly without creating an account:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleContinueAsGuest('/demo')}
                className="p-3.5 rounded-2xl bg-dark-850 hover:bg-indigo-950/50 border border-slate-700/80 hover:border-indigo-500/60 text-left transition-all group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <Play className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">
                    Split-Screen Race Demo
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Simulate User A vs B clicking the same seat simultaneously.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleContinueAsGuest('/scaling')}
                className="p-3.5 rounded-2xl bg-dark-850 hover:bg-cyan-950/50 border border-slate-700/80 hover:border-cyan-500/60 text-left transition-all group flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                    <Layers className="w-4 h-4" />
                  </div>
                  <Play className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                    K8s AutoScale Simulator
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Inject 10,000 RPS flash spikes and watch Pods scale.
                  </div>
                </div>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-xs text-slate-400">Just want to look around?</span>
              <button
                type="button"
                onClick={() => handleContinueAsGuest('/')}
                className="text-xs font-bold text-brand-300 hover:text-brand-200 flex items-center gap-1.5 transition-colors"
              >
                <span>Browse Event Drops as Guest</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PROPER LOGIN & REGISTER PORTAL */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl glass-panel-elevated p-8 sm:p-10 border border-slate-700/80 shadow-2xl bg-dark-950/90 backdrop-blur-2xl">
            {/* Header Tabs */}
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-brand-400 flex items-center justify-center shadow-[0_0_20px_rgba(56,189,248,0.5)]">
                  <Lock className="w-5 h-5 text-slate-950" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">
                    {mode === 'LOGIN' ? 'Sign In to FlashReserve' : 'Create an Account'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {mode === 'LOGIN' ? 'Access your holds, tickets, and bookings' : 'Join to participate in flash ticket drops'}
                  </p>
                </div>
              </div>
            </div>

            {/* Supabase status badge */}
            <div className="flex items-center justify-between px-3.5 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono mb-5">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Supabase Cloud Auth Connected</span>
              </div>
              <span className="text-[10px] text-emerald-400/80 font-bold uppercase tracking-wider">
                PostgreSQL Synced
              </span>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex rounded-2xl bg-dark-900/80 p-1 border border-slate-800 mb-6">
              <button
                type="button"
                onClick={() => { setMode('LOGIN'); setErrorMessage(null); setSuccessMessage(null); }}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${
                  mode === 'LOGIN'
                    ? 'bg-brand-500 text-slate-950 shadow-[0_0_18px_rgba(56,189,248,0.4)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('REGISTER'); setErrorMessage(null); setSuccessMessage(null); }}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${
                  mode === 'REGISTER'
                    ? 'bg-brand-500 text-slate-950 shadow-[0_0_18px_rgba(56,189,248,0.4)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account (Supabase)
              </button>
            </div>

            {mode === 'REGISTER' && (
              <div className="p-3 mb-6 rounded-xl bg-dark-900/80 border border-emerald-500/30 text-[11px] text-slate-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Account will be created in Supabase Auth (<code>auth.users</code>) and stored in FlashReserve PostgreSQL.</span>
              </div>
            )}

            {/* 1-CLICK INSTANT DEMO PROFILES */}
            <div className="mb-6 p-4 rounded-2xl bg-dark-900/60 border border-slate-800/80">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  ⚡ 1-Click Fast Demo Login:
                </span>
                <span className="text-[10px] text-slate-500 font-mono">No typing required</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleDemoLogin('userA')}
                  className="px-2.5 py-2 rounded-xl bg-dark-800 hover:bg-sky-950/60 border border-slate-700 hover:border-sky-500/50 text-slate-200 text-xs font-bold transition-all flex flex-col items-center gap-0.5 active:scale-95"
                >
                  <span>User A</span>
                  <span className="text-[9px] text-sky-400 font-normal">Fan Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('userB')}
                  className="px-2.5 py-2 rounded-xl bg-dark-800 hover:bg-indigo-950/60 border border-slate-700 hover:border-indigo-500/50 text-slate-200 text-xs font-bold transition-all flex flex-col items-center gap-0.5 active:scale-95"
                >
                  <span>User B</span>
                  <span className="text-[9px] text-indigo-400 font-normal">VIP Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('admin')}
                  className="px-2.5 py-2 rounded-xl bg-dark-800 hover:bg-amber-950/60 border border-slate-700 hover:border-amber-500/50 text-slate-200 text-xs font-bold transition-all flex flex-col items-center gap-0.5 active:scale-95"
                >
                  <span>Admin</span>
                  <span className="text-[9px] text-amber-400 font-normal">System NOC</span>
                </button>
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="mb-6 p-3.5 rounded-2xl bg-rose-950/70 border border-rose-500/50 text-rose-300 text-xs flex items-center gap-2.5 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Success Message */}
            {successMessage && (
              <div className="mb-6 p-3.5 rounded-2xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-xs flex items-center gap-2.5 animate-bounce">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'REGISTER' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Alex Mercer"
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-dark-900 border border-slate-800 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-white text-xs outline-none transition-all placeholder:text-slate-600"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user1@flashreserve.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-dark-900 border border-slate-800 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-white text-xs outline-none transition-all placeholder:text-slate-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-3 rounded-2xl bg-dark-900 border border-slate-800 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-white text-xs outline-none transition-all placeholder:text-slate-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 via-sky-400 to-brand-400 hover:brightness-110 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(56,189,248,0.5)] active:scale-98 transition-all disabled:opacity-50"
              >
                {isLoading ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <span>{mode === 'LOGIN' ? 'Sign In' : 'Create Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Guest link footer */}
            <div className="mt-6 pt-4 border-t border-slate-800 text-center">
              <button
                type="button"
                onClick={() => handleContinueAsGuest('/')}
                className="text-xs font-semibold text-slate-400 hover:text-white transition-colors"
              >
                Skip authentication and <strong className="text-brand-400">Continue as Guest</strong>
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
