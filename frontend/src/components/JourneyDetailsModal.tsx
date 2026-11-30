import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Clock,
  IndianRupee,
  Footprints,
  ChevronDown,
  ChevronUp,
  Sparkles,
  MapPin,
  Users,
  Navigation,
  MessageSquareWarning,
} from 'lucide-react';
import { JourneyOption, SurroundingStop } from '../types';
import { ModeIcon } from './ModeIcon';
import { AvailabilityConfidenceBadge, DataConfidenceBadge } from './DataConfidenceBadge';
import { ReportIssueModal } from './ReportIssueModal';
import { formatDistance } from '../services/routeProgress';
import { formatJourneyFareDisplay, formatLegFareDisplay, getFareStatusMeta } from '../services/fareUtils';

interface JourneyDetailsModalProps {
  journey: JourneyOption;
  onClose: () => void;
  onStartNavigation?: () => void;
  originFeeders?: SurroundingStop[];
  destinationFeeders?: SurroundingStop[];
}

export const JourneyDetailsModal: React.FC<JourneyDetailsModalProps> = ({
  journey,
  onClose,
  onStartNavigation,
  originFeeders = [],
  destinationFeeders = [],
}) => {
  const [expandedLegs, setExpandedLegs] = useState<Record<string, boolean>>({});
  const [showReportModal, setShowReportModal] = useState(false);

  const fareDisplay = formatJourneyFareDisplay(journey);
  const fareMeta = getFareStatusMeta(journey.fare_details?.fare_type);

  const toggleLegStops = (legId: string) => {
    setExpandedLegs((prev) => ({ ...prev, [legId]: !prev[legId] }));
  };

  const modalContent = (
    <div className="fixed inset-0 z-[1050] overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div
        className="relative w-full max-w-2xl rounded-3xl shadow-2xl border overflow-hidden flex flex-col max-h-[90dvh] k1-overlay-surface k1-animate-modal"
        style={{
          backgroundColor: 'var(--k1-bg-overlay)',
          borderColor: 'var(--k1-border-strong)',
          color: 'var(--k1-text-primary)',
        }}
      >
        {/* Header */}
        <div
          className="px-5 sm:px-6 py-4 flex items-center justify-between border-b"
          style={{ backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)' }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--k1-primary)' }}>
                Detailed Journey Itinerary
              </span>
              <span
                className="text-[10px] px-2 py-0.5 rounded-full font-semibold border"
                style={{
                  backgroundColor: 'var(--k1-primary-soft)',
                  color: 'var(--k1-primary)',
                  borderColor: 'var(--k1-border-strong)',
                }}
              >
                JIS: {journey.jis_score}/100
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold mt-0.5 truncate">{journey.title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close itinerary modal"
            className="p-2 rounded-full border transition-colors shrink-0"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Metrics Bar */}
        <div
          className="px-5 sm:px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{ backgroundColor: 'var(--k1-bg-canvas)', borderColor: 'var(--k1-border)' }}
        >
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 font-bold">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
              {journey.total_duration_minutes} min
            </span>
            <span className="flex items-center gap-1.5" style={{ color: fareMeta.textColor }}>
              <IndianRupee className="w-3.5 h-3.5" />
              {fareDisplay}
              <DataConfidenceBadge
                fareDetails={journey.fare_details}
                fareConfidence={journey.fare_confidence}
                dataConfidenceText={journey.data_confidence}
                compact
              />
              <AvailabilityConfidenceBadge
                availabilityConfidence={journey.availability_confidence}
                corridorVerificationStatus={journey.corridor_verification_status}
                compact
              />
            </span>
            <span className="flex items-center gap-1" style={{ color: 'var(--k1-text-secondary)' }}>
              <Footprints className="w-3.5 h-3.5" />
              {formatDistance(journey.total_walking_meters)} walk
            </span>
          </div>

          <span
            className="text-[11px] font-medium px-2.5 py-1 rounded-md border"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            {journey.fare_details?.pricing_source || journey.data_confidence}
            {journey.fare_details?.last_updated ? ` • Updated: ${journey.fare_details.last_updated}` : ''}
          </span>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          <div
            className="p-3.5 rounded-2xl border text-xs"
            style={{ backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)' }}
          >
            <div className="font-bold flex items-center gap-1.5 mb-1" style={{ color: 'var(--k1-primary)' }}>
              <Sparkles className="w-4 h-4" />
              Route & Fare Rationale
            </div>
            <p className="leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
              {journey.recommendation_reason}
            </p>
            {journey.warnings && journey.warnings.length > 0 && (
              <div
                data-testid="modal-journey-warnings"
                className="mt-2.5 rounded-xl p-3 border text-xs space-y-1"
                style={{
                  backgroundColor: 'var(--k1-amber-soft)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-amber)',
                }}
              >
                <div className="font-bold">Corridor & Coverage Notes</div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {journey.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
            {journey.fare_details?.fare_conditions && (
            <p className="text-[11px] mt-1.5 font-semibold" style={{ color: 'var(--k1-amber)' }}>
              Condition: {journey.fare_details.fare_conditions}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px]" style={{ color: 'var(--k1-text-muted)' }}>
              Spot a diverted bus stop or fare change? Cross-check official Metro circulars at mtp.indianrailways.gov.in or report locally.
            </p>
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--k1-bg-surface)',
                borderColor: 'var(--k1-border-strong)',
                color: 'var(--k1-primary)',
              }}
            >
              <MessageSquareWarning className="w-3 h-3" />
              <span>Report Incorrect Info</span>
            </button>
          </div>
          {showReportModal && (
            <ReportIssueModal
              defaultLocationOrRoute={journey.title}
              onClose={() => setShowReportModal(false)}
            />
          )}
        </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--k1-text-muted)' }}>
              Step-by-Step Multimodal Segments ({journey.legs.length})
            </h3>

            <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-400/25">
              {journey.legs.map((leg, index) => (
                <div key={leg.leg_id || index} className="relative">
                  <div
                    className="absolute -left-6 top-0 w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-bold"
                    style={{
                      backgroundColor: 'var(--k1-bg-surface)',
                      borderColor: 'var(--k1-primary)',
                      color: 'var(--k1-primary)',
                    }}
                  >
                    {index + 1}
                  </div>

                  <div
                    className="rounded-2xl p-4 border"
                    style={{ backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="p-2 rounded-lg border shrink-0"
                          style={{ backgroundColor: 'var(--k1-bg-surface)', borderColor: 'var(--k1-border)' }}
                        >
                          <ModeIcon mode={leg.mode} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{leg.line_name}</div>
                          <div className="text-[11px] flex items-center gap-1 mt-0.5" style={{ color: 'var(--k1-text-secondary)' }}>
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {leg.from_stop} → {leg.to_stop}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold">{leg.duration_minutes} min</span>
                        <div className="text-[11px] font-bold" style={{ color: 'var(--k1-amber)' }}>
                          {formatLegFareDisplay(leg)}
                        </div>
                      </div>
                    </div>

                    <p
                      className="text-xs mt-2.5 p-2.5 rounded-xl border leading-relaxed"
                      style={{
                        backgroundColor: 'var(--k1-bg-surface)',
                        borderColor: 'var(--k1-border)',
                        color: 'var(--k1-text-secondary)',
                      }}
                    >
                      {leg.instructions}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-3 text-[11px] font-medium" style={{ color: 'var(--k1-text-muted)' }}>
                      {leg.direction && (
                        <span
                          className="text-[10px] px-2 py-0.5 rounded font-semibold border"
                          style={{
                            backgroundColor: 'var(--k1-primary-soft)',
                            borderColor: 'var(--k1-border-strong)',
                            color: 'var(--k1-primary)',
                          }}
                        >
                          {leg.direction}
                        </span>
                      )}
                      {leg.stop_count ? <span>{leg.stop_count} stops</span> : null}
                      {leg.operator && <span>• {leg.operator}</span>}
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Freq: ~{leg.schedule_frequency_min}m
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" /> {leg.crowd_status}
                      </span>
                      {leg.distance_meters ? <span>{formatDistance(leg.distance_meters)}</span> : null}
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded border font-semibold"
                        style={{
                          backgroundColor: 'var(--k1-bg-surface)',
                          borderColor: 'var(--k1-border)',
                          color: 'var(--k1-primary)',
                        }}
                      >
                        {leg.fare_details?.fare_type?.toUpperCase() || leg.status_label}
                      </span>
                    </div>

                    {leg.intermediate_stops && leg.intermediate_stops.length > 0 && (
                      <div className="mt-3 pt-2 border-t" style={{ borderColor: 'var(--k1-border)' }}>
                        <button
                          type="button"
                          onClick={() => toggleLegStops(leg.leg_id)}
                          className="flex items-center gap-1 text-[11px] font-bold hover:underline"
                          style={{ color: 'var(--k1-primary)' }}
                        >
                          {expandedLegs[leg.leg_id] ? (
                            <>
                              Hide {leg.intermediate_stops.length} stops <ChevronUp className="w-3 h-3" />
                            </>
                          ) : (
                            <>
                              View {leg.intermediate_stops.length} intermediate stops{' '}
                              <ChevronDown className="w-3 h-3" />
                            </>
                          )}
                        </button>

                        {expandedLegs[leg.leg_id] && (
                          <div
                            className="mt-2 pl-3 py-1 space-y-1 border-l-2 text-[11px]"
                            style={{ borderColor: 'var(--k1-primary)', color: 'var(--k1-text-secondary)' }}
                          >
                            {leg.intermediate_stops.map((st, sidx) => (
                              <div key={sidx} className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--k1-primary)' }} />
                                <span>{st}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {(originFeeders.length > 0 || destinationFeeders.length > 0) && (
            <div className="pt-2 border-t" style={{ borderColor: 'var(--k1-border)' }}>
              <h3 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--k1-text-muted)' }}>
                Nearby Kolkata Transit Hubs
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {originFeeders.length > 0 && (
                  <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)' }}>
                    <div className="font-bold mb-1.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--k1-emerald)' }} /> Near Origin
                    </div>
                    <ul className="space-y-1.5" style={{ color: 'var(--k1-text-secondary)' }}>
                      {originFeeders.slice(0, 3).map((f) => (
                        <li key={f.id} className="text-[11px] leading-tight">
                          <span className="font-semibold" style={{ color: 'var(--k1-text-primary)' }}>{f.name}</span>
                          <span> ({formatDistance(f.distance_meters)} • {f.walking_min}m walk)</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {destinationFeeders.length > 0 && (
                  <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)' }}>
                    <div className="font-bold mb-1.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} /> Near Destination
                    </div>
                    <ul className="space-y-1.5" style={{ color: 'var(--k1-text-secondary)' }}>
                      {destinationFeeders.slice(0, 3).map((f) => (
                        <li key={f.id} className="text-[11px] leading-tight">
                          <span className="font-semibold" style={{ color: 'var(--k1-text-primary)' }}>{f.name}</span>
                          <span> ({formatDistance(f.distance_meters)} • {f.walking_min}m walk)</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-5 sm:px-6 py-3 border-t flex items-center justify-between gap-3 text-xs"
          style={{ backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-primary)',
            }}
          >
            Close
          </button>

          {onStartNavigation && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartNavigation();
              }}
              className="px-4 py-2 rounded-xl text-white font-bold flex items-center gap-1.5 transition-colors"
              style={{ backgroundColor: 'var(--k1-primary)' }}
            >
              <Navigation className="w-4 h-4" />
              <span>Start Live Navigation</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalContent;
  return createPortal(modalContent, document.body);
};
