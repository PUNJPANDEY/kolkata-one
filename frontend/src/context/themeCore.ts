import { createContext, useContext } from 'react';

export type KolkataTheme = 'cream' | 'midnight';
export type LiquidGlassIntensity = 'subtle' | 'balanced' | 'strong';
export type AppLanguage = 'en' | 'bn';

export interface LiquidGlassSettings {
  enabled: boolean;
  intensity: LiquidGlassIntensity;
  blurPx: number;
  /** Surface opacity percentage (62 = most translucent glass, 96 = nearly solid) */
  opacityPct: number;
}

export const GLASS_INTENSITY_PRESETS: Record<
  LiquidGlassIntensity,
  { blurPx: number; opacityPct: number; label: string }
> = {
  subtle: { blurPx: 8, opacityPct: 88, label: 'Subtle' },
  balanced: { blurPx: 14, opacityPct: 78, label: 'Balanced' },
  strong: { blurPx: 20, opacityPct: 68, label: 'Strong' },
};

export const DEFAULT_GLASS_SETTINGS: LiquidGlassSettings = {
  enabled: true,
  intensity: 'balanced',
  blurPx: GLASS_INTENSITY_PRESETS.balanced.blurPx,
  opacityPct: GLASS_INTENSITY_PRESETS.balanced.opacityPct,
};

export interface ThemeContextValue {
  theme: KolkataTheme;
  isMidnight: boolean;
  isTransitioning: boolean;
  toggleTheme: (origin?: { x: number; y: number }) => void;
  setThemeDirect: (next: KolkataTheme) => void;
  simpleMode: boolean;
  toggleSimpleMode: () => void;
  glass: LiquidGlassSettings;
  setGlassEnabled: (enabled: boolean) => void;
  setGlassIntensity: (intensity: LiquidGlassIntensity) => void;
  setGlassCustom: (patch: Partial<Pick<LiquidGlassSettings, 'blurPx' | 'opacityPct'>>) => void;
  resetGlassSettings: () => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function useKolkataTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useKolkataTheme must be used inside ThemeProvider');
  }
  return ctx;
}
