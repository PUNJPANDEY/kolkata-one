import { createContext, useContext } from 'react';

export type KolkataTheme = 'cream' | 'midnight';

export interface ThemeContextValue {
  theme: KolkataTheme;
  isMidnight: boolean;
  isTransitioning: boolean;
  toggleTheme: (origin?: { x: number; y: number }) => void;
  setThemeDirect: (next: KolkataTheme) => void;
  simpleMode: boolean;
  toggleSimpleMode: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function useKolkataTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useKolkataTheme must be used inside ThemeProvider');
  }
  return ctx;
}
