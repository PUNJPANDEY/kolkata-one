import React from 'react';
import {
  Clock,
  IndianRupee,
  Footprints,
  Shuffle,
  ChevronRight,
  Check,
  Navigation,
} from 'lucide-react';
import { JourneyOption } from '../types';
import { ModeIcon } from './ModeIcon';
import { formatDistance } from '../services/routeProgress';

interface JourneyCardProps {
  journey: JourneyOption;
  isSelected: boolean;
  onSelect: () => void;
  onViewDetails: () => void;
  onStartNavigation?: () => void;
}

export const JourneyCard: React.FC<JourneyCardProps> = ({
  journey,
  isSelected,
  onSelect,
  onViewDetails,
  onStartNavigation,
}) => {
  const fd = journey.fare_details;
  const fareLabel =
    fd?.fare_min_inr && fd?.fare_max_inr && journey.primary_modes.includes('taxi')
      ? `₹${Math.round(fd.fare_min_inr)}–₹${Math.round(fd.fare_max_inr)}`
      : `₹${journey.total_fare_inr}`;

  const fareTypeLabel =
    fd?.fare_type === 'official'
      ? 'Official'
      : fd?.fare_type === 'calculated'
        ? 'Calculated'
        : 'Estimated';

  return (
    <div
      onClick={onSelect}
      className={`group relative rounded-2xl p-4 sm:p-5 transition-all duration-200 cursor-pointer border k1-animate-card ${
        isSelected
          ? 'bg-[#131F35] border-[#06D6C8] shadow-lg shadow-[#06D6C8]/10 ring-1 ring-[#06D6C8]/40'
          : 'bg-[#0D1627] hover:bg-[#131F35]/90 border-slate-800 hover:border-slate-700'
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {journey.is_recommended ? (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#06D6C8]/15 text-[#06D6C8] border border-[#06D6C8]/30 flex items-center gap-1">
              <Check className="w-3 h-3 stroke-[3]" />
              #1 Recommended
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-[#94A3B8]">
              Option #{journey.rank}
            </span>
          )}

          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-800/80 text-[#94A3B8] border border-slate-700 truncate max-w-[175px]">
            {journey.corridor_type}
          </span>
        </div>

        {/* JIS Score */}
        <div className="text-right shrink-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
            JIS Score
          </div>
          <div className="text-lg font-black text-[#F1F5F9] flex items-baseline justify-end gap-0.5 tabular-nums">
            <span>{journey.jis_score}</span>
            <span className="text-[10px] font-medium text-[#64748B]">/100</span>
          </div>
        </div>
      </div>

      {/* Title & Summary */}
      <h4 className="text-sm sm:text-base font-bold text-[#F1F5F9] group-hover:text-[#06D6C8] transition-colors">
        {journey.title}
      </h4>
      <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2 leading-relaxed">
        {journey.summary}
      </p>

      {/* Modes & Distance */}
      <div className="flex items-center justify-between gap-2 my-3 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {journey.primary_modes.map((mode, i) => (
            <span
              key={i}
              className="flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#070D19] border border-slate-700/80 text-[#F1F5F9] capitalize"
            >
              <ModeIcon mode={mode} className="w-3.5 h-3.5" />
              <span>{mode}</span>
            </span>
          ))}
        </div>

        {journey.total_distance_meters ? (
          <span className="text-[11px] font-bold text-[#94A3B8] tabular-nums">
            {formatDistance(journey.total_distance_meters)} total
          </span>
        ) : null}
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-800/80 text-center">
        <div className="bg-[#070D19]/70 p-2 rounded-xl border border-slate-800/60">
          <div className="flex items-center justify-center gap-1 text-[#64748B] text-[10px] font-semibold uppercase">
            <Clock className="w-3 h-3" /> Time
          </div>
          <div className="font-bold text-xs sm:text-sm text-[#F1F5F9] mt-0.5 tabular-nums">
            {journey.total_duration_minutes}m
          </div>
        </div>

        <div className="bg-[#070D19]/70 p-2 rounded-xl border border-[#F59E0B]/20">
          <div className="flex items-center justify-center gap-1 text-[#F59E0B] text-[10px] font-semibold uppercase">
            <IndianRupee className="w-3 h-3" /> {fareTypeLabel}
          </div>
          <div className="font-extrabold text-xs sm:text-sm text-[#F59E0B] mt-0.5 tabular-nums">
            {fareLabel}
          </div>
        </div>

        <div className="bg-[#070D19]/70 p-2 rounded-xl border border-slate-800/60">
          <div className="flex items-center justify-center gap-1 text-[#64748B] text-[10px] font-semibold uppercase">
            <Footprints className="w-3 h-3" /> Walk
          </div>
          <div className="font-bold text-xs sm:text-sm text-[#F1F5F9] mt-0.5 tabular-nums">
            {formatDistance(journey.total_walking_meters)}
          </div>
        </div>

        <div className="bg-[#070D19]/70 p-2 rounded-xl border border-slate-800/60">
          <div className="flex items-center justify-center gap-1 text-[#64748B] text-[10px] font-semibold uppercase">
            <Shuffle className="w-3 h-3" /> Shifts
          </div>
          <div className="font-bold text-xs sm:text-sm text-[#F1F5F9] mt-0.5 tabular-nums">
            {journey.total_transfers}
          </div>
        </div>
      </div>

      {/* Pricing Source Hint */}
      {fd?.pricing_source && (
        <div className="mt-2.5 text-[10px] text-[#64748B] truncate">
          Source: {fd.pricing_source}
        </div>
      )}

      {/* Action Footer */}
      <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onViewDetails();
          }}
          className="flex items-center gap-1 text-xs font-semibold text-[#94A3B8] hover:text-[#06D6C8] transition-colors py-1"
        >
          <span>Full Itinerary</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {onStartNavigation && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
              onStartNavigation();
            }}
            className="px-3.5 py-1.5 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-sm shadow-[#06D6C8]/20"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Start Navigation</span>
          </button>
        )}
      </div>
    </div>
  );
};
