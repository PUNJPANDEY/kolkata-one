import React from 'react';
import { ShieldCheck, Info, MessageSquareWarning, AlertTriangle, HelpCircle } from 'lucide-react';
import type {
  AvailabilityConfidence,
  ConfidenceBadgeLevel,
  CorridorVerificationStatus,
  FareConfidence,
  FareDetails,
} from '../types';
import { useKolkataTheme } from '../context/themeCore';
import { tr } from '../services/i18n';

interface DataConfidenceBadgeProps {
  fareDetails?: FareDetails;
  fareConfidence?: FareConfidence;
  dataConfidenceText?: string;
  isCommunityReported?: boolean;
  compact?: boolean;
}

export function resolveConfidenceLevel(
  fareDetails?: FareDetails,
  dataConfidenceText?: string,
  isCommunityReported?: boolean,
  fareConfidence?: FareConfidence
): ConfidenceBadgeLevel | 'Fare Unavailable' {
  if (fareConfidence === 'UNAVAILABLE' || fareDetails?.fare_type === 'unavailable' || fareDetails?.fare_confidence === 'UNAVAILABLE') {
    return 'Fare Unavailable';
  }
  if (isCommunityReported || /community/i.test(dataConfidenceText || '')) {
    return 'Community Reported';
  }
  if (
    (fareConfidence === 'VERIFIED' || fareDetails?.fare_type === 'official') &&
    !/estimated|unverified/i.test(dataConfidenceText || '')
  ) {
    return 'Verified';
  }
  return 'Estimated';
}

export const DataConfidenceBadge: React.FC<DataConfidenceBadgeProps> = ({
  fareDetails,
  fareConfidence,
  dataConfidenceText,
  isCommunityReported,
  compact = false,
}) => {
  const { language } = useKolkataTheme();
  const level = resolveConfidenceLevel(fareDetails, dataConfidenceText, isCommunityReported, fareConfidence);

  const meta =
    level === 'Fare Unavailable'
      ? { label: 'Fare Unavailable', bg: 'var(--k1-bg-muted)', color: 'var(--k1-text-muted)', Icon: HelpCircle }
      : level === 'Verified'
      ? { label: `${tr(language, 'verifiedLabel')} Fare`, bg: 'var(--k1-emerald-soft)', color: 'var(--k1-emerald)', Icon: ShieldCheck }
      : level === 'Community Reported'
      ? { label: tr(language, 'communityReportedLabel'), bg: 'var(--k1-primary-soft)', color: 'var(--k1-primary)', Icon: MessageSquareWarning }
      : { label: `${tr(language, 'estimatedLabel')} Fare`, bg: 'var(--k1-amber-soft)', color: 'var(--k1-amber)', Icon: Info };

  const Icon = meta.Icon;

  return (
    <span
      data-testid="confidence-badge"
      data-confidence-level={level}
      className={`inline-flex items-center gap-1 rounded-full font-bold whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      }`}
      style={{ backgroundColor: meta.bg, color: meta.color }}
      title={dataConfidenceText || fareDetails?.pricing_source || meta.label}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{meta.label}</span>
    </span>
  );
};

interface AvailabilityConfidenceBadgeProps {
  availabilityConfidence?: AvailabilityConfidence;
  corridorVerificationStatus?: CorridorVerificationStatus;
  compact?: boolean;
}

export const AvailabilityConfidenceBadge: React.FC<AvailabilityConfidenceBadgeProps> = ({
  availabilityConfidence,
  corridorVerificationStatus,
  compact = false,
}) => {
  if (!availabilityConfidence && (!corridorVerificationStatus || corridorVerificationStatus === 'NOT_APPLICABLE')) {
    return null;
  }

  const isPartial = corridorVerificationStatus === 'PARTIALLY_VERIFIED';
  const isVerified = corridorVerificationStatus === 'VERIFIED';

  const label = isVerified
    ? `Verified Route${availabilityConfidence ? ` (${availabilityConfidence})` : ''}`
    : isPartial
    ? `Partially Verified${availabilityConfidence ? ` (${availabilityConfidence})` : ''}`
    : `Availability: ${availabilityConfidence}`;

  const bg = isVerified ? 'var(--k1-emerald-soft)' : 'var(--k1-amber-soft)';
  const color = isVerified ? 'var(--k1-emerald)' : 'var(--k1-amber)';
  const Icon = isVerified ? ShieldCheck : AlertTriangle;

  return (
    <span
      data-testid="availability-confidence-badge"
      data-availability-confidence={availabilityConfidence || ''}
      data-corridor-verification={corridorVerificationStatus || ''}
      className={`inline-flex items-center gap-1 rounded-full font-bold whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      }`}
      style={{ backgroundColor: bg, color }}
      title={`Route availability confidence: ${availabilityConfidence || 'N/A'} | Corridor verification: ${corridorVerificationStatus || 'N/A'}`}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{label}</span>
    </span>
  );
};
