import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Home,
  Tag,
  Bus,
  Landmark,
  Clock,
  Bell,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  Info,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { ThemeSwitcher } from './ThemeSwitcher';
import { useKolkataTheme } from '../context/themeCore';
import { tr } from '../services/i18n';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onToggleMobileMenu: () => void;
  updateAvailableBadge?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onToggleMobileMenu,
  updateAvailableBadge = false,
}) => {
  const { simpleMode, toggleSimpleMode, isMidnight, language } = useKolkataTheme();
  const [statusOpen, setStatusOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setStatusOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const navItems = simpleMode
    ? [
        { id: 'home', label: tr(language, 'navHome'), icon: Home },
        { id: 'transport', label: tr(language, 'navTransport'), icon: Bus },
        { id: 'explore', label: tr(language, 'navExplore'), icon: Landmark },
        { id: 'insights', label: tr(language, 'navInsights'), icon: Clock },
      ]
    : [
        { id: 'home', label: tr(language, 'navHome'), icon: Home },
        { id: 'planner', label: tr(language, 'navPlan'), icon: Tag },
        { id: 'transport', label: tr(language, 'navTransport'), icon: Bus },
        { id: 'explore', label: tr(language, 'navExplore'), icon: Landmark },
        { id: 'insights', label: tr(language, 'navInsights'), icon: Clock },
      ];

  return (
    <header
      className="sticky top-0 z-40 k1-glass-panel border-b transition-colors duration-300"
      style={{
        backgroundColor: 'var(--k1-bg-header)',
        borderColor: 'var(--k1-border)',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-[76px] flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Official Kolkata One Brand Identity */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Open Navigation Menu"
            className="lg:hidden p-1.5 sm:p-2 rounded-xl border transition-colors min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-primary)',
            }}
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('home')}
            aria-label="Kolkata One — One City. Connected Movement."
            data-testid="brand-logo-button"
            className="flex items-center cursor-pointer shrink-0 py-1 pr-1 rounded-xl transition-opacity hover:opacity-90"
          >
            <img
              src="/assets/kolkata-one-logo.png"
              alt="Kolkata One — One City. Connected Movement."
              data-testid="header-official-logo"
              className="h-10 xl:h-[54px] w-auto object-contain select-none transition-[filter] duration-300"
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
        </div>

        {/* Center Navigation Pills (Desktop) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1 xl:gap-1.5 border-b pb-1"
          style={{ borderColor: 'var(--k1-border)' }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative px-2.5 xl:px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active ? 'shadow-sm' : 'hover:opacity-85'
                }`}
                style={{
                  backgroundColor: active ? 'var(--k1-primary)' : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--k1-text-primary)',
                }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Simple Mode, Theme Switcher, Data Status Bell, Saved Commutes */}
        <div className="flex items-center gap-1 sm:gap-1.5 xl:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleSimpleMode}
            aria-pressed={simpleMode}
            data-testid="simple-mode-toggle"
            aria-label={
              simpleMode
                ? 'Switch back to standard detailed interface'
                : 'Enable Simple Mode for an easier, plain-language experience'
            }
            title={simpleMode ? 'Simple Mode is On (click for full options)' : 'Turn on Simple Mode'}
            className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 xl:px-3 py-1.5 rounded-full border text-[11px] sm:text-xs font-bold transition-all cursor-pointer select-none min-h-[36px] sm:min-h-[38px]"
            style={
              simpleMode
                ? {
                    backgroundColor: 'var(--k1-primary)',
                    borderColor: 'var(--k1-primary)',
                    color: '#FFFFFF',
                    boxShadow: 'var(--k1-shadow-card)',
                  }
                : {
                    backgroundColor: 'var(--k1-bg-surface)',
                    borderColor: 'var(--k1-border)',
                    color: 'var(--k1-text-primary)',
                    boxShadow: 'var(--k1-shadow-card)',
                  }
            }
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden min-[440px]:inline lg:hidden xl:inline whitespace-nowrap">Simple Mode</span>
            <span className="min-[440px]:hidden lg:inline xl:hidden whitespace-nowrap">Simple</span>
          </button>

          <ThemeSwitcher />

          <div ref={popoverRef} className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setStatusOpen((s) => !s)}
              aria-label="Fare and telemetry updates"
              className="w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--k1-bg-surface)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-primary)',
              }}
            >
              <Bell className="w-4 h-4" />
            </button>

            {statusOpen && (
              <div
                className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border p-4 z-50 text-xs space-y-2.5 k1-overlay-surface k1-animate-modal"
                style={{
                  backgroundColor: 'var(--k1-bg-overlay)',
                  borderColor: 'var(--k1-border-strong)',
                  color: 'var(--k1-text-primary)',
                }}
              >
                <div
                  className="font-bold text-xs border-b pb-2"
                  style={{ borderColor: 'var(--k1-border)' }}
                >
                  Fare & Telemetry Policy
                </div>
                <div className="flex items-start gap-2" style={{ color: 'var(--k1-text-secondary)' }}>
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-emerald)' }} />
                  <div>
                    <strong style={{ color: 'var(--k1-text-primary)' }}>Official Tariffs:</strong> Metro slabs (₹5–₹30), Hooghly Ferry (₹6), Suburban EMU & Tram.
                  </div>
                </div>
                <div className="flex items-start gap-2" style={{ color: 'var(--k1-text-secondary)' }}>
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-amber)' }} />
                  <div>
                    <strong style={{ color: 'var(--k1-text-primary)' }}>Estimated Pricing:</strong> WBTC Bus stage fares, Autos & Metered Taxi ranges via OSRM.
                  </div>
                </div>
                <div className="flex items-start gap-2" style={{ color: 'var(--k1-text-secondary)' }}>
                  <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-text-muted)' }} />
                  <div>
                    <strong style={{ color: 'var(--k1-text-primary)' }}>Unavailable Live:</strong> Municipal bus GPS & app-cab surge APIs are not connected.
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            aria-label={tr(language, 'navSaved')}
            title={tr(language, 'navSaved')}
            className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: activeTab === 'saved' ? 'var(--k1-ink)' : 'var(--k1-primary)',
              color: activeTab === 'saved' ? 'var(--k1-bg-canvas)' : '#FFFFFF',
            }}
          >
            <Bookmark className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            aria-label={tr(language, 'navSettings')}
            title={tr(language, 'navSettings')}
            data-testid="nav-settings-btn"
            className="relative w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer"
            style={
              activeTab === 'settings'
                ? {
                    backgroundColor: 'var(--k1-primary)',
                    borderColor: 'var(--k1-primary)',
                    color: '#FFFFFF',
                  }
                : {
                    backgroundColor: 'var(--k1-bg-surface)',
                    borderColor: 'var(--k1-border)',
                    color: 'var(--k1-text-primary)',
                  }
            }
          >
            <SlidersHorizontal className="w-4 h-4" />
            {updateAvailableBadge && (
              <span
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: 'var(--k1-emerald)' }}
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
