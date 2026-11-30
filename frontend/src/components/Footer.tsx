import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Heart, X } from 'lucide-react';
import { useKolkataTheme } from '../context/themeCore';

interface FooterProps {
  onNavigate: (tab: string) => void;
}

interface TeamAkyaMember {
  name: string;
  githubUrl?: string;
}

const TEAM_AKYA_MEMBERS: readonly TeamAkyaMember[] = [
  { name: 'Dristi Singh', githubUrl: 'https://github.com/codedbydristi' },
  { name: 'Sauradeep Chakraborty', githubUrl: 'https://github.com/sauradeepchakraborty06-ux' },
  { name: 'Punj Pandey', githubUrl: 'https://github.com/PUNJPANDEY' },
  { name: 'Agniva Majumder', githubUrl: 'https://github.com/agnivamajumder30' },
  { name: 'Anisha Chakraborty' },
];

const GitHubMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.38 7.86 10.9.57.1.78-.25.78-.55 0-.27-.01-1.17-.02-2.12-3.2.69-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.69 0-1.26.45-2.29 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18.92-.26 1.9-.39 2.88-.39.98 0 1.96.13 2.88.39 2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.8 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.66.79.55C20.21 21.38 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5Z" />
  </svg>
);

/**
 * Editorial Footer anchored at the bottom of Kolkata One, pairing the official
 * smaller brand mark with Cream / Midnight theme harmony, quick links,
 * and Team Akya's creator signature.
 */
export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { isMidnight, simpleMode } = useKolkataTheme();
  const [teamModalOpen, setTeamModalOpen] = useState(false);

  useEffect(() => {
    if (!teamModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTeamModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [teamModalOpen]);

  const links = simpleMode
    ? [
        { id: 'home', label: 'Plan a Trip' },
        { id: 'transport', label: 'Ticket Costs' },
        { id: 'explore', label: 'Places in Kolkata' },
        { id: 'insights', label: 'Travel Info' },
      ]
    : [
        { id: 'home', label: 'Home' },
        { id: 'planner', label: 'Plan Route' },
        { id: 'transport', label: 'Transport' },
        { id: 'explore', label: 'Kolkata Explorer' },
        { id: 'insights', label: 'Data & Info' },
      ];

  return (
    <footer
      data-testid="site-footer"
      className="relative z-10 border-t k1-glass-panel transition-colors duration-300"
      style={{
        backgroundColor: 'var(--k1-bg-glass)',
        borderColor: 'var(--k1-border)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* Subtle complementary heritage emerald -> golden marigold accent hairline */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full"
        style={{
          background:
            'linear-gradient(90deg, rgba(1,66,62,0.75) 0%, rgba(249,168,20,0.8) 50%, rgba(1,66,62,0.55) 100%)',
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7 flex flex-col md:flex-row items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-center gap-3.5 text-center sm:text-left">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Return to Kolkata One Home"
            className="shrink-0 cursor-pointer transition-opacity hover:opacity-90 py-0.5"
          >
            <img
              src="/assets/kolkata-one-logo.png"
              alt="Kolkata One — One City. Connected Movement."
              data-testid="footer-official-logo"
              className="h-10 sm:h-11 w-auto object-contain select-none transition-[filter] duration-300"
              style={
                isMidnight
                  ? {
                      filter:
                        'drop-shadow(0 0 1.2px rgba(251, 247, 238, 0.92)) drop-shadow(0 0 7px rgba(251, 247, 238, 0.34))',
                    }
                  : undefined
              }
            />
          </button>

          <div
            className="hidden sm:block h-7 w-[1px]"
            style={{ backgroundColor: 'var(--k1-border-strong)' }}
          />

          <p
            className="text-xs leading-relaxed max-w-md"
            style={{ color: 'var(--k1-text-secondary)' }}
          >
            Kolkata &amp; Howrah Multimodal Transit Guide — Metro, Suburban Rail, Ferry, Bus, Tram, Auto &amp; Metered Taxi.
          </p>
        </div>

        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-bold"
        >
          {links.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="transition-colors hover:underline cursor-pointer"
              style={{ color: 'var(--k1-text-primary)' }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div
          className="text-[11px] font-medium text-center md:text-right"
          style={{ color: 'var(--k1-text-muted)' }}
        >
          Map data &copy; OpenStreetMap contributors
        </div>
      </div>

      {/* Creator Signature Row */}
      <div
        className="border-t"
        style={{ borderColor: 'var(--k1-border)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2 text-xs">
          <div
            data-testid="team-akya-signature"
            className="inline-flex items-center gap-1.5 font-medium"
            style={{ color: 'var(--k1-text-secondary)' }}
          >
            <Heart
              className="w-3.5 h-3.5 shrink-0 fill-current"
              style={{ color: 'var(--k1-primary)' }}
              aria-hidden="true"
            />
            <span>Made with love by Team Akya</span>
          </div>

          <p
            data-testid="iphone-a2hs-tip"
            className="text-[11px] text-center"
            style={{ color: 'var(--k1-text-muted)' }}
          >
            iPhone: Open in Safari → Share → <strong style={{ color: 'var(--k1-text-secondary)' }}>Add to Home Screen</strong>
          </p>

          <button
            type="button"
            data-testid="meet-team-btn"
            onClick={() => setTeamModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: isMidnight
                ? 'rgba(1, 66, 62, 0.28)'
                : 'rgba(1, 66, 62, 0.08)',
              borderColor: isMidnight
                ? 'rgba(167, 243, 208, 0.28)'
                : 'rgba(1, 66, 62, 0.22)',
              color: isMidnight ? '#A7F3D0' : '#01423E',
            }}
          >
            <span>Meet the Team</span>
          </button>
        </div>
      </div>

      {/* Compact Team Akya Signature Modal (portaled to body so footer backdrop-filter never clips fixed positioning) */}
      {teamModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-akya-modal-title"
            data-testid="team-akya-modal"
            onClick={() => setTeamModalOpen(false)}
            className="fixed inset-0 z-[1060] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl border overflow-hidden flex flex-col max-h-[90dvh] my-auto shadow-2xl k1-overlay-surface k1-animate-modal"
              style={{
                backgroundColor: 'var(--k1-bg-overlay)',
                borderColor: 'var(--k1-border-strong)',
                color: 'var(--k1-text-primary)',
              }}
            >
              <div
                aria-hidden="true"
                className="h-[3px] w-full shrink-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(1,66,62,0.85) 0%, rgba(249,168,20,0.85) 55%, rgba(200,35,44,0.75) 100%)',
                }}
              />

              <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src="/assets/kolkata-one-logo.png"
                      alt="Kolkata One"
                      className="h-9 w-auto object-contain select-none"
                      style={
                        isMidnight
                          ? {
                              filter:
                                'drop-shadow(0 0 1.2px rgba(251, 247, 238, 0.92)) drop-shadow(0 0 6px rgba(251, 247, 238, 0.3))',
                            }
                          : undefined
                      }
                    />
                    <div>
                      <div
                        className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ color: isMidnight ? '#A7F3D0' : '#01423E' }}
                      >
                        <Heart
                          className="w-3 h-3 fill-current"
                          style={{ color: 'var(--k1-primary)' }}
                          aria-hidden="true"
                        />
                        <span>Creator Signature</span>
                      </div>
                      <h2
                        id="team-akya-modal-title"
                        className="text-base sm:text-lg font-extrabold leading-snug"
                      >
                        Made with love by Team Akya
                      </h2>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setTeamModalOpen(false)}
                    aria-label="Close Meet the Team dialog"
                    className="p-1.5 rounded-full border transition-colors cursor-pointer shrink-0"
                    style={{
                      backgroundColor: 'var(--k1-bg-elevated)',
                      borderColor: 'var(--k1-border)',
                      color: 'var(--k1-text-secondary)',
                    }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p
                  className="text-xs sm:text-sm leading-relaxed"
                  style={{ color: 'var(--k1-text-secondary)' }}
                >
                  Built together with care for the people and streets of Kolkata — one city, connected movement.
                </p>

                <div className="grid grid-cols-1 gap-2">
                  {TEAM_AKYA_MEMBERS.map((member) => (
                    <div
                      key={member.name}
                      data-testid="team-akya-member"
                      className="px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--k1-bg-elevated)',
                        borderColor: isMidnight
                          ? 'rgba(167, 243, 208, 0.18)'
                          : 'rgba(1, 66, 62, 0.16)',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: isMidnight ? '#A7F3D0' : '#01423E' }}
                        />
                        <span className="text-sm font-bold tracking-tight truncate">
                          {member.name}
                        </span>
                      </div>

                      {member.githubUrl && (
                        <a
                          href={member.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${member.name} GitHub profile`}
                          title={`GitHub: ${member.githubUrl.replace('https://github.com/', '@')}`}
                          data-testid={`team-github-${member.name.toLowerCase().replace(/\s+/g, '-')}`}
                          className="w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-opacity hover:opacity-80"
                          style={{
                            backgroundColor: 'var(--k1-bg-surface)',
                            borderColor: isMidnight
                              ? 'rgba(167, 243, 208, 0.25)'
                              : 'rgba(1, 66, 62, 0.22)',
                            color: isMidnight ? '#A7F3D0' : '#01423E',
                          }}
                        >
                          <GitHubMark className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>

                <div
                  className="pt-3 border-t flex items-center justify-between text-[11px]"
                  style={{ borderColor: 'var(--k1-border)', color: 'var(--k1-text-muted)' }}
                >
                  <span className="italic">Signed with gratitude, Team Akya</span>
                  <button
                    type="button"
                    onClick={() => setTeamModalOpen(false)}
                    className="px-3.5 py-1.5 rounded-xl border font-bold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--k1-bg-elevated)',
                      borderColor: 'var(--k1-border)',
                      color: 'var(--k1-text-primary)',
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </footer>
  );
};
