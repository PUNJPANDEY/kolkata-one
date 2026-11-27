import React from 'react';
import { useKolkataTheme } from '../context/themeCore';

/**
 * Clean atmospheric right-hero sky complement:
 * - Cream Mode: completely open and spacious so Kolkata street photography breathes cleanly.
 * - Midnight Mode: renders only the subtle Full Moon and sparse twinkling stars in the upper-right sky.
 */
export const KolkataHeroSkyline: React.FC = () => {
  const { isMidnight } = useKolkataTheme();

  const stars = [
    { cx: 78, cy: 30, r: 1.4, delay: '0s' },
    { cx: 158, cy: 48, r: 1.1, delay: '1.1s' },
    { cx: 236, cy: 22, r: 1.6, delay: '0.5s' },
    { cx: 342, cy: 36, r: 1.2, delay: '2.2s' },
    { cx: 425, cy: 24, r: 1.5, delay: '1.6s' },
    { cx: 512, cy: 50, r: 1.1, delay: '2.8s' },
    { cx: 658, cy: 32, r: 1.3, delay: '0.8s' },
    { cx: 120, cy: 74, r: 1.0, delay: '1.9s' },
    { cx: 386, cy: 62, r: 1.2, delay: '3.1s' },
  ];

  return (
    <div
      data-testid="hero-kolkata-landmarks"
      aria-hidden="true"
      className={`pointer-events-none select-none relative w-full flex items-center justify-end overflow-visible ${
        isMidnight ? 'min-h-[96px] lg:min-h-[170px]' : 'min-h-0 lg:min-h-[170px]'
      }`}
    >
      {/* Subtle Midnight Full Moon & Twinkling Stars (rendered only in Midnight Mode; open sky in Cream Mode) */}
      {isMidnight && (
        <svg
          viewBox="0 0 720 190"
          className="w-full max-w-[680px] h-auto overflow-visible relative z-[1] block"
          fill="none"
        >
          <defs>
            <radialGradient id="k1HeroMoonSurface" cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="68%" stopColor="#ECE3CE" />
              <stop offset="100%" stopColor="#C7B99D" />
            </radialGradient>
            <radialGradient id="k1HeroMoonHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F3EFE6" stopOpacity="0.34" />
              <stop offset="68%" stopColor="#8BB4D9" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#0A1324" stopOpacity="0" />
            </radialGradient>
          </defs>

          <g opacity="0.92">
            {stars.map((s, idx) => (
              <circle
                key={idx}
                cx={s.cx}
                cy={s.cy}
                r={s.r}
                fill="#FFFDF5"
                className="k1-star-twinkle"
                style={{ animationDelay: s.delay }}
              />
            ))}
          </g>

          <g className="k1-celestial-float" data-testid="full-moon-artwork">
            <circle cx="555" cy="76" r="66" fill="url(#k1HeroMoonHalo)" className="k1-sun-glow" />
            <circle
              cx="555"
              cy="76"
              r="35"
              fill="url(#k1HeroMoonSurface)"
              stroke="#FFFDF5"
              strokeWidth="1.2"
            />
            <circle cx="541" cy="66" r="6.8" fill="#B7AA8F" opacity="0.32" />
            <circle cx="567" cy="86" r="8" fill="#B7AA8F" opacity="0.28" />
            <circle cx="562" cy="58" r="4.2" fill="#B7AA8F" opacity="0.35" />
            <circle cx="536" cy="88" r="3.2" fill="#B7AA8F" opacity="0.25" />
          </g>
        </svg>
      )}
    </div>
  );
};
