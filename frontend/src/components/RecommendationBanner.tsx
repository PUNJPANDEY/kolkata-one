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
    <div
      className="rounded-3xl p-5 sm:p-6 border k1-animate-card"
      style={{
        backgroundColor: 'var(--k1-bg-surface)',
        borderColor: 'var(--k1-border-strong)',
        boxShadow: 'var(--k1-shadow-card)',
        color: 'var(--k1-text-primary)',
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
        style={{ borderColor: 'var(--k1-border)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--k1-primary-soft)', color: 'var(--k1-primary)' }}
          >
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="text-[11px] uppercase tracking-wider font-extrabold"
                style={{ color: 'var(--k1-primary)' }}
              >
                Top Pick • {preference}
              </span>
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  color: 'var(--k1-text-primary)',
                }}
              >
                JIS: {recommendedOption.jis_score}/100
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold mt-0.5 truncate">
              {recommendedOption.title}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className="px-2.5 py-1 rounded-lg font-bold border"
            style={{
              backgroundColor: 'var(--k1-bg-elevated)',
              borderColor: 'var(--k1-border)',
            }}
          >
            {recommendedOption.total_duration_minutes} min
          </span>
          <span
            className="px-2.5 py-1 rounded-lg font-extrabold"
            style={{
              backgroundColor: 'var(--k1-amber-soft)',
              color: 'var(--k1-amber)',
            }}
          >
            {fareDisplay}
          </span>
          {onStartNavigation && (
            <button
              type="button"
              onClick={onStartNavigation}
              className="px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-transform active:scale-95 text-white"
              style={{ backgroundColor: 'var(--k1-primary)' }}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Start Navigation</span>
            </button>
          )}
        </div>
      </div>

      <div
        className="mt-4 text-xs sm:text-sm leading-relaxed p-3.5 rounded-xl border flex items-start gap-2"
        style={{
          backgroundColor: 'var(--k1-bg-elevated)',
          borderColor: 'var(--k1-border)',
          color: 'var(--k1-text-secondary)',
        }}
      >
        <Sparkles className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-primary)' }} />
        <div>
          <span className="font-bold" style={{ color: 'var(--k1-text-primary)' }}>
            Why this route:{' '}
          </span>
          {recommendedOption.recommendation_reason}
          {fd?.pricing_source && (
            <span className="block text-[11px] mt-1 font-semibold" style={{ color: 'var(--k1-amber)' }}>
              Fare ({fd.fare_type}): {fd.pricing_source}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div
          className="rounded-xl p-3 border"
          style={{
            backgroundColor: 'var(--k1-emerald-soft)',
            borderColor: 'var(--k1-border)',
          }}
        >
          <div
            className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1.5"
            style={{ color: 'var(--k1-emerald)' }}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Advantages
          </div>
          <ul className="space-y-1 text-xs" style={{ color: 'var(--k1-text-secondary)' }}>
            {recommendedOption.advantages.map((adv, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="font-bold" style={{ color: 'var(--k1-emerald)' }}>•</span>
                <span>{adv}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="rounded-xl p-3 border"
          style={{
            backgroundColor: 'var(--k1-amber-soft)',
            borderColor: 'var(--k1-border)',
          }}
        >
          <div
            className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1.5"
            style={{ color: 'var(--k1-amber)' }}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Trade-offs
          </div>
          <ul className="space-y-1 text-xs" style={{ color: 'var(--k1-text-secondary)' }}>
            {recommendedOption.disadvantages.length > 0 ? (
              recommendedOption.disadvantages.map((dis, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="font-bold" style={{ color: 'var(--k1-amber)' }}>•</span>
                  <span>{dis}</span>
                </li>
              ))
            ) : (
              <li className="italic">No major trade-off identified.</li>
            )}
          </ul>
        </div>

        <div
          className="rounded-xl p-3 border"
          style={{
            backgroundColor: 'var(--k1-bg-elevated)',
            borderColor: 'var(--k1-border)',
          }}
        >
          <div
            className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1.5"
            style={{ color: 'var(--k1-text-muted)' }}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
            Sacrifice Summary
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
            {recommendedOption.sacrifices}
          </p>
        </div>
      </div>
    </div>
  );
};
