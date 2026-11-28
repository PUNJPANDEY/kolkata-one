import React from 'react';
import { CheckCircle2, Ban, AlertTriangle, IndianRupee } from 'lucide-react';
import { ModeFeasibilityItem } from '../types';
import { ModeIcon } from './ModeIcon';
import { DataConfidenceBadge } from './DataConfidenceBadge';
import { getFareStatusMeta } from '../services/fareUtils';

interface FareComparisonPanelProps {
  feasibility: ModeFeasibilityItem[];
  onFilterMode?: (mode: string) => void;
}

export const FareComparisonPanel: React.FC<FareComparisonPanelProps> = ({
  feasibility,
  onFilterMode,
}) => {
  if (!feasibility || feasibility.length === 0) return null;

  const available = feasibility.filter((item) => item.feasible);
  const unavailable = feasibility.filter((item) => !item.feasible);

  return (
    <section
      aria-label="Transport Mode Feasibility and Fare Comparison"
      className="rounded-3xl border p-5 sm:p-6 space-y-5 k1-glass-panel k1-animate-card"
      style={{
        backgroundColor: 'var(--k1-bg-surface)',
        borderColor: 'var(--k1-border)',
        boxShadow: 'var(--k1-shadow-card)',
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b pb-4"
        style={{ borderColor: 'var(--k1-border)' }}
      >
        <div>
          <div className="flex items-center gap-2">
            <IndianRupee className="w-4 h-4" style={{ color: 'var(--k1-primary)' }} />
            <h3 className="text-base sm:text-lg font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
              Fare Comparison & Mode Feasibility
            </h3>
          </div>
          <p className="text-xs mt-0.5" style={{ color: 'var(--k1-text-secondary)' }}>
            Honest evaluation of all 8 Kolkata modes — distinguishing usable routes from modes you can’t take on this trip.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span
            className="px-2.5 py-1 rounded-full font-bold"
            style={{ backgroundColor: 'var(--k1-emerald-soft)', color: 'var(--k1-emerald)' }}
          >
            {available.length} Available
          </span>
          <span
            className="px-2.5 py-1 rounded-full font-bold"
            style={{ backgroundColor: 'var(--k1-primary-soft)', color: 'var(--k1-primary)' }}
          >
            {unavailable.length} Unavailable
          </span>
        </div>
      </div>

      {/* Compact Infeasible / "Can't Go" Quick Cards Row for immediate visibility */}
      {unavailable.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {unavailable.slice(0, 4).map((item) => (
            <div
              key={item.mode}
              className="p-3 rounded-2xl border flex items-start gap-2.5 opacity-80"
              style={{
                backgroundColor: 'var(--k1-bg-muted)',
                borderColor: 'var(--k1-border)',
              }}
            >
              <Ban className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-text-muted)' }} />
              <div className="min-w-0">
                <div className="text-xs font-bold truncate" style={{ color: 'var(--k1-text-primary)' }}>
                  {item.label}
                </div>
                <div className="text-[10px] font-bold" style={{ color: 'var(--k1-primary)' }}>
                  This route is currently unavailable.
                </div>
                <div className="text-[10px] mt-0.5 line-clamp-2 leading-tight" style={{ color: 'var(--k1-text-muted)' }}>
                  {item.reason}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Comparison Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr
              className="border-b uppercase text-[10px] tracking-wider"
              style={{ borderColor: 'var(--k1-border)', color: 'var(--k1-text-muted)' }}
            >
              <th className="py-2.5 px-3">Transport</th>
              <th className="py-2.5 px-3">Fare</th>
              <th className="py-2.5 px-3">Fare Label</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Pricing Source / Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--k1-border)' }}>
            {feasibility.map((item) => {
              const ft = getFareStatusMeta(item.fare_type);
              const isIncomplete =
                item.status === 'Route information incomplete' ||
                item.status === 'Live data unavailable';
              return (
                <tr
                  key={item.mode}
                  onClick={() => item.feasible && onFilterMode?.(item.mode)}
                  className={item.feasible ? 'cursor-pointer transition-colors hover:opacity-90' : 'opacity-70'}
                  style={{
                    backgroundColor: item.feasible ? 'transparent' : 'var(--k1-bg-muted)',
                  }}
                >
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--k1-bg-elevated)',
                          borderColor: 'var(--k1-border)',
                        }}
                      >
                        <ModeIcon mode={item.mode} className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold" style={{ color: 'var(--k1-text-primary)' }}>
                          {item.label}
                        </div>
                        {item.estimated_duration_min ? (
                          <div className="text-[10px] font-semibold" style={{ color: 'var(--k1-blue)' }}>
                            ≈ {item.estimated_duration_min} min
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3 font-extrabold tabular-nums">
                    {item.feasible ? (
                      <span className="text-sm" style={{ color: 'var(--k1-text-primary)' }}>
                        {item.fare_display}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--k1-text-muted)' }}>Unavailable</span>
                    )}
                  </td>

                  <td className="py-3 px-3">
                    {item.feasible ? (
                      <DataConfidenceBadge
                        fareDetails={{
                          fare_type: item.fare_type,
                          pricing_source: item.pricing_source,
                          fare_conditions: item.reason,
                          last_updated: '',
                        }}
                        compact
                      />
                    ) : (
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap"
                        style={{ backgroundColor: ft.bgColor, color: ft.textColor }}
                      >
                        {ft.label}
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3">
                    {item.feasible ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: 'var(--k1-emerald)' }}>
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Route Available</span>
                      </span>
                    ) : isIncomplete ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: 'var(--k1-amber)' }}>
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>This route is currently unavailable.</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: 'var(--k1-primary)' }}>
                        <Ban className="w-3.5 h-3.5 shrink-0" />
                        <span>This route is currently unavailable.</span>
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-[11px] max-w-xs leading-snug" style={{ color: 'var(--k1-text-secondary)' }}>
                    {item.feasible ? item.pricing_source : item.reason}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
