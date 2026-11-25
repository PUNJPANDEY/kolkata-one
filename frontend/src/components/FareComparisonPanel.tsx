import React from 'react';
import { CheckCircle2, Ban, AlertTriangle, IndianRupee } from 'lucide-react';
import { ModeFeasibilityItem } from '../types';
import { ModeIcon } from './ModeIcon';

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

  const getFareTypeBadge = (fareType: string) => {
    switch (fareType) {
      case 'official':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            Official Tariff
          </span>
        );
      case 'calculated':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
            Calculated
          </span>
        );
      case 'estimated':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
            Estimated
          </span>
        );
      case 'live':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40">
            Live
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-700/60 text-slate-400 border border-slate-600/50">
            Unavailable
          </span>
        );
    }
  };

  return (
    <section
      aria-label="Transport Mode Feasibility and Fare Comparison"
      className="rounded-3xl bg-[#0D1627] border border-slate-800/90 p-5 sm:p-6 shadow-xl space-y-5 k1-animate-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#F59E0B]" />
            <h3 className="text-base sm:text-lg font-bold text-[#F1F5F9]">
              Fare Comparison & Route Feasibility Matrix
            </h3>
          </div>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Every Kolkata mode evaluated honestly — available corridors alongside modes you can’t take on this route.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-bold">
            {available.length} Feasible
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#E14D43]/15 text-rose-300 border border-[#E14D43]/30 font-bold">
            {unavailable.length} Unavailable
          </span>
        </div>
      </div>

      {/* Responsive Comparison Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-[#64748B] uppercase text-[10px] tracking-wider">
              <th className="py-2.5 px-3">Transport</th>
              <th className="py-2.5 px-3">Fare</th>
              <th className="py-2.5 px-3">Fare Type</th>
              <th className="py-2.5 px-3">Feasibility Status</th>
              <th className="py-2.5 px-3">Pricing Source / Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {feasibility.map((item) => {
              const isIncomplete =
                item.status === 'Route information incomplete' ||
                item.status === 'Live data unavailable';
              return (
                <tr
                  key={item.mode}
                  onClick={() => item.feasible && onFilterMode?.(item.mode)}
                  className={`transition-colors ${
                    item.feasible
                      ? 'hover:bg-[#131F35] cursor-pointer'
                      : 'bg-[#070D19]/40 opacity-75'
                  }`}
                >
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#131F35] border border-slate-700/80 flex items-center justify-center shrink-0">
                        <ModeIcon mode={item.mode} className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-[#F1F5F9]">{item.label}</div>
                        {item.estimated_duration_min ? (
                          <div className="text-[10px] text-[#06D6C8] font-semibold">
                            ~{item.estimated_duration_min} min
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3 font-extrabold tabular-nums">
                    {item.feasible ? (
                      <span className="text-[#F59E0B] text-sm">{item.fare_display}</span>
                    ) : (
                      <span className="text-slate-500">Unavailable</span>
                    )}
                  </td>

                  <td className="py-3 px-3">{getFareTypeBadge(item.fare_type)}</td>

                  <td className="py-3 px-3">
                    {item.feasible ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Available</span>
                      </span>
                    ) : isIncomplete ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.status}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400">
                        <Ban className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.status}</span>
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-[11px] text-[#94A3B8] max-w-xs leading-snug">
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
