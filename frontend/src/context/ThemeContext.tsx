import React, { useState, useEffect, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import {
  AppLanguage,
  DEFAULT_GLASS_SETTINGS,
  GLASS_INTENSITY_PRESETS,
  KolkataTheme,
  LiquidGlassIntensity,
  LiquidGlassSettings,
  ThemeContext,
} from './themeCore';

const STORAGE_KEY = 'kolkata_one_theme_v1';
const SIMPLE_MODE_KEY = 'kolkata_one_simple_mode_v1';
const GLASS_KEY = 'kolkata_one_liquid_glass_v1';
const LANG_KEY = 'kolkata_one_lang_v1';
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

function getInitialGlass(): LiquidGlassSettings {
  try {
    const raw = localStorage.getItem(GLASS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LiquidGlassSettings>;
      const intensity: LiquidGlassIntensity =
        parsed.intensity === 'subtle' ||
        parsed.intensity === 'balanced' ||
        parsed.intensity === 'strong'
          ? parsed.intensity
          : DEFAULT_GLASS_SETTINGS.intensity;
      const blurPx =
        typeof parsed.blurPx === 'number'
          ? Math.min(24, Math.max(0, Math.round(parsed.blurPx)))
          : GLASS_INTENSITY_PRESETS[intensity].blurPx;
      const opacityPct =
        typeof parsed.opacityPct === 'number'
          ? Math.min(96, Math.max(60, Math.round(parsed.opacityPct)))
          : GLASS_INTENSITY_PRESETS[intensity].opacityPct;
      return {
        enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
        intensity,
        blurPx,
        opacityPct,
      };
    }
  } catch {
    // ignore malformed cache
  }
  return { ...DEFAULT_GLASS_SETTINGS };
}

function getInitialLang(): AppLanguage {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'bn' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return 'en';
}

function applyLiquidGlassTokens(theme: KolkataTheme, glass: LiquidGlassSettings) {
  const root = document.documentElement;
  root.setAttribute('data-liquid-glass', glass.enabled ? 'true' : 'false');
  root.setAttribute('data-glass-intensity', glass.intensity);

  if (!glass.enabled) {
    root.style.setProperty('--k1-glass-blur', '0px');
    root.style.setProperty(
      '--k1-bg-surface',
      theme === 'midnight' ? '#101D35' : '#FFFDF8'
    );
    root.style.setProperty(
      '--k1-bg-elevated',
      theme === 'midnight' ? '#162746' : '#F4EDE0'
    );
    root.style.setProperty(
      '--k1-bg-glass',
      theme === 'midnight' ? 'rgba(10, 19, 36, 0.96)' : 'rgba(251, 247, 238, 0.96)'
    );
    root.style.setProperty(
      '--k1-bg-header',
      theme === 'midnight' ? '#0A1324' : '#FBF7EE'
    );
    root.style.setProperty(
      '--k1-bg-overlay',
      theme === 'midnight' ? '#101D35' : '#FFFDF8'
    );
    root.style.setProperty(
      '--k1-bg-popover',
      theme === 'midnight' ? '#101D35' : '#FFFDF8'
    );
    root.style.setProperty(
      '--k1-glass-highlight',
      'none'
    );
    return;
  }

  const alpha = (glass.opacityPct / 100).toFixed(2);
  const elevAlpha = Math.min(0.95, glass.opacityPct / 100 + 0.04).toFixed(2);
  const headerAlpha = Math.min(0.95, Math.max(0.90, glass.opacityPct / 100 + 0.12)).toFixed(2);

  root.style.setProperty('--k1-glass-blur', `${glass.blurPx}px`);
  if (theme === 'midnight') {
    root.style.setProperty('--k1-bg-surface', `rgba(16, 29, 53, ${alpha})`);
    root.style.setProperty('--k1-bg-elevated', `rgba(22, 39, 70, ${elevAlpha})`);
    root.style.setProperty('--k1-bg-glass', `rgba(10, 19, 36, ${headerAlpha})`);
    root.style.setProperty('--k1-bg-header', `rgba(10, 19, 36, ${headerAlpha})`);
    root.style.setProperty('--k1-bg-overlay', 'rgba(16, 29, 53, 0.965)');
    root.style.setProperty('--k1-bg-popover', 'rgba(16, 29, 53, 0.985)');
    root.style.setProperty(
      '--k1-glass-highlight',
      'inset 0 1px 0 rgba(255, 255, 255, 0.14), inset 0 -1px 0 rgba(255, 255, 255, 0.04)'
    );
  } else {
    root.style.setProperty('--k1-bg-surface', `rgba(255, 253, 248, ${alpha})`);
    root.style.setProperty('--k1-bg-elevated', `rgba(244, 237, 224, ${elevAlpha})`);
    root.style.setProperty('--k1-bg-glass', `rgba(251, 247, 238, ${headerAlpha})`);
    root.style.setProperty('--k1-bg-header', `rgba(251, 247, 238, ${headerAlpha})`);
    root.style.setProperty('--k1-bg-overlay', 'rgba(255, 253, 248, 0.965)');
    root.style.setProperty('--k1-bg-popover', 'rgba(255, 253, 248, 0.985)');
    root.style.setProperty(
      '--k1-glass-highlight',
      'inset 0 1px 0 rgba(255, 255, 255, 0.78), inset 0 -1px 0 rgba(15, 36, 66, 0.04)'
    );
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<KolkataTheme>(getInitialTheme);
  const [simpleMode, setSimpleMode] = useState<boolean>(getInitialSimpleMode);
  const [glass, setGlass] = useState<LiquidGlassSettings>(getInitialGlass);
  const [language, setLanguageState] = useState<AppLanguage>(getInitialLang);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  const themeRef = useRef<KolkataTheme>(theme);
  const glassRef = useRef<LiquidGlassSettings>(glass);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeViewTransitionRef = useRef<{
    skipTransition?: () => void;
    ready?: Promise<void>;
    finished?: Promise<void>;
  } | null>(null);
  const activeRevealAnimRef = useRef<Animation | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    glassRef.current = glass;
    document.documentElement.setAttribute('data-theme', theme);
    applyLiquidGlassTokens(theme, glass);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme, glass]);

  useEffect(() => {
    try {
      localStorage.setItem(GLASS_KEY, JSON.stringify(glass));
    } catch {
      // ignore
    }
  }, [glass]);

  useEffect(() => {
    document.documentElement.setAttribute('data-simple-mode', simpleMode ? 'true' : 'false');
    try {
      localStorage.setItem(SIMPLE_MODE_KEY, simpleMode ? 'true' : 'false');
    } catch {
      // ignore
    }
  }, [simpleMode]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', language === 'bn' ? 'bn' : 'en');
    try {
      localStorage.setItem(LANG_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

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

  const setGlassEnabled = useCallback((enabled: boolean) => {
    setGlass((prev) => ({ ...prev, enabled }));
  }, []);

  const setGlassIntensity = useCallback((intensity: LiquidGlassIntensity) => {
    const preset = GLASS_INTENSITY_PRESETS[intensity];
    setGlass((prev) => ({
      ...prev,
      enabled: true,
      intensity,
      blurPx: preset.blurPx,
      opacityPct: preset.opacityPct,
    }));
  }, []);

  const setGlassCustom = useCallback(
    (patch: Partial<Pick<LiquidGlassSettings, 'blurPx' | 'opacityPct'>>) => {
      setGlass((prev) => ({
        ...prev,
        blurPx:
          typeof patch.blurPx === 'number'
            ? Math.min(24, Math.max(0, Math.round(patch.blurPx)))
            : prev.blurPx,
        opacityPct:
          typeof patch.opacityPct === 'number'
            ? Math.min(96, Math.max(60, Math.round(patch.opacityPct)))
            : prev.opacityPct,
      }));
    },
    []
  );

  const resetGlassSettings = useCallback(() => {
    setGlass({ ...DEFAULT_GLASS_SETTINGS });
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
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
    applyLiquidGlassTokens(next, glassRef.current);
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
    const ox = origin && Number.isFinite(origin.x) ? origin.x : Math.round(vw * 0.84);
    const oy = origin && Number.isFinite(origin.y) ? origin.y : 36;
    const endRadius = Math.ceil(Math.hypot(Math.max(ox, vw - ox), Math.max(oy, vh - oy)));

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
      applyLiquidGlassTokens(next, glassRef.current);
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
        // ignore
      }

      document.documentElement.classList.add('k1-vt-running');
      setIsTransitioning(true);

      const vt = docWithVT.startViewTransition(() => {
        flushSync(() => {
          document.documentElement.setAttribute('data-theme', next);
          applyLiquidGlassTokens(next, glassRef.current);
          setTheme(next);
        });
      });

      activeViewTransitionRef.current = vt;

      vt.ready
        ?.then(() => {
          if (activeViewTransitionRef.current !== vt) return;
          activeRevealAnimRef.current?.cancel();
          activeRevealAnimRef.current = document.documentElement.animate(
            [
              { clipPath: `circle(0px at ${ox}px ${oy}px)`, opacity: 0.72 },
              {
                clipPath: `circle(${Math.round(endRadius * 0.14)}px at ${ox}px ${oy}px)`,
                opacity: 1,
                offset: 0.14,
              },
              { clipPath: `circle(${endRadius}px at ${ox}px ${oy}px)`, opacity: 1 },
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
          // ignore
        });

      vt.finished
        ?.catch(() => {
          // ignore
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

    document.documentElement.setAttribute('data-theme', next);
    applyLiquidGlassTokens(next, glassRef.current);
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
        glass,
        setGlassEnabled,
        setGlassIntensity,
        setGlassCustom,
        resetGlassSettings,
        language,
        setLanguage,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
