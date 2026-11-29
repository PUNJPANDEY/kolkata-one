import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, MessageSquareWarning, CheckCircle2, ExternalLink } from 'lucide-react';
import {
  CommunityReport,
  ReportCategory,
  REPORT_CATEGORY_LABELS,
  buildGitHubIssueDraftUrl,
  submitLocalCommunityReport,
} from '../services/reportService';
import { useKolkataTheme } from '../context/themeCore';
import { tr } from '../services/i18n';

interface ReportIssueModalProps {
  onClose: () => void;
  defaultLocationOrRoute?: string;
}

const CATEGORIES: ReportCategory[] = [
  'location_road_match',
  'wrong_fare',
  'missing_route',
  'wrong_stop_details',
  'relocated_or_closed_stop',
  'other',
];

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  onClose,
  defaultLocationOrRoute = '',
}) => {
  const { language } = useKolkataTheme();
  const [category, setCategory] = useState<ReportCategory>('location_road_match');
  const [corridorOrLocation, setCorridorOrLocation] = useState<string>(defaultLocationOrRoute);
  const [details, setDetails] = useState<string>('');
  const [savedReport, setSavedReport] = useState<CommunityReport | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) return;
    const saved = submitLocalCommunityReport(
      category,
      corridorOrLocation.trim() || 'Kolkata Corridor',
      details.trim()
    );
    setSavedReport(saved);
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-[1100] bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={tr(language, 'reportIssue')}
    >
      <div
        className="w-full max-w-lg rounded-3xl border overflow-hidden flex flex-col max-h-[90dvh] my-auto k1-overlay-surface k1-animate-modal"
        style={{
          backgroundColor: 'var(--k1-bg-overlay)',
          borderColor: 'var(--k1-border-strong)',
          color: 'var(--k1-text-primary)',
        }}
      >
        <div
          className="px-5 py-4 flex items-center justify-between border-b shrink-0"
          style={{ borderColor: 'var(--k1-border)', backgroundColor: 'var(--k1-bg-elevated)' }}
        >
          <div className="flex items-center gap-2">
            <MessageSquareWarning className="w-4 h-4" style={{ color: 'var(--k1-primary)' }} />
            <h2 className="text-base font-extrabold">{tr(language, 'reportIssue')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr(language, 'dismiss')}
            className="p-1.5 rounded-full border cursor-pointer"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {savedReport ? (
          <div className="p-6 space-y-4 overflow-y-auto">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" style={{ color: 'var(--k1-emerald)' }} />
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold">Saved as Community Reported</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
                  Your note is stored locally on this device so you can keep track of temporary diversions or fare changes without creating any account.
                </p>
              </div>
            </div>

            <div
              className="p-3 rounded-2xl border text-xs space-y-1"
              style={{ backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)' }}
            >
              <div className="font-bold" style={{ color: 'var(--k1-primary)' }}>
                {REPORT_CATEGORY_LABELS[savedReport.category]} • {savedReport.corridorOrLocation}
              </div>
              <p style={{ color: 'var(--k1-text-secondary)' }}>{savedReport.details}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <a
                href={buildGitHubIssueDraftUrl(savedReport)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-text-primary)',
                }}
              >
                <ExternalLink className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
                <span>Share via GitHub Issue Draft (Optional)</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--k1-primary)' }}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
            <p className="text-xs leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
              No login or personal data needed. Reports are tagged <strong>Community Reported</strong> locally and can optionally prefill a public GitHub issue for Team AKYA. Base-map street &amp; commercial shop labels are rendered from OpenStreetMap tiles —{' '}
              <a
                href="https://www.openstreetmap.org/fixthemap"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold"
                style={{ color: 'var(--k1-primary)' }}
              >
                report outdated map labels on OpenStreetMap
              </a>
              .
            </p>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--k1-text-muted)' }}>
                Issue Type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className="text-left px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--k1-primary-soft)',
                              borderColor: 'var(--k1-primary)',
                              color: 'var(--k1-primary)',
                            }
                          : {
                              backgroundColor: 'var(--k1-bg-elevated)',
                              borderColor: 'var(--k1-border)',
                              color: 'var(--k1-text-secondary)',
                            }
                      }
                    >
                      {REPORT_CATEGORY_LABELS[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--k1-text-muted)' }}>
                Place / Bus Route / Station
              </label>
              <input
                type="text"
                value={corridorOrLocation}
                onChange={(e) => setCorridorOrLocation(e.target.value)}
                placeholder="e.g. Canal West Road -> Phoolbagan, or Bus 215A"
                className="w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold focus:outline-none"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-text-primary)',
                }}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--k1-text-muted)' }}>
                What changed or looked wrong?
              </label>
              <textarea
                required
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe the correct street name, stand location, diverted stop, or updated fare..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium focus:outline-none resize-none"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-text-primary)',
                }}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-text-secondary)',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="submit-report-btn"
                className="px-5 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--k1-primary)' }}
              >
                Save Feedback
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalNode;
  return createPortal(modalNode, document.body);
};
