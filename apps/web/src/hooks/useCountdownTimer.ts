import { useState, useEffect } from 'react';

export interface CountdownResult {
  remainingSeconds: number;
  formatted: string; // "MM:SS"
  isExpired: boolean;
  progressPercent: number; // 0 to 100%
}

export const useCountdownTimer = (
  expiresAtMs: number | null | undefined,
  totalDurationSeconds = 600,
  onExpire?: () => void
): CountdownResult => {
  const calculateRemaining = (): number => {
    if (!expiresAtMs) return 0;
    const now = Date.now();
    const diffMs = expiresAtMs - now;
    return Math.max(0, Math.floor(diffMs / 1000));
  };

  const [remainingSeconds, setRemainingSeconds] = useState<number>(calculateRemaining);

  useEffect(() => {
    if (!expiresAtMs) {
      setRemainingSeconds(0);
      return;
    }

    // Immediate calculation
    const initial = calculateRemaining();
    setRemainingSeconds(initial);

    if (initial <= 0) {
      onExpire?.();
      return;
    }

    const interval = setInterval(() => {
      const remaining = calculateRemaining();
      setRemainingSeconds(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        onExpire?.();
      }
    }, 500); // Check twice every second for precise visual update

    return () => clearInterval(interval);
  }, [expiresAtMs]);

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  const isExpired = remainingSeconds <= 0 && !!expiresAtMs;
  const progressPercent = Math.min(
    100,
    Math.max(0, (remainingSeconds / totalDurationSeconds) * 100)
  );

  return {
    remainingSeconds,
    formatted,
    isExpired,
    progressPercent,
  };
};
