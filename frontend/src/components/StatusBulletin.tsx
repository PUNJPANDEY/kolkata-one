import React, { useState } from 'react';
import { Radio, RefreshCw } from 'lucide-react';

export const StatusBulletin: React.FC = () => {
  const [nowStr] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );

  return (
    <div
      className="rounded-2xl px-4 py-3 border flex flex-wrap items-center justify-between gap-3 text-xs"
      style={{
        backgroundColor: 'var(--k1-bg-surface)',
        borderColor: 'var(--k1-border)',
        boxShadow: 'var(--k1-shadow-card)',
      }}
    >
      <div className="flex flex-wrap items-center gap-3 sm:gap-5">
        <span className="font-extrabold flex items-center gap-1.5" style={{ color: 'var(--k1-text-primary)' }}>
          <Radio className="w-4 h-4" style={{ color: 'var(--k1-primary)' }} />
          Kolkata Transport Updates
        </span>

        <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--k1-text-secondary)' }}>
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--k1-emerald)' }} />
          <strong>Metro:</strong> Blue (Shahid Khudiram–Dakshineswar), Green (full), Orange, Purple &amp; Yellow active
        </span>

        <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--k1-text-secondary)' }}>
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--k1-blue)' }} />
          <strong>Bus:</strong> 388 verified OSM route directions mapped (WB stage fares estimated)
        </span>

        <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--k1-text-secondary)' }}>
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--k1-amber)' }} />
          <strong>Tram:</strong> Route 5 (Esplanade–College St–Shyambazar)
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-[11px] font-medium shrink-0" style={{ color: 'var(--k1-text-muted)' }}>
        <span>Last updated: {nowStr}</span>
        <RefreshCw className="w-3.5 h-3.5" />
      </div>
    </div>
  );
};
