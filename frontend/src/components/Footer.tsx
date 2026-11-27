import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Heart, X } from 'lucide-react';
import { useKolkataTheme } from '../context/themeCore';

interface FooterProps {
  onNavigate: (tab: string) => void;
}

const TEAM_AKYA_MEMBERS = [
  'Dristi Singh',
  'Sauradeep Chakraborty',
  'Punj Pandey',
  'Agniva Majumder',
  'Anisha Chakraborty',
] as const;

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
      className="relative z-10 border-t backdrop-blur-md transition-colors duration-300"
      style={{
        backgroundColor: 'var(--k1-bg-glass)',
        borderColor: 'var(--k1-border)',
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
            className="fixed inset-0 z-[1060] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl border overflow-hidden shadow-2xl k1-animate-modal"
              style={{
                backgroundColor: 'var(--k1-bg-surface)',
                borderColor: 'var(--k1-border-strong)',
                color: 'var(--k1-text-primary)',
              }}
            >
              <div
                aria-hidden="true"
                className="h-[3px] w-full"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(1,66,62,0.85) 0%, rgba(249,168,20,0.85) 55%, rgba(200,35,44,0.75) 100%)',
                }}
              />

              <div className="p-5 sm:p-6 space-y-5">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TEAM_AKYA_MEMBERS.map((member) => (
                    <div
                      key={member}
                      data-testid="team-akya-member"
                      className="px-4 py-3 rounded-2xl border flex items-center gap-2.5"
                      style={{
                        backgroundColor: 'var(--k1-bg-elevated)',
                        borderColor: isMidnight
                          ? 'rgba(167, 243, 208, 0.18)'
                          : 'rgba(1, 66, 62, 0.16)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: isMidnight ? '#A7F3D0' : '#01423E' }}
                      />
                      <span className="text-sm font-bold tracking-tight">
                        {member}
                      </span>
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
