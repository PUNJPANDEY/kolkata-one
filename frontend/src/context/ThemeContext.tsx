import React, { useState, useEffect, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import { ThemeContext, KolkataTheme } from './themeCore';

const STORAGE_KEY = 'kolkata_one_theme_v1';
const SIMPLE_MODE_KEY = 'kolkata_one_simple_mode_v1';
const THEME_TRANSITION_MS = 640;

function getInitialTheme(): KolkataTheme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'cream' || saved === 'midnight') return saved;
  } catch {
    // ignore storage restriction
  }
  return 'cream';
}

function getInitialSimpleMode(): boolean {
  try {
    return localStorage.getItem(SIMPLE_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<KolkataTheme>(getInitialTheme);
  const [simpleMode, setSimpleMode] = useState<boolean>(getInitialSimpleMode);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  const themeRef = useRef<KolkataTheme>(theme);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeViewTransitionRef = useRef<{
    skipTransition?: () => void;
    ready?: Promise<void>;
    finished?: Promise<void>;
  } | null>(null);
  const activeRevealAnimRef = useRef<Animation | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage error
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-simple-mode', simpleMode ? 'true' : 'false');
    try {
      localStorage.setItem(SIMPLE_MODE_KEY, simpleMode ? 'true' : 'false');
    } catch {
      // ignore storage error
    }
  }, [simpleMode]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
      document.documentElement.classList.remove('k1-vt-running');
    };
  }, []);

  const toggleSimpleMode = useCallback(() => {
    setSimpleMode((prev) => !prev);
  }, []);

  const setThemeDirect = useCallback((next: KolkataTheme) => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    try {
      activeViewTransitionRef.current?.skipTransition?.();
    } catch {
      // ignore skipped transition
    }
    activeViewTransitionRef.current = null;
    document.documentElement.classList.remove('k1-vt-running');
    themeRef.current = next;
    document.documentElement.setAttribute('data-theme', next);
    setTheme(next);
    setIsTransitioning(false);
  }, []);

  const toggleTheme = useCallback((origin?: { x: number; y: number }) => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }

    const next: KolkataTheme = themeRef.current === 'cream' ? 'midnight' : 'cream';
    themeRef.current = next;

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const ox =
      origin && Number.isFinite(origin.x) ? origin.x : Math.round(vw * 0.84);
    const oy =
      origin && Number.isFinite(origin.y) ? origin.y : 36;
    const endRadius = Math.ceil(
      Math.hypot(Math.max(ox, vw - ox), Math.max(oy, vh - oy))
    );

    document.documentElement.style.setProperty('--k1-switch-x', `${ox}px`);
    document.documentElement.style.setProperty('--k1-switch-y', `${oy}px`);
    document.documentElement.style.setProperty('--k1-reveal-radius', `${endRadius}px`);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      try {
        activeViewTransitionRef.current?.skipTransition?.();
      } catch {
        // ignore
      }
      activeViewTransitionRef.current = null;
      document.documentElement.classList.remove('k1-vt-running');
      document.documentElement.setAttribute('data-theme', next);
      setTheme(next);
      setIsTransitioning(false);
      return;
    }

    const docWithVT = document as Document & {
      startViewTransition?: (updateCb: () => void) => {
        skipTransition: () => void;
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };

    if (typeof docWithVT.startViewTransition === 'function') {
      try {
        activeViewTransitionRef.current?.skipTransition?.();
      } catch {
        // ignore mid-flight abort
      }

      document.documentElement.classList.add('k1-vt-running');
      setIsTransitioning(true);

      const vt = docWithVT.startViewTransition(() => {
        flushSync(() => {
          document.documentElement.setAttribute('data-theme', next);
          setTheme(next);
        });
      });

      activeViewTransitionRef.current = vt;

      // Clean radial reveal spreading smoothly from the clicked Sun/Moon toggle across the interface
      vt.ready
        ?.then(() => {
          if (activeViewTransitionRef.current !== vt) return;
          activeRevealAnimRef.current?.cancel();
          activeRevealAnimRef.current = document.documentElement.animate(
            [
              {
                clipPath: `circle(0px at ${ox}px ${oy}px)`,
                opacity: 0.72,
              },
              {
                clipPath: `circle(${Math.round(endRadius * 0.14)}px at ${ox}px ${oy}px)`,
                opacity: 1,
                offset: 0.14,
              },
              {
                clipPath: `circle(${endRadius}px at ${ox}px ${oy}px)`,
                opacity: 1,
              },
            ],
            {
              duration: THEME_TRANSITION_MS,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'none',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // ignore aborted ready promise on rapid toggle
        });

      vt.finished
        ?.catch(() => {
          // ignore AbortError on rapid toggle
        })
        .finally(() => {
          if (activeViewTransitionRef.current === vt) {
            activeRevealAnimRef.current?.cancel();
            activeRevealAnimRef.current = null;
            activeViewTransitionRef.current = null;
            document.documentElement.classList.remove('k1-vt-running');
            setIsTransitioning(false);
          }
        });
      return;
    }

    // Fallback for browsers without View Transitions API: synchronized CSS color transitions
    document.documentElement.setAttribute('data-theme', next);
    setTheme(next);
    setIsTransitioning(true);
    transitionTimerRef.current = setTimeout(() => {
      setIsTransitioning(false);
      transitionTimerRef.current = null;
    }, THEME_TRANSITION_MS);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isMidnight: theme === 'midnight',
        isTransitioning,
        toggleTheme,
        setThemeDirect,
        simpleMode,
        toggleSimpleMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
