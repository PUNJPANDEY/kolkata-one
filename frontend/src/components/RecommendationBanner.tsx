import React from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRightLeft,
  Award,
  Navigation,
} from 'lucide-react';
import { JourneyOption } from '../types';

interface RecommendationBannerProps {
  recommendedOption: JourneyOption;
  preference: string;
  onStartNavigation?: () => void;
}

export const RecommendationBanner: React.FC<RecommendationBannerProps> = ({
  recommendedOption,
  preference,
  onStartNavigation,
}) => {
  const fd = recommendedOption.fare_details;
  const fareDisplay =
    fd?.fare_min_inr && fd?.fare_max_inr && recommendedOption.primary_modes.includes('taxi')
      ? `₹${Math.round(fd.fare_min_inr)}–₹${Math.round(fd.fare_max_inr)}`
      : `₹${recommendedOption.total_fare_inr}`;

  return (
    <div className="bg-gradient-to-br from-[#0D1627] to-[#131F35] text-[#F1F5F9] rounded-3xl p-5 sm:p-6 shadow-xl border border-[#06D6C8]/30 k1-animate-card">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#06D6C8]/15 border border-[#06D6C8]/40 flex items-center justify-center text-[#06D6C8] shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] uppercase tracking-wider font-extrabold text-[#06D6C8]">
                Top Pick • {preference}
              </span>
              <span className="bg-[#06D6C8]/15 text-[#06D6C8] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#06D6C8]/30">
                JIS: {recommendedOption.jis_score}/100
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white mt-0.5 truncate">
              {recommendedOption.title}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-[#070D19] border border-slate-700 font-semibold text-white">
            {recommendedOption.total_duration_minutes} min
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#F59E0B]/15 text-[#F59E0B] font-extrabold border border-[#F59E0B]/30">
            {fareDisplay}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#070D19] border border-slate-700 font-semibold text-[#94A3B8]">
            {recommendedOption.total_transfers} transfers
          </span>
          {onStartNavigation && (
            <button
              type="button"
              onClick={onStartNavigation}
              className="px-3.5 py-1.5 rounded-lg bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] font-extrabold flex items-center gap-1.5 transition-all active:scale-[0.98]"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Navigate</span>
            </button>
          )}
        </div>
      </div>

      {/* Explanation Narrative */}
      <div className="mt-4 text-xs sm:text-sm text-[#94A3B8] leading-relaxed bg-[#070D19]/70 p-3.5 rounded-xl border border-slate-800 flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-[#06D6C8] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#F1F5F9]">Why this route: </span>
          {recommendedOption.recommendation_reason}
          {fd?.pricing_source && (
            <span className="block text-[11px] text-[#F59E0B] mt-1 font-medium">
              Fare ({fd.fare_type}): {fd.pricing_source}
            </span>
          )}
        </div>
      </div>

      {/* Advantages & Trade-offs */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3">
          <div className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Advantages
          </div>
          <ul className="space-y-1 text-xs text-slate-300">
            {recommendedOption.advantages.map((adv, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold">•</span>
                <span>{adv}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/25 rounded-xl p-3">
          <div className="text-[11px] font-bold text-[#F59E0B] uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
            <AlertCircle className="w-3.5 h-3.5" />
            Trade-offs
          </div>
          <ul className="space-y-1 text-xs text-slate-300">
            {recommendedOption.disadvantages.length > 0 ? (
              recommendedOption.disadvantages.map((dis, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-[#F59E0B] font-bold">•</span>
                  <span>{dis}</span>
                </li>
              ))
            ) : (
              <li className="text-[#94A3B8] italic">No major trade-off identified.</li>
            )}
          </ul>
        </div>

        <div className="bg-[#070D19]/70 border border-slate-800 rounded-xl p-3">
          <div className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#06D6C8]" />
            Sacrifice Summary
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {recommendedOption.sacrifices}
          </p>
        </div>
      </div>
    </div>
  );
};
