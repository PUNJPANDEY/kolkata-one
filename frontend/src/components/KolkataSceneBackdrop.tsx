import React, { useEffect, useRef, useState } from 'react';
import { useKolkataTheme } from '../context/themeCore';
import { KolkataIllustratedStreetLayer } from './KolkataIllustratedStreetLayer';
import { KolkataPhotoStreetLayer } from './KolkataPhotoStreetLayer';

/**
 * Toggle `'illustrated'` <-> `'photographic'` to switch seamlessly between the
 * editorial travel-poster illustrations and preserved photographic street scenes.
 */
const BACKDROP_VISUAL_STYLE = 'photographic' as 'illustrated' | 'photographic';

/**
 * Full-Screen Living Kolkata Streetscape & Cinematic Atmospheric Environment:
 * Coordinates either large-scale Kolkata travel-poster illustrations (with reversible
 * toggle back to preserved photography) alongside daylight sunbeams / full-moon light,
 * drifting clouds, flying birds, Krishnachura blossoms / fireflies, and iron lamps.
 */
export const KolkataSceneBackdrop: React.FC = () => {
  const { isMidnight } = useKolkataTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  const [isDocPaused, setIsDocPaused] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      if (rootRef.current && !prefersReduced) {
        const cappedY = Math.min(window.scrollY, 1400);
        rootRef.current.style.setProperty('--k1-scroll', `${cappedY}px`);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(syncScroll);
      }
    };

    const onVisibility = () => {
      setIsDocPaused(document.hidden);
    };

    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const cloudFill = isMidnight ? '#7BAFD4' : '#EFE5D3';
  const inkSilhouette = isMidnight ? '#8BB4D9' : '#122645';
  const warmAmber = '#F59E0B';
  const vermilion = isMidnight ? '#E24A42' : '#C8232C';
  const waterWash = isMidnight ? '#3B6F9C' : '#2B5C8F';

  return (
    <div
      ref={rootRef}
      data-testid="full-screen-scene-backdrop"
      data-backdrop-style={BACKDROP_VISUAL_STYLE}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none select-none overflow-hidden z-[2] ${
        isDocPaused ? 'k1-paused' : ''
      }`}
    >
      {/* Layer 1: Swappable Streetscape Engine (Editorial Illustrated vs. Preserved Photography) */}
      {BACKDROP_VISUAL_STYLE === 'illustrated' ? (
        <KolkataIllustratedStreetLayer isPaused={isDocPaused} />
      ) : (
        <KolkataPhotoStreetLayer isPaused={isDocPaused} />
      )}

      {/* Layer 2: Subtle Lunar Sky Ambience in Midnight Mode only (no Cream sun blob) */}
      {isMidnight && (
        <div
          className="k1-wash-breathe absolute -top-28 -right-20 w-[640px] h-[640px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(103,176,223,0.12) 0%, rgba(15,36,66,0.06) 44%, transparent 72%)',
          }}
        />
      )}

      {/* Layer 3: Upper Sky Clouds, Gliding Birds, Blossoms & Midnight Fireflies */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{ transform: 'translate3d(0, calc(var(--k1-scroll, 0px) * -0.05), 0)' }}
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          fill="none"
        >
          <defs>
            <filter id="k1BackdropSoft">
              <feGaussianBlur stdDeviation="3.5" />
            </filter>
            <radialGradient id="k1LanternAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={warmAmber} stopOpacity={isMidnight ? '0.60' : '0.28'} />
              <stop offset="60%" stopColor={warmAmber} stopOpacity={isMidnight ? '0.18' : '0.07'} />
              <stop offset="100%" stopColor={warmAmber} stopOpacity="0" />
            </radialGradient>
            <linearGradient id="k1RiverWash" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={waterWash} stopOpacity="0.06" />
              <stop offset="50%" stopColor={waterWash} stopOpacity="0.18" />
              <stop offset="100%" stopColor={waterWash} stopOpacity="0.06" />
            </linearGradient>
          </defs>

          <g className="k1-cloud-slow" opacity={isMidnight ? 0.16 : 0.62} filter="url(#k1BackdropSoft)">
            <path
              d="M90 125 Q145 92 215 108 Q272 82 340 112 Q388 106 415 132 Q348 148 235 144 Q145 148 90 125 Z"
              fill={cloudFill}
            />
            <path
              d="M720 88 Q776 58 846 76 Q908 50 976 82 Q1022 76 1046 100 Q972 114 862 110 Q772 114 720 88 Z"
              fill={cloudFill}
            />
          </g>

          <g className="k1-cloud-wide" opacity={isMidnight ? 0.13 : 0.45} filter="url(#k1BackdropSoft)">
            <path
              d="M400 228 Q465 198 540 214 Q605 188 678 218 Q720 212 742 234 Q656 246 546 242 Q454 246 400 228 Z"
              fill={cloudFill}
            />
            <path
              d="M1070 185 Q1132 156 1200 174 Q1264 152 1322 178 Q1362 172 1384 194 Q1300 208 1192 204 Q1122 206 1070 185 Z"
              fill={cloudFill}
            />
          </g>

          <g className="k1-birds-glide" stroke={inkSilhouette} strokeWidth="1.65" strokeLinecap="round">
            <g className="k1-wing-flap">
              <path d="M110 144 Q118 136 126 144 Q134 136 142 144" />
            </g>
            <g className="k1-wing-flap" style={{ animationDelay: '-0.25s' }}>
              <path d="M158 130 Q165 123 172 130 Q179 123 186 130" />
            </g>
            <g className="k1-wing-flap" style={{ animationDelay: '-0.45s' }}>
              <path d="M138 160 Q144 154 150 160 Q156 154 162 160" />
            </g>
            <g className="k1-wing-flap" style={{ animationDelay: '-0.15s' }}>
              <path d="M202 146 Q207 140 212 146 Q217 140 222 146" />
            </g>
          </g>

          <g
            className="k1-birds-glide"
            style={{ animationDelay: '-12s', animationDuration: '32s' }}
            stroke={inkSilhouette}
            strokeWidth="1.35"
            strokeLinecap="round"
          >
            <g className="k1-wing-flap">
              <path d="M72 214 Q78 208 84 214 Q90 208 96 214" />
            </g>
            <g className="k1-wing-flap" style={{ animationDelay: '-0.3s' }}>
              <path d="M110 202 Q115 197 120 202 Q125 197 130 202" />
            </g>
          </g>

          <g>
            <g className="k1-petal-drift" style={{ animationDelay: '0s' }}>
              <ellipse cx="1310" cy="115" rx="4.5" ry="2.2" transform="rotate(-24 1310 115)" fill={isMidnight ? warmAmber : vermilion} />
            </g>
            <g className="k1-petal-drift" style={{ animationDelay: '-4.2s', animationDuration: '13s' }}>
              <ellipse cx="1235" cy="165" rx="4" ry="2" transform="rotate(18 1235 165)" fill={isMidnight ? warmAmber : vermilion} />
            </g>
            <g className="k1-petal-drift hidden md:block" style={{ animationDelay: '-7.5s', animationDuration: '14s' }}>
              <ellipse cx="210" cy="390" rx="3.8" ry="1.9" transform="rotate(-14 210 390)" fill={isMidnight ? warmAmber : vermilion} opacity="0.7" />
            </g>
            {isMidnight && (
              <g>
                <circle cx="150" cy="640" r="2.6" fill="#FDE047" className="k1-firefly-float" />
                <circle cx="1315" cy="620" r="2.3" fill="#FBBF24" className="k1-firefly-float" style={{ animationDelay: '-2.8s' }} />
                <circle cx="88" cy="495" r="2.1" fill="#FDE68A" className="k1-firefly-float" style={{ animationDelay: '-4.6s' }} />
              </g>
            )}
          </g>

          {/* Bottom Riverfront Watercolour Reflections */}
          <g opacity={isMidnight ? 0.28 : 0.2}>
            <rect x="0" y="854" width="1440" height="48" fill="url(#k1RiverWash)" />
            <g className="k1-birds-glide" style={{ animationDuration: '44s', animationDelay: '-18s' }}>
              <path d="M80 864 L145 864 L138 874 L88 874 Z" fill={inkSilhouette} />
              <rect x="96" y="855" width="32" height="9" rx="1.5" fill={inkSilhouette} />
            </g>
            <g className="k1-ripple-shift" stroke={waterWash} strokeLinecap="round">
              <path d="M35 868 Q245 860 490 869 Q740 876 990 867 Q1220 860 1410 869" strokeWidth="2.4" />
              <path d="M110 884 Q385 877 690 886 Q990 892 1340 883" strokeWidth="1.9" />
            </g>
          </g>
        </svg>
      </div>

      {/* Layer 4: Foreground Wrought-Iron Hanging Street Lantern */}
      <svg
        viewBox="0 0 120 155"
        className="hidden xl:block fixed left-1.5 top-16 w-24 h-32 opacity-90"
        fill="none"
      >
        <path
          d="M0 36 Q30 30 48 44 Q58 51 58 62"
          stroke={isMidnight ? '#94A3B8' : '#122645'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M0 46 Q20 42 35 36"
          stroke={isMidnight ? '#94A3B8' : '#122645'}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <g className="k1-lamp-sway">
          <circle cx="58" cy="79" r="36" fill="url(#k1LanternAura)" className="k1-lantern-pulse" />
          <polygon
            points="46,62 70,62 65,93 51,93"
            fill={isMidnight ? '#FDE047' : '#FFFDF8'}
            fillOpacity={isMidnight ? 0.92 : 0.84}
            stroke={isMidnight ? '#EAE4D7' : '#122645'}
            strokeWidth="2"
          />
          <path d="M44 62 L58 51 L72 62 Z" fill={isMidnight ? '#1E293B' : '#122645'} />
          <line x1="58" y1="62" x2="58" y2="93" stroke={isMidnight ? '#92400E' : '#122645'} strokeWidth="1" opacity="0.45" />
        </g>
      </svg>
    </div>
  );
};
