import React from 'react';
import { useKolkataTheme } from '../context/themeCore';

export const ThemeSwitcher: React.FC = () => {
  const { isMidnight, toggleTheme } = useKolkataTheme();

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isMidnight ? 'Switch to Cream Mode (Daylight)' : 'Switch to Midnight Mode (Full Moon Night)'}
      title={isMidnight ? 'Switch to Cream Mode' : 'Switch to Midnight Mode'}
      data-testid="theme-switcher"
      className="group relative flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-300 cursor-pointer select-none min-h-[38px]"
      style={{
        backgroundColor: 'var(--k1-bg-surface)',
        borderColor: 'var(--k1-border)',
        color: 'var(--k1-text-primary)',
        boxShadow: 'var(--k1-shadow-card)',
      }}
    >
      {/* Illustrated Celestial Icon: Sun in Cream Mode / Full Moon in Midnight Mode */}
      <span className="relative w-5 h-5 flex items-center justify-center shrink-0">
        {isMidnight ? (
          /* Illustrated FULL MOON (not a crescent) */
          <svg viewBox="0 0 32 32" className="w-5 h-5 transition-transform duration-500 group-hover:scale-110">
            <defs>
              <radialGradient id="k1ToggleMoon" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#FFFDF5" />
                <stop offset="65%" stopColor="#EAE0C8" />
                <stop offset="100%" stopColor="#C8BCA2" />
              </radialGradient>
            </defs>
            <circle cx="16" cy="16" r="11.5" fill="url(#k1ToggleMoon)" stroke="#F3EFE6" strokeWidth="1.2" />
            <circle cx="12" cy="13" r="2.1" fill="#B8AD95" opacity="0.45" />
            <circle cx="19.5" cy="18" r="2.7" fill="#B8AD95" opacity="0.38" />
            <circle cx="17.5" cy="10.5" r="1.4" fill="#B8AD95" opacity="0.4" />
          </svg>
        ) : (
          /* Illustrated Watercolour Sun */
          <svg viewBox="0 0 32 32" className="w-5 h-5 transition-transform duration-500 group-hover:rotate-45">
            <circle cx="16" cy="16" r="7.5" fill="#E85A34" opacity="0.92" />
            <circle cx="16" cy="16" r="5.5" fill="#F59E0B" opacity="0.7" />
            <g stroke="#C8232C" strokeWidth="1.6" strokeLinecap="round">
              <line x1="16" y1="2.5" x2="16" y2="5.5" />
              <line x1="16" y1="26.5" x2="16" y2="29.5" />
              <line x1="2.5" y1="16" x2="5.5" y2="16" />
              <line x1="26.5" y1="16" x2="29.5" y2="16" />
              <line x1="6.5" y1="6.5" x2="8.7" y2="8.7" />
              <line x1="23.3" y1="23.3" x2="25.5" y2="25.5" />
              <line x1="25.5" y1="6.5" x2="23.3" y2="8.7" />
              <line x1="8.7" y1="23.3" x2="6.5" y2="25.5" />
            </g>
          </svg>
        )}
      </span>

      <span className="text-xs font-bold tracking-tight hidden sm:inline lg:hidden xl:inline whitespace-nowrap">
        {isMidnight ? 'Midnight' : 'Cream'}
      </span>
    </button>
  );
};
