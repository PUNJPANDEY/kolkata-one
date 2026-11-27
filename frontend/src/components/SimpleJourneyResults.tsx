import React from 'react';
import {
  CheckCircle2,
  Ban,
  Clock,
  IndianRupee,
  MapPin,
  Navigation,
  Map as MapIcon,
  ArrowRight,
  Repeat,
  Info,
} from 'lucide-react';
import { JourneyOption, ModeFeasibilityItem } from '../types';
import { ModeIcon } from './ModeIcon';
import { formatJourneyFareDisplay, getFareStatusMeta } from '../services/fareUtils';

interface SimpleJourneyResultsProps {
  options: JourneyOption[];
  feasibility: ModeFeasibilityItem[];
  selectedJourney: JourneyOption | null;
  onSelectJourney: (opt: JourneyOption) => void;
  onShowOnMap: (opt: JourneyOption) => void;
  onStartGuide: (opt: JourneyOption) => void;
}

function getFriendlyModeName(mode: string): string {
  switch (mode.toLowerCase()) {
    case 'metro':
      return 'Metro Train';
    case 'bus':
      return 'City Bus';
    case 'taxi':
      return 'Yellow Taxi or Cab';
    case 'auto':
      return 'Shared Auto / Toto';
    case 'ferry':
      return 'River Ferry Boat';
    case 'train':
      return 'Local Train';
    case 'tram':
      return 'Heritage Tram';
    case 'walking':
      return 'Walking';
    default:
      return mode;
  }
}

function buildStepInstructions(journey: JourneyOption): string[] {
  if (!journey.legs || journey.legs.length === 0) {
    return [`Travel toward your destination (estimated ${journey.total_duration_minutes} minutes).`];
  }
  return journey.legs.map((leg, idx) => {
    const modeLabel = getFriendlyModeName(leg.mode);
    const dur = `${leg.duration_minutes} min`;
    if (leg.mode === 'walking') {
      return `Walk ${leg.walking_meters ? `${leg.walking_meters}m ` : ''}from ${leg.from_stop} to ${leg.to_stop} (about ${dur}).`;
    }
    const action = idx === 0 ? 'Board' : 'Switch to';
    const serviceBadge =
      leg.mode === 'bus' && leg.route_number
        ? `Bus ${leg.route_number}`
        : leg.mode === 'metro' && leg.route_number
        ? `${leg.route_number} Metro`
        : modeLabel;
    const dirPart = leg.direction ? ` (${leg.direction})` : '';
    const stopsPart = leg.stop_count ? `, ride ${leg.stop_count} stop${leg.stop_count > 1 ? 's' : ''} and` : ' and';
    return `${action} ${serviceBadge}${dirPart} at ${leg.from_stop}${stopsPart} get off at ${leg.to_stop} (about ${dur}).`;
  });
}

function getTransferPlainText(transfers: number): string {
  if (transfers === 0) return 'No transfers — single vehicle all the way';
  if (transfers === 1) return '1 transfer (change vehicle once on the way)';
  return `${transfers} transfers (change vehicle ${transfers} times on the way)`;
}

function simplifyUnavailableReason(item: ModeFeasibilityItem): string {
  const m = item.mode.toLowerCase();
  if (m === 'tram') {
    return 'This route is currently unavailable. Heritage trams only run between Esplanade and College Street.';
  }
  if (m === 'ferry') {
    return 'This route is currently unavailable. River ferries only operate between riverfront ghats such as Howrah Ghat and Fairlie Place.';
  }
  if (m === 'train') {
    return 'This route is currently unavailable. Local trains only serve mapped railway stations such as Sealdah, Bidhannagar, and Dum Dum.';
  }
  if (m === 'metro') {
    return 'This route is currently unavailable. No metro station is within walking or quick auto reach of both places.';
  }
  if (m === 'bus') {
    return 'This route is currently unavailable. No confirmed public bus route connects these two places directly.';
  }
  if (m === 'walking') {
    return 'This route is currently unavailable. The distance is too long to walk safely.';
  }
  return 'This route is currently unavailable. Service does not cover this journey.';
}

/**
 * Friendly, accessible plain-English travel cards for Simple Mode.
 * Shows clear steps, transfers, duration, honest fare label + source/updated time,
 * and plain explanations whenever transport options are unavailable.
 */
export const SimpleJourneyResults: React.FC<SimpleJourneyResultsProps> = ({
  options,
  feasibility,
  selectedJourney,
  onSelectJourney,
  onShowOnMap,
  onStartGuide,
}) => {
  const unavailableItems = feasibility.filter((f) => !f.feasible);
  const onlyCabAvailable =
    options.length > 0 &&
    options.every((opt) => opt.primary_modes.every((m) => m === 'taxi' || m === 'walking'));

  return (
    <div className="space-y-6" data-testid="simple-journey-results">
      {onlyCabAvailable && (
        <div
          className="rounded-2xl p-4 border flex items-start gap-3 text-sm"
          style={{
            backgroundColor: 'var(--k1-amber-soft)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-primary)',
          }}
        >
          <Info className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--k1-amber)' }} />
          <p>
            <strong>No direct public transit route was found</strong> between these two points, so public bus, train, metro, tram, and ferry are marked unavailable below. The cab option below is available with its estimated fare range.
          </p>
        </div>
      )}

      {options.length === 0 ? (
        <div
          className="rounded-3xl p-6 sm:p-8 border text-center space-y-2"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-primary)',
          }}
        >
          <p className="text-base font-bold">
            No travel options found for those two places yet.
          </p>
          <p className="text-sm" style={{ color: 'var(--k1-text-secondary)' }}>
            Please check both names or choose another place inside Kolkata.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {options.map((opt, idx) => {
            const firstLeg = opt.legs[0];
            const lastLeg = opt.legs[opt.legs.length - 1];
            const isSelected = selectedJourney?.route_id === opt.route_id;
            const fd = opt.fare_details;
            const fareStatus = getFareStatusMeta(fd?.fare_type);
            const costLabel = formatJourneyFareDisplay(opt, {
              plainFreeText: true,
              plainRangeJoiner: ' to ',
            });
            const fareSource = fd?.pricing_source || 'Kolkata One Fare Reference';
            const steps = buildStepInstructions(opt);

            const mainMode = opt.primary_modes[0] || 'bus';
            const friendlyTitle =
              opt.primary_modes.length > 1
                ? opt.primary_modes.map(getFriendlyModeName).join(' + ')
                : getFriendlyModeName(mainMode);

            return (
              <div
                key={opt.route_id}
                onClick={() => onSelectJourney(opt)}
                className="rounded-3xl p-5 sm:p-6 border transition-all cursor-pointer space-y-4"
                style={{
                  backgroundColor: 'var(--k1-bg-surface)',
                  borderColor: isSelected || idx === 0 ? 'var(--k1-primary)' : 'var(--k1-border)',
                  boxShadow: isSelected ? 'var(--k1-shadow-pill)' : 'var(--k1-shadow-card)',
                }}
              >
                {/* Header Row: Transport Type + Availability Badge */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--k1-bg-elevated)',
                        borderColor: 'var(--k1-border)',
                      }}
                    >
                      <ModeIcon mode={mainMode} className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className="text-lg sm:text-xl font-extrabold"
                          style={{ color: 'var(--k1-text-primary)' }}
                        >
                          {friendlyTitle}
                        </h3>
                        {idx === 0 && (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-xs font-extrabold text-white"
                            style={{ backgroundColor: 'var(--k1-primary)' }}
                          >
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-semibold mt-0.5" style={{ color: 'var(--k1-text-secondary)' }}>
                        {getTransferPlainText(opt.total_transfers)}
                      </p>
                    </div>
                  </div>

                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold border"
                    style={{
                      backgroundColor: 'var(--k1-emerald-soft)',
                      borderColor: 'var(--k1-emerald)',
                      color: 'var(--k1-emerald)',
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Available</span>
                  </span>
                </div>

                {/* Simple Numbered Step-by-Step Instructions */}
                <div
                  className="p-4 rounded-2xl border space-y-2"
                  style={{
                    backgroundColor: 'var(--k1-bg-elevated)',
                    borderColor: 'var(--k1-border)',
                    color: 'var(--k1-text-primary)',
                  }}
                >
                  <div className="text-xs font-extrabold uppercase tracking-wide" style={{ color: 'var(--k1-text-secondary)' }}>
                    Step-by-Step Instructions
                  </div>
                  <ol className="space-y-1.5 text-sm sm:text-base">
                    {steps.map((stepText, stepIdx) => (
                      <li key={stepIdx} className="flex items-start gap-2.5 leading-snug">
                        <span
                          className="w-6 h-6 rounded-full text-xs font-extrabold text-white flex items-center justify-center shrink-0 mt-0.5"
                          style={{ backgroundColor: 'var(--k1-primary)' }}
                        >
                          {stepIdx + 1}
                        </span>
                        <span>{stepText}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Essential Journey Details Grid: Where to Board / Get Off / Time / Honest Fare */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                  <div
                    className="p-3.5 rounded-2xl border"
                    style={{ backgroundColor: 'var(--k1-bg-surface)', borderColor: 'var(--k1-border)' }}
                  >
                    <div className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--k1-text-muted)' }}>
                      <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--k1-emerald)' }} />
                      Where to Board
                    </div>
                    <div className="font-bold mt-1" style={{ color: 'var(--k1-text-primary)' }}>
                      {firstLeg?.from_stop || 'Starting Point'}
                    </div>
                  </div>

                  <div
                    className="p-3.5 rounded-2xl border"
                    style={{ backgroundColor: 'var(--k1-bg-surface)', borderColor: 'var(--k1-border)' }}
                  >
                    <div className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--k1-text-muted)' }}>
                      <ArrowRight className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
                      Where to Get Off
                    </div>
                    <div className="font-bold mt-1" style={{ color: 'var(--k1-text-primary)' }}>
                      {lastLeg?.to_stop || 'Destination'}
                    </div>
                  </div>

                  <div
                    className="p-3.5 rounded-2xl border"
                    style={{ backgroundColor: 'var(--k1-bg-surface)', borderColor: 'var(--k1-border)' }}
                  >
                    <div className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--k1-text-muted)' }}>
                      <Clock className="w-3.5 h-3.5" style={{ color: 'var(--k1-blue)' }} />
                      Journey Time
                    </div>
                    <div className="font-bold mt-1" style={{ color: 'var(--k1-text-primary)' }}>
                      About {opt.total_duration_minutes} minutes
                    </div>
                    <div className="text-xs mt-0.5 flex items-center gap-1" style={{ color: 'var(--k1-text-secondary)' }}>
                      <Repeat className="w-3 h-3" />
                      {opt.total_transfers === 0
                        ? 'No transfers'
                        : `${opt.total_transfers} transfer${opt.total_transfers > 1 ? 's' : ''}`}
                    </div>
                  </div>

                  <div
                    className="p-3.5 rounded-2xl border space-y-1"
                    style={{ backgroundColor: 'var(--k1-bg-surface)', borderColor: 'var(--k1-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--k1-text-muted)' }}>
                        <IndianRupee className="w-3.5 h-3.5" style={{ color: 'var(--k1-amber)' }} />
                        Fare
                      </span>
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: fareStatus.bgColor, color: fareStatus.textColor }}
                      >
                        {fareStatus.label}
                      </span>
                    </div>
                    <div className="text-lg font-black" style={{ color: 'var(--k1-text-primary)' }}>
                      {costLabel}
                    </div>
                    <div className="text-[11px] leading-snug" style={{ color: 'var(--k1-text-secondary)' }}>
                      <div>
                        <strong>Source:</strong> {fareSource}
                      </div>
                      {fd?.last_updated && (
                        <div>
                          <strong>Updated:</strong> {fd.last_updated}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Large, Friendly Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onShowOnMap(opt);
                    }}
                    className="px-5 py-3 rounded-2xl border text-sm font-bold flex items-center gap-2 min-h-[46px] cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--k1-bg-elevated)',
                      borderColor: 'var(--k1-border)',
                      color: 'var(--k1-text-primary)',
                    }}
                  >
                    <MapIcon className="w-4 h-4" style={{ color: 'var(--k1-primary)' }} />
                    <span>See My Route on the Map</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartGuide(opt);
                    }}
                    className="px-5 py-3 rounded-2xl text-white text-sm font-extrabold flex items-center gap-2 min-h-[46px] cursor-pointer transition-transform active:scale-95"
                    style={{ backgroundColor: 'var(--k1-primary)' }}
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Start Step-by-Step Guide</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Plain-Language Unavailable Options Section */}
      {unavailableItems.length > 0 && (
        <div
          className="rounded-3xl p-5 sm:p-6 border space-y-3"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            boxShadow: 'var(--k1-shadow-card)',
          }}
        >
          <div>
            <h3 className="text-base sm:text-lg font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
              Unavailable Options for This Journey
            </h3>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--k1-text-secondary)' }}>
              Honest check — these services cannot complete this specific route:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unavailableItems.map((item) => (
              <div
                key={item.mode}
                className="p-4 rounded-2xl border flex items-start gap-3"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'var(--k1-bg-surface)', borderColor: 'var(--k1-border)' }}
                >
                  <ModeIcon mode={item.mode} className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm" style={{ color: 'var(--k1-text-primary)' }}>
                      {getFriendlyModeName(item.mode)}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold"
                      style={{
                        backgroundColor: 'var(--k1-primary-soft)',
                        color: 'var(--k1-primary)',
                      }}
                    >
                      <Ban className="w-3 h-3" />
                      Fare Unavailable
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
                    {simplifyUnavailableReason(item)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
