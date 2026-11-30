import { FareType, JourneyOption, TransitLeg } from '../types';

export interface FareStatusMeta {
  label: 'Official Fare' | 'Live Fare' | 'Estimated Fare' | 'Fare Unavailable';
  description: string;
  bgColor: string;
  textColor: string;
}

/**
 * Maps internal backend/client fare classifications to the 4 user-facing
 * transparent fare labels without ever relabeling estimates as live prices.
 */
export function getFareStatusMeta(fareType?: FareType | string): FareStatusMeta {
  switch (fareType) {
    case 'official':
      return {
        label: 'Official Fare',
        description: 'Verified from published authority tariff schedule',
        bgColor: 'var(--k1-emerald-soft)',
        textColor: 'var(--k1-emerald)',
      };
    case 'live':
      return {
        label: 'Live Fare',
        description: 'Retrieved from a verified live pricing feed',
        bgColor: 'var(--k1-emerald-soft)',
        textColor: 'var(--k1-emerald)',
      };
    case 'unavailable':
      return {
        label: 'Fare Unavailable',
        description: 'No reliable fare data currently available',
        bgColor: 'var(--k1-bg-muted)',
        textColor: 'var(--k1-text-muted)',
      };
    case 'calculated':
    case 'estimated':
    default:
      return {
        label: 'Estimated Fare',
        description: 'Calculated distance estimate, not a confirmed ticket price',
        bgColor: 'var(--k1-amber-soft)',
        textColor: 'var(--k1-amber)',
      };
  }
}

/**
 * Formats an honest fare amount or realistic range for a journey option.
 * Never renders unavailable or null fares as ₹0 or Free.
 */
export function formatJourneyFareDisplay(
  journey: JourneyOption,
  opts?: { plainFreeText?: boolean; plainRangeJoiner?: string }
): string {
  const fd = journey.fare_details;
  if (
    fd?.fare_type === 'unavailable' ||
    journey.fare_confidence === 'UNAVAILABLE' ||
    fd?.fare_confidence === 'UNAVAILABLE' ||
    journey.total_fare_inr == null
  ) {
    return 'Fare Unavailable';
  }
  const hasDistinctRange =
    typeof fd?.fare_min_inr === 'number' &&
    typeof fd?.fare_max_inr === 'number' &&
    Math.round(fd.fare_min_inr) !== Math.round(fd.fare_max_inr) &&
    (journey.primary_modes.includes('taxi') || fd.fare_type === 'estimated');

  if (hasDistinctRange && fd?.fare_min_inr != null && fd?.fare_max_inr != null) {
    const joiner = opts?.plainRangeJoiner ?? '–';
    return `₹${Math.round(fd.fare_min_inr)}${joiner}₹${Math.round(fd.fare_max_inr)}`;
  }

  if (journey.total_fare_inr === 0) {
    const isPureWalk =
      journey.primary_modes.length > 0 && journey.primary_modes.every((m) => m === 'walking');
    if (!isPureWalk) return 'Fare Unavailable';
    return opts?.plainFreeText ? 'Free (No ticket needed)' : '₹0 (Free)';
  }

  return `₹${Math.round(journey.total_fare_inr)}`;
}

/**
 * Formats an individual transit leg fare safely without ever showing unavailable fares as ₹0 or Free.
 */
export function formatLegFareDisplay(leg: TransitLeg): string {
  const fd = leg.fare_details;
  if (leg.mode === 'walking') {
    return 'Free';
  }
  if (
    fd?.fare_type === 'unavailable' ||
    leg.fare_confidence === 'UNAVAILABLE' ||
    fd?.fare_confidence === 'UNAVAILABLE' ||
    leg.fare_inr == null
  ) {
    return 'Fare Unavailable';
  }
  if (
    fd?.fare_type === 'estimated' &&
    typeof fd?.fare_min_inr === 'number' &&
    typeof fd?.fare_max_inr === 'number' &&
    Math.round(fd.fare_min_inr) !== Math.round(fd.fare_max_inr)
  ) {
    return `₹${Math.round(fd.fare_min_inr)}–₹${Math.round(fd.fare_max_inr)}`;
  }
  if (leg.fare_inr > 0) {
    return `₹${Math.round(leg.fare_inr)}`;
  }
  return 'Fare Unavailable';
}
