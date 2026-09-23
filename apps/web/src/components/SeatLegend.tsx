import React from 'react';

export const SeatLegend: React.FC = () => {
  const legendItems = [
    { label: 'Available', color: 'bg-emerald-500 border-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.5)]', desc: 'Ready to hold' },
    { label: 'Your Hold', color: 'bg-amber-500 border-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.8)] animate-pulse', desc: 'Active 10m lock' },
    { label: 'Held by Others', color: 'bg-rose-800 border-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.4)] opacity-70', desc: 'Locked by another user' },
    { label: 'Sold', color: 'bg-slate-800 border-slate-700 opacity-40', desc: 'Confirmed in database' },
    { label: 'Selected', color: 'bg-cyan-400 border-white ring-2 ring-cyan-400/80 shadow-[0_0_12px_rgba(6,182,212,0.9)]', desc: 'Pending selection' },
  ];

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 py-2 px-4 rounded-2xl bg-dark-900/80 border border-slate-700/60 text-[11px] text-slate-300 shadow-md">
      {legendItems.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5" title={item.desc}>
          <span className={`w-3 h-3 rounded-[3px] border ${item.color}`} />
          <span className="font-semibold text-slate-300">{item.label}</span>
        </div>
      ))}
    </div>
  );
};
