import React, { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { X, Lock, Mail, User, Sparkles, Shield, Check } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { login, register, switchDemoUser, isLoading } = useAuthStore();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (isRegister) {
        await register(email, password, fullName);
      } else {
        await login(email, password);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    }
  };

  const handleDemoClick = async (userKey: 'userA' | 'userB' | 'admin') => {
    setError(null);
    try {
      await switchDemoUser(userKey);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to switch demo user');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md rounded-3xl glass-panel-elevated p-6 sm:p-8 shadow-2xl border-2 border-slate-700/80">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-500/40 text-brand-300 flex items-center justify-center mx-auto mb-3 shadow-[0_0_15px_rgba(56,189,248,0.35)]">
            <Shield className="w-6 h-6" />
          </div>
          <h3 className="text-2xl font-black text-white">
            {isRegister ? 'Create FlashReserve Account' : 'Sign in to FlashReserve'}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {isRegister
              ? 'Join to secure tickets during high-concurrency arena flash sales.'
              : 'Access your 10-minute seat holds, digital passes, and ticket wallet.'}
          </p>
        </div>

        {/* 1-Click Fast Profiles */}
        <div className="mb-6 p-3.5 rounded-2xl bg-dark-900/90 border border-slate-700/80 shadow-inner">
          <div className="flex items-center justify-between text-xs font-bold text-brand-300 mb-2.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-400" />
              <span>1-Click Test Personas:</span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">Simulated</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDemoClick('userA')}
              className="py-2 px-3 rounded-xl bg-sky-950/60 border border-sky-500/40 text-sky-200 hover:bg-sky-900/60 text-xs font-medium text-left transition-all hover:scale-[1.02]"
            >
              <div className="font-bold text-[11px] text-white">👤 User A (Alex)</div>
              <div className="text-[9px] text-sky-400 font-mono truncate">user1@flashreserve.com</div>
            </button>
            <button
              type="button"
              onClick={() => handleDemoClick('userB')}
              className="py-2 px-3 rounded-xl bg-indigo-950/60 border border-indigo-500/40 text-indigo-200 hover:bg-indigo-900/60 text-xs font-medium text-left transition-all hover:scale-[1.02]"
            >
              <div className="font-bold text-[11px] text-white">👤 User B (Beatrice)</div>
              <div className="text-[9px] text-indigo-400 font-mono truncate">user2@flashreserve.com</div>
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs shadow-lg">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Alex Rivera"
                  className="w-full bg-dark-950 border border-slate-700/80 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-400/20 transition-all"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full bg-dark-950 border border-slate-700/80 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-400/20 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-dark-950 border border-slate-700/80 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-400/20 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-500 via-sky-400 to-brand-400 text-slate-950 font-black text-sm shadow-[0_0_20px_rgba(56,189,248,0.5)] hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 mt-2"
          >
            {isLoading ? 'Authenticating...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        {/* Toggle Mode */}
        <div className="mt-5 text-center text-xs text-slate-400">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError(null);
            }}
            className="text-brand-400 hover:underline font-bold ml-1"
          >
            {isRegister ? 'Sign In' : 'Create One'}
          </button>
        </div>
      </div>
    </div>
  );
};
