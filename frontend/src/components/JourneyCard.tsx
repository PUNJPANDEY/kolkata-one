import React from 'react';
import { 
  Clock, 
  IndianRupee, 
  Footprints, 
  Shuffle, 
  ChevronRight, 
  Train, 
  Bus, 
  Ship, 
  Zap,
  Check
} from 'lucide-react';
import { JourneyOption } from '../types';

interface JourneyCardProps {
  journey: JourneyOption;
  isSelected: boolean;
  onSelect: () => void;
  onViewDetails: () => void;
}

export const JourneyCard: React.FC<JourneyCardProps> = ({
  journey,
  isSelected,
  onSelect,
  onViewDetails
}) => {
  const getModeIcon = (mode: string) => {
    switch (mode.toLowerCase()) {
      case 'metro': return <Train className="w-3.5 h-3.5 text-[#16B8A6]" />;
      case 'bus': return <Bus className="w-3.5 h-3.5 text-[#FFAA45]" />;
      case 'ferry': return <Ship className="w-3.5 h-3.5 text-[#0284C7]" />;
      case 'train': return <Train className="w-3.5 h-3.5 text-[#102A43]" />;
      case 'auto': return <Zap className="w-3.5 h-3.5 text-purple-600" />;
      default: return <Footprints className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  return (
    <div 
      onClick={onSelect}
      className={`group relative rounded-2xl p-4 sm:p-5 transition-all cursor-pointer border ${
        isSelected 
          ? 'bg-white border-[#16B8A6] shadow-md ring-2 ring-[#16B8A6]/20' 
          : 'bg-white/80 hover:bg-white border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-sm'
      }`}
    >
      {/* Top Bar with Badges and JIS Score */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          {journey.is_recommended ? (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-[#16B8A6] border border-teal-200 flex items-center gap-1">
              <Check className="w-3 h-3 stroke-[3]" />
              #1 Top Recommendation
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
              Option #{journey.rank}
            </span>
          )}

          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200">
            {journey.corridor_type}
          </span>
        </div>

        {/* JIS Score Badge */}
        <div className="text-right shrink-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">JIS Score</div>
          <div className="text-lg font-black text-[#102A43] flex items-baseline justify-end gap-0.5">
            <span>{journey.jis_score}</span>
            <span className="text-[10px] font-medium text-slate-400">/100</span>
          </div>
        </div>
      </div>

      {/* Route Title & Summary */}
      <h4 className="text-sm sm:text-base font-bold text-[#102A43] group-hover:text-[#16B8A6] transition-colors">
        {journey.title}
      </h4>
      <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
        {journey.summary}
      </p>

      {/* Modes Involved Pills */}
      <div className="flex items-center gap-2 my-3 flex-wrap">
        <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Modes:</span>
        {journey.primary_modes.map((mode, i) => (
          <span 
            key={i} 
            className="flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-700 capitalize"
          >
            {getModeIcon(mode)}
            <span>{mode}</span>
          </span>
        ))}
      </div>

      {/* Core Key Metrics Grid */}
      <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 text-center">
        <div className="bg-slate-50/70 p-2 rounded-xl">
          <div className="flex items-center justify-center gap-1 text-slate-400 text-[10px] font-semibold uppercase">
            <Clock className="w-3 h-3 text-slate-500" /> Time
          </div>
          <div className="font-bold text-xs sm:text-sm text-[#102A43] mt-0.5">
            {journey.total_duration_minutes}m
          </div>
        </div>

        <div className="bg-slate-50/70 p-2 rounded-xl">
          <div className="flex items-center justify-center gap-1 text-slate-400 text-[10px] font-semibold uppercase">
            <IndianRupee className="w-3 h-3 text-emerald-600" /> Fare
          </div>
          <div className="font-bold text-xs sm:text-sm text-emerald-700 mt-0.5">
            ₹{journey.total_fare_inr}
          </div>
        </div>

        <div className="bg-slate-50/70 p-2 rounded-xl">
          <div className="flex items-center justify-center gap-1 text-slate-400 text-[10px] font-semibold uppercase">
            <Footprints className="w-3 h-3 text-slate-500" /> Walk
          </div>
          <div className="font-bold text-xs sm:text-sm text-slate-700 mt-0.5">
            {journey.total_walking_meters}m
          </div>
        </div>

        <div className="bg-slate-50/70 p-2 rounded-xl">
          <div className="flex items-center justify-center gap-1 text-slate-400 text-[10px] font-semibold uppercase">
            <Shuffle className="w-3 h-3 text-slate-500" /> Transfers
          </div>
          <div className="font-bold text-xs sm:text-sm text-slate-700 mt-0.5">
            {journey.total_transfers}
          </div>
        </div>
      </div>

      {/* Card Action footer */}
      <div className="mt-3 pt-3 flex items-center justify-between text-xs">
        <span className="text-[11px] text-slate-400 font-medium truncate max-w-[200px]">
          {journey.data_confidence.split('(')[0].trim()}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onViewDetails();
          }}
          className="flex items-center gap-1 text-xs font-semibold text-[#16B8A6] hover:text-[#0D9488] transition-colors"
        >
          View Full Itinerary
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
