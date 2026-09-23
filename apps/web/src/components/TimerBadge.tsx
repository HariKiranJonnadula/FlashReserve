import React from 'react';
import { useCountdownTimer } from '../hooks/useCountdownTimer';
import { Clock, AlertTriangle } from 'lucide-react';

interface TimerBadgeProps {
  expiresAt: number;
  onExpire?: () => void;
  className?: string;
}

export const TimerBadge: React.FC<TimerBadgeProps> = ({ expiresAt, onExpire, className = '' }) => {
  const { formatted, isExpired, progressPercent } = useCountdownTimer(expiresAt, 600, onExpire);

  if (isExpired) {
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs font-semibold ${className}`}>
        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
        <span>Hold Expired</span>
      </div>
    );
  }

  const isLowTime = progressPercent < 20;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border transition-all ${
        isLowTime
          ? 'bg-rose-950/70 border-rose-500/50 text-rose-300 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.3)]'
          : 'bg-amber-950/70 border-amber-500/40 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
      } ${className}`}
    >
      <Clock className={`w-3.5 h-3.5 ${isLowTime ? 'text-rose-400' : 'text-amber-400 animate-spin-slow'}`} />
      <span className="text-xs font-bold tracking-wider font-mono">
        Hold: {formatted}
      </span>
      <div className="w-12 h-1.5 bg-black/40 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${
            isLowTime ? 'bg-rose-500' : 'bg-amber-400'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
};
