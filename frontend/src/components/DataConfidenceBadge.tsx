import React from 'react';
import { ShieldCheck, Info, MessageSquareWarning } from 'lucide-react';
import { ConfidenceBadgeLevel, FareDetails } from '../types';
import { useKolkataTheme } from '../context/themeCore';
import { tr } from '../services/i18n';

interface DataConfidenceBadgeProps {
  fareDetails?: FareDetails;
  dataConfidenceText?: string;
  isCommunityReported?: boolean;
  compact?: boolean;
}

export function resolveConfidenceLevel(
  fareDetails?: FareDetails,
  dataConfidenceText?: string,
  isCommunityReported?: boolean
): ConfidenceBadgeLevel {
  if (isCommunityReported || /community/i.test(dataConfidenceText || '')) {
    return 'Community Reported';
  }
  if (fareDetails?.fare_type === 'official' && !/estimated|unverified/i.test(dataConfidenceText || '')) {
    return 'Verified';
  }
  return 'Estimated';
}

export const DataConfidenceBadge: React.FC<DataConfidenceBadgeProps> = ({
  fareDetails,
  dataConfidenceText,
  isCommunityReported,
  compact = false,
}) => {
  const { language } = useKolkataTheme();
  const level = resolveConfidenceLevel(fareDetails, dataConfidenceText, isCommunityReported);

  const meta =
    level === 'Verified'
      ? {
          label: tr(language, 'verifiedLabel'),
          bg: 'var(--k1-emerald-soft)',
          color: 'var(--k1-emerald)',
          Icon: ShieldCheck,
        }
      : level === 'Community Reported'
      ? {
          label: tr(language, 'communityReportedLabel'),
          bg: 'var(--k1-primary-soft)',
          color: 'var(--k1-primary)',
          Icon: MessageSquareWarning,
        }
      : {
          label: tr(language, 'estimatedLabel'),
          bg: 'var(--k1-amber-soft)',
          color: 'var(--k1-amber)',
          Icon: Info,
        };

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
