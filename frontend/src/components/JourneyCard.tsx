import React from 'react';
import { Star, ArrowRight, Navigation, Clock } from 'lucide-react';
import { JourneyOption } from '../types';
import { ModeIcon } from './ModeIcon';
import { AvailabilityConfidenceBadge, DataConfidenceBadge } from './DataConfidenceBadge';
import { formatJourneyFareDisplay } from '../services/fareUtils';

interface JourneyCardProps {
  journey: JourneyOption;
  isSelected: boolean;
  onSelect: () => void;
  onViewDetails: () => void;
  onStartNavigation?: () => void;
  tradeOffTag?: string | null;
}

export const JourneyCard: React.FC<JourneyCardProps> = ({
  journey,
  isSelected,
  onSelect,
  onViewDetails,
  onStartNavigation,
  tradeOffTag,
}) => {
  const fd = journey.fare_details;
  const fareLabel = formatJourneyFareDisplay(journey);
  const fareSource = fd?.pricing_source || 'Kolkata One Tariff Reference';
  const lastUpdated = fd?.last_updated;

  const primaryMode = journey.primary_modes[0] || 'bus';

  return (
    <div
      onClick={onSelect}
      className="group relative rounded-2xl p-4 transition-all duration-200 cursor-pointer border k1-glass-panel k1-animate-card flex flex-col justify-between"
      style={{
        backgroundColor: 'var(--k1-bg-surface)',
        borderColor: isSelected
          ? 'var(--k1-primary)'
          : journey.is_recommended
            ? 'var(--k1-border-strong)'
            : 'var(--k1-border)',
        boxShadow: isSelected ? 'var(--k1-shadow-pill)' : 'var(--k1-shadow-card)',
      }}
    >
      {/* Top highlight pills: Best Option + Route Trade-off */}
      {(journey.is_recommended || tradeOffTag) && (
        <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
          {journey.is_recommended && (
            <div
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-white"
              style={{ backgroundColor: 'var(--k1-primary)' }}
            >
              <Star className="w-2.5 h-2.5 fill-current" />
              <span>Best Option</span>
            </div>
          )}
          {tradeOffTag && (
            <span
              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border-strong)',
                color: 'var(--k1-text-primary)',
              }}
            >
              {tradeOffTag}
            </span>
          )}
        </div>
      )}

      {/* Top Section: Mode Icon + Mode Name & Duration + Transfers */}
      <div className="flex items-start gap-3">
        <div
          className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
          style={{
            backgroundColor: 'var(--k1-bg-elevated)',
            borderColor: 'var(--k1-border)',
          }}
        >
          <ModeIcon mode={primaryMode} className="w-6 h-6" />
        </div>

        <div className="min-w-0 flex-1">
          <h4
            className="text-sm font-extrabold leading-snug line-clamp-2"
            style={{ color: 'var(--k1-text-primary)' }}
          >
            {journey.title}
          </h4>

          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-semibold mt-1" style={{ color: 'var(--k1-text-secondary)' }}>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" /> ≈ {journey.total_duration_minutes} min
            </span>
            {typeof journey.total_distance_meters === 'number' && journey.total_distance_meters >= 300 && (
              <>
                <span>•</span>
                <span>{(journey.total_distance_meters / 1000).toFixed(1)} km</span>
              </>
            )}
            <span>•</span>
            <span>
              {journey.total_transfers === 0
                ? 'No transfer'
                : `${journey.total_transfers} transfer${journey.total_transfers > 1 ? 's' : ''}`}
            </span>
            {journey.total_walking_meters > 0 && (
              <>
                <span>•</span>
                <span>{journey.total_walking_meters}m walk</span>
              </>
            )}
          </div>

          {(() => {
            const coreLegs = journey.legs.filter((l) => l.mode !== 'walking');
            const lead = coreLegs[0];
            if (!lead) return null;
            const hint =
              lead.mode === 'metro'
                ? `${lead.from_stop.replace(' Metro Station', '')} → ${
                    lead.to_stop.replace(' Metro Station', '')
                  }${lead.stop_count ? ` (${lead.stop_count} stops)` : ''}${
                    lead.direction ? ` • ${lead.direction}` : ''
                  }`
                : lead.mode === 'bus' && lead.route_number
                ? `Route ${lead.route_number} (${lead.direction || 'Verified Bus'})${
                    lead.stop_count ? ` • ${lead.stop_count} stops` : ''
                  }`
                : lead.mode === 'auto'
                ? `${lead.from_stop} → ${lead.to_stop}${
                    lead.service_category?.includes('Partially') ? ' • Partially verified' : ' • Confirmed stand'
                  }`
                : journey.summary;
            return (
              <p
                className="text-[11px] mt-1 line-clamp-1 font-medium"
                style={{ color: 'var(--k1-primary)' }}
                title={hint}
              >
                {hint}
              </p>
            );
          })()}
        </div>
      </div>

      {/* Bottom Row: Large Fare, Explicit Status, Source, Updated Time & CTAs */}
      <div
        className="mt-4 pt-3 border-t space-y-2"
        style={{ borderColor: 'var(--k1-border)' }}
      >
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-lg sm:text-xl font-black leading-none tabular-nums whitespace-nowrap" style={{ color: 'var(--k1-text-primary)' }}>
              {fareLabel}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <DataConfidenceBadge
                fareDetails={fd}
                fareConfidence={journey.fare_confidence}
                dataConfidenceText={journey.data_confidence}
                compact
              />
              <AvailabilityConfidenceBadge
                availabilityConfidence={journey.availability_confidence}
                corridorVerificationStatus={journey.corridor_verification_status}
                compact
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onStartNavigation && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect();
                  onStartNavigation();
                }}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--k1-primary)',
                  color: '#FFFFFF',
                }}
              >
                <Navigation className="w-3 h-3" />
                <span>Navigate</span>
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onViewDetails();
              }}
              aria-label="Inspect route details"
              className="w-8 h-8 rounded-full border flex items-center justify-center transition-colors"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-primary)',
              }}
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {journey.warnings && journey.warnings.length > 0 && (
          <div
            data-testid="journey-warnings"
            className="text-[10px] leading-snug px-2.5 py-1.5 rounded-lg border"
            style={{
              backgroundColor: 'var(--k1-amber-soft)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-amber)',
            }}
          >
            {journey.warnings[0]}
          </div>
        )}

        <div
          className="text-[10px] leading-snug pt-1.5 border-t space-y-0.5"
          style={{ borderColor: 'var(--k1-border)', color: 'var(--k1-text-muted)' }}
        >
          <div className="truncate" title={fareSource}>
            <span className="font-semibold">Source:</span> {fareSource}
          </div>
          {lastUpdated && (
            <div className="truncate">
              <span className="font-semibold">Updated:</span> {lastUpdated}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
