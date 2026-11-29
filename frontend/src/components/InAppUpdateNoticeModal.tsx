import React from 'react';
import { createPortal } from 'react-dom';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { AvailableUpdateInfo } from '../services/updateService';

interface InAppUpdateNoticeModalProps {
  update: AvailableUpdateInfo;
  onCheckForUpdates: () => void;
  onMaybeLater: () => void;
}

/**
 * Non-intrusive, opt-in-action in-app update notice shown on launch or resume
 * when a newer stable Kolkata One release is verified. Never auto-downloads or installs.
 */
export const InAppUpdateNoticeModal: React.FC<InAppUpdateNoticeModalProps> = ({
  update,
  onCheckForUpdates,
  onMaybeLater,
}) => {
  const conciseSummary =
    update.releaseNotes
      .split('\n')
      .map((l) => l.replace(/^[-*•#>\s]+/, '').trim())
      .filter((l) => l.length > 0 && !l.toLowerCase().startsWith('direct android'))
      .slice(0, 2)
      .join(' • ') || 'Includes verified transit routing, map improvements, and reliability fixes.';

  const node = (
    <div
      className="fixed bottom-4 left-3 right-3 sm:left-6 sm:right-auto sm:w-[420px] z-[1080] rounded-3xl border p-4 sm:p-5 k1-overlay-surface k1-animate-modal space-y-3"
      role="dialog"
      aria-label="New Kolkata One Update Available"
      data-testid="inapp-update-notice-modal"
      style={{
        backgroundColor: 'var(--k1-bg-overlay)',
        borderColor: 'var(--k1-primary)',
        color: 'var(--k1-text-primary)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/kolkata-one-logo.png"
            alt="Kolkata One"
            className="h-8 w-auto object-contain shrink-0"
          />
          <div className="min-w-0">
            <div
              className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider"
              style={{ color: 'var(--k1-primary)' }}
            >
              <Sparkles className="w-3 h-3" />
              <span>New Stable Release Available</span>
            </div>
            <h3 className="text-sm font-extrabold truncate">
              Kolkata One v{update.latestVersion}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onMaybeLater}
          aria-label="Maybe Later"
          className="p-1.5 rounded-full border cursor-pointer"
          style={{
            backgroundColor: 'var(--k1-bg-elevated)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-secondary)',
          }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs leading-relaxed line-clamp-3" style={{ color: 'var(--k1-text-secondary)' }}>
        <strong style={{ color: 'var(--k1-text-primary)' }}>
          v{update.currentVersion} → v{update.latestVersion}:
        </strong>{' '}
        {conciseSummary}
      </p>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onCheckForUpdates}
          data-testid="inapp-update-check-btn"
          className="flex-1 py-2.5 px-3.5 rounded-xl text-xs font-extrabold text-white flex items-center justify-center gap-1.5 cursor-pointer"
          style={{ backgroundColor: 'var(--k1-primary)' }}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Check for Updates</span>
        </button>

        <button
          type="button"
          onClick={onMaybeLater}
          data-testid="inapp-update-maybe-later-btn"
          className="py-2.5 px-4 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--k1-bg-elevated)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-primary)',
          }}
        >
          Maybe Later
        </button>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(node, document.body);
  }
  return node;
};
