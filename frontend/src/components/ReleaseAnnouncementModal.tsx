import React from 'react';
import { createPortal } from 'react-dom';
import { Bell, Download, ExternalLink, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { AuthoritativeReleaseInfo } from '../services/updateService';

interface ReleaseAnnouncementModalProps {
  release: AuthoritativeReleaseInfo;
  isNativeAndroid: boolean;
  onClose: () => void;
}

export const ReleaseAnnouncementModal: React.FC<ReleaseAnnouncementModalProps> = ({
  release,
  isNativeAndroid,
  onClose,
}) => {
  const modalNode = (
    <div
      className="fixed inset-0 z-[1160] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={release.releaseTitle}
      data-testid="release-announcement-modal"
    >
      <div
        className="w-full max-w-lg rounded-3xl border overflow-hidden k1-overlay-surface k1-animate-modal max-h-[88dvh] flex flex-col"
        style={{
          backgroundColor: 'var(--k1-bg-overlay)',
          borderColor: 'var(--k1-border-strong)',
          color: 'var(--k1-text-primary)',
        }}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--k1-border)', backgroundColor: 'var(--k1-bg-elevated)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/kolkata-one-logo.png"
              alt="Kolkata One"
              className="h-9 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <div
                className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider"
                style={{ color: 'var(--k1-primary)' }}
              >
                <Bell className="w-3 h-3" />
                <span>
                  {release.tagName} (Build {release.versionCode}) • {release.releaseDate}
                </span>
              </div>
              <h2 className="text-base font-extrabold truncate">{release.releaseTitle}</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close release announcement"
            className="p-2 rounded-full border cursor-pointer"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          <div
            className="p-3.5 rounded-2xl border text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--k1-bg-elevated)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            <div className="flex items-center gap-1.5 font-bold mb-1" style={{ color: 'var(--k1-text-primary)' }}>
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
              <span>Official Kolkata One Update Summary</span>
            </div>
            <p>{release.releaseDescription}</p>
          </div>

          {release.releaseNotes.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--k1-primary)' }}>
                Release Highlights
              </div>
              <ul className="space-y-2">
                {release.releaseNotes.map((line, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-xs leading-relaxed p-2.5 rounded-2xl border"
                    style={{
                      backgroundColor: 'var(--k1-bg-elevated)',
                      borderColor: 'var(--k1-border)',
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-emerald)' }} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--k1-border)' }}>
            <a
              href={isNativeAndroid ? release.apkDownloadUrl : release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl text-xs font-extrabold text-white inline-flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--k1-primary)' }}
            >
              {isNativeAndroid ? <Download className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
              <span>{isNativeAndroid ? 'Download Official APK' : 'Official Release Page'}</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--k1-bg-surface)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-primary)',
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
