import React from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, CheckCircle2, X, Wrench, Bug } from 'lucide-react';
import { ReleaseNoteEntry } from '../services/releaseNotes';

interface WhatsNewModalProps {
  note: ReleaseNoteEntry;
  onAcknowledge: () => void;
}

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({ note, onAcknowledge }) => {
  const modalNode = (
    <div
      className="fixed inset-0 z-[1150] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={note.title}
      data-testid="whats-new-modal"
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
              <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--k1-primary)' }}>
                <Sparkles className="w-3 h-3" />
                <span>v{note.version} • {note.releaseDate}</span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold truncate">{note.title}</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onAcknowledge}
            aria-label="Close What's New"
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
          {note.newFeatures.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--k1-primary)' }}>
                New Features
              </div>
              <ul className="space-y-2">
                {note.newFeatures.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed p-2.5 rounded-2xl border"
                    style={{
                      backgroundColor: 'var(--k1-bg-elevated)',
                      borderColor: 'var(--k1-border)',
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-emerald)' }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {note.improvements.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1" style={{ color: 'var(--k1-blue)' }}>
                <Wrench className="w-3.5 h-3.5" />
                <span>Improvements</span>
              </div>
              <ul className="space-y-1.5 text-xs" style={{ color: 'var(--k1-text-secondary)' }}>
                {note.improvements.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {note.bugFixes.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1" style={{ color: 'var(--k1-amber)' }}>
                <Bug className="w-3.5 h-3.5" />
                <span>Bug Fixes</span>
              </div>
              <ul className="space-y-1.5 text-xs" style={{ color: 'var(--k1-text-secondary)' }}>
                {note.bugFixes.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">• {item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onAcknowledge}
              data-testid="whats-new-continue-btn"
              className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--k1-primary)' }}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalNode;
  return createPortal(modalNode, document.body);
};
