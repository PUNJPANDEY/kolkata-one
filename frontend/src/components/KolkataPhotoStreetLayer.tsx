import React, { useEffect, useState } from 'react';
import { useKolkataTheme } from '../context/themeCore';

const STREET_SCENES = [
  {
    id: 'bus',
    src: '/assets/streets/street_bus.jpg',
    panStart: 'scale(1.01) translate3d(-0.9%, 0.3%, 0)',
    panEnd: 'scale(1.06) translate3d(0.9%, -0.3%, 0)',
  },
  {
    id: 'taxi',
    src: '/assets/streets/street_taxi.jpg',
    panStart: 'scale(1.06) translate3d(0.8%, -0.2%, 0)',
    panEnd: 'scale(1.01) translate3d(-0.8%, 0.4%, 0)',
  },
  {
    id: 'auto',
    src: '/assets/streets/street_auto.jpg',
    panStart: 'scale(1.015) translate3d(-0.7%, -0.3%, 0)',
    panEnd: 'scale(1.06) translate3d(0.7%, 0.3%, 0)',
  },
  {
    id: 'tram',
    src: '/assets/streets/street_tram.jpg',
    panStart: 'scale(1.055) translate3d(0.8%, 0.3%, 0)',
    panEnd: 'scale(1.01) translate3d(-0.7%, -0.3%, 0)',
  },
  {
    id: 'metro',
    src: '/assets/streets/street_metro.jpg',
    panStart: 'scale(1.015) translate3d(-0.8%, 0.2%, 0)',
    panEnd: 'scale(1.055) translate3d(0.8%, -0.2%, 0)',
  },
] as const;

const SCENE_INTERVAL_MS = 5600;

interface KolkataPhotoStreetLayerProps {
  isPaused: boolean;
}

/**
 * Refined photographic streetscape background layer (`/assets/streets/street_*.jpg`).
 * Keeps full-viewport Kolkata transit photography rich, clear, and vibrant while
 * localized radial/directional gradients protect headline & heading legibility.
 */
export const KolkataPhotoStreetLayer: React.FC<KolkataPhotoStreetLayerProps> = ({ isPaused }) => {
  const { isMidnight } = useKolkataTheme();
  const [sceneIndex, setSceneIndex] = useState(0);

  useEffect(() => {
    STREET_SCENES.forEach(({ src }) => {
      const img = new Image();
      img.src = src;
      img.decode?.().catch(() => {});
    });
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || isPaused) return;

    const timer = setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % STREET_SCENES.length);
    }, SCENE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [isPaused]);

  return (
    <div
      data-testid="photorealistic-streetscape"
      data-active-scene={STREET_SCENES[sceneIndex].id}
      className="absolute inset-0 w-full h-full overflow-hidden will-change-transform"
      style={{ transform: 'translate3d(0, calc(var(--k1-scroll, 0px) * -0.10), 0)' }}
    >
      {STREET_SCENES.map((scene, idx) => {
        const isActive = idx === sceneIndex;
        return (
          <img
            key={scene.id}
            src={scene.src}
            alt=""
            draggable={false}
            data-testid={`street-scene-${scene.id}`}
            className="k1-street-photo absolute inset-0 w-full h-full object-cover object-[58%_54%]"
            style={{
              opacity: isActive ? (isMidnight ? 0.8 : 0.86) : 0,
              transform: isActive ? scene.panEnd : scene.panStart,
              filter: isMidnight
                ? 'brightness(0.66) contrast(1.12) saturate(0.92)'
                : 'brightness(1.01) contrast(1.06) saturate(1.06)',
            }}
          />
        );
      })}

      {/* Localized Cream Mode Scrim: protects top Hero text (desktop & mobile) + left headings while leaving street & transit vivid */}
      <div
        className="k1-street-scrim absolute inset-0"
        style={{
          opacity: isMidnight ? 0 : 1,
          background: [
            'radial-gradient(ellipse 68% 42% at 30% 20%, rgba(251,247,238,0.96) 0%, rgba(251,247,238,0.78) 54%, rgba(251,247,238,0) 100%)',
            'radial-gradient(ellipse 42% 24% at 21% 70%, rgba(251,247,238,0.88) 0%, rgba(251,247,238,0.42) 56%, rgba(251,247,238,0) 100%)',
            'linear-gradient(to bottom, rgba(251,247,238,0.90) 0%, rgba(251,247,238,0.62) 19%, rgba(251,247,238,0.16) 36%, rgba(251,247,238,0.04) 58%, rgba(251,247,238,0.22) 88%, rgba(251,247,238,0.76) 100%)',
          ].join(', '),
        }}
      />

      {/* Localized Midnight Mode Scrim: deep twilight framing around text & skyline preserving floodlit street vibrancy */}
      <div
        className="k1-street-scrim absolute inset-0"
        style={{
          opacity: isMidnight ? 1 : 0,
          background: [
            'radial-gradient(ellipse 68% 42% at 30% 20%, rgba(10,19,36,0.95) 0%, rgba(10,19,36,0.74) 54%, rgba(10,19,36,0) 100%)',
            'radial-gradient(ellipse 42% 24% at 21% 70%, rgba(10,19,36,0.86) 0%, rgba(10,19,36,0.40) 56%, rgba(10,19,36,0) 100%)',
            'linear-gradient(to bottom, rgba(10,19,36,0.88) 0%, rgba(10,19,36,0.58) 19%, rgba(10,19,36,0.16) 36%, rgba(10,19,36,0.06) 58%, rgba(10,19,36,0.24) 88%, rgba(10,19,36,0.78) 100%)',
            'radial-gradient(ellipse 46% 36% at 76% 64%, rgba(245,158,11,0.12) 0%, transparent 74%)',
          ].join(', '),
        }}
      />
    </div>
  );
};
