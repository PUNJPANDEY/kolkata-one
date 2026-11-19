import React from 'react';
import { Sparkles, CheckCircle2, AlertCircle, ArrowRightLeft, Award } from 'lucide-react';
import { JourneyOption } from '../types';

interface RecommendationBannerProps {
  recommendedOption: JourneyOption;
  preference: string;
}

export const RecommendationBanner: React.FC<RecommendationBannerProps> = ({
  recommendedOption,
  preference
}) => {
  return (
    <div className="bg-gradient-to-br from-[#102A43] via-[#173B57] to-[#0F2942] text-white rounded-2xl p-5 sm:p-6 shadow-lg border border-teal-500/30 relative overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-[#16B8A6]/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-700/60">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#16B8A6] flex items-center justify-center text-white shadow-md shadow-[#16B8A6]/30">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-extrabold text-teal-300">
                AI Recommendation • {preference}
              </span>
              <span className="bg-teal-400/20 text-teal-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-teal-400/40">
                JIS Score: {recommendedOption.jis_score}/100
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
              {recommendedOption.title}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="px-2.5 py-1 rounded-md bg-white/10 font-semibold text-white">
            ⏱ {recommendedOption.total_duration_minutes} min
          </span>
          <span className="px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
            ₹{recommendedOption.total_fare_inr}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-white/10 font-semibold text-white">
            🔄 {recommendedOption.total_transfers} transfers
          </span>
        </div>
      </div>

      {/* Explanation Narrative */}
      <div className="mt-4 text-xs sm:text-sm text-slate-200 leading-relaxed font-normal bg-white/5 p-3.5 rounded-xl border border-white/10">
        <div className="flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-white">Why this route? </span>
            {recommendedOption.recommendation_reason}
          </div>
        </div>
      </div>

      {/* Advantages and Trade-offs Grid */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Advantages */}
        <div className="bg-emerald-950/40 border border-emerald-800/50 rounded-xl p-3">
          <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Key Advantages
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {recommendedOption.advantages.map((adv, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold">•</span>
                <span>{adv}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Disadvantages / Trade-offs */}
        <div className="bg-amber-950/40 border border-amber-800/50 rounded-xl p-3">
          <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <AlertCircle className="w-3.5 h-3.5" />
            Trade-offs
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {recommendedOption.disadvantages.length > 0 ? (
              recommendedOption.disadvantages.map((dis, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>{dis}</span>
                </li>
              ))
            ) : (
              <li className="text-slate-400 italic">No significant drawback noted.</li>
            )}
          </ul>
        </div>

        {/* What You Sacrifice */}
        <div className="bg-slate-900/60 border border-slate-700/60 rounded-xl p-3">
          <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <ArrowRightLeft className="w-3.5 h-3.5 text-teal-400" />
            Commuter Sacrifice
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {recommendedOption.sacrifices}
          </p>
        </div>
      </div>
    </div>
  );
};
