import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Home, Tag, Bus, Landmark, Clock, Bookmark, ShieldCheck, X, Sparkles, SlidersHorizontal } from 'lucide-react';
import { ThemeSwitcher } from './ThemeSwitcher';
import { useKolkataTheme } from '../context/themeCore';
import { tr } from '../services/i18n';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

/**
 * Clean Mobile Slide-Over Drawer (desktop uses the top editorial header bar).
 */
export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  mobileOpen,
  setMobileOpen,
}) => {
  const { simpleMode, toggleSimpleMode, isMidnight, language } = useKolkataTheme();

  // Close mobile drawer automatically when browser resizes across lg (1024px) desktop breakpoint
  useEffect(() => {
    if (!mobileOpen || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const syncDrawer = () => {
      if (mq.matches) setMobileOpen(false);
    };
    syncDrawer();
    mq.addEventListener?.('change', syncDrawer);
    return () => mq.removeEventListener?.('change', syncDrawer);
  }, [mobileOpen, setMobileOpen]);

  const menuItems = simpleMode
    ? [
        { id: 'home', label: tr(language, 'navHome'), icon: Home },
        { id: 'transport', label: tr(language, 'navTransport'), icon: Bus },
        { id: 'explore', label: tr(language, 'navExplore'), icon: Landmark },
        { id: 'saved', label: tr(language, 'navSaved'), icon: Bookmark },
        { id: 'insights', label: tr(language, 'navInsights'), icon: Clock },
        { id: 'settings', label: tr(language, 'navSettings'), icon: SlidersHorizontal },
      ]
    : [
        { id: 'home', label: tr(language, 'navHome'), icon: Home },
        { id: 'planner', label: tr(language, 'navPlan'), icon: Tag },
        { id: 'transport', label: tr(language, 'navTransport'), icon: Bus },
        { id: 'explore', label: tr(language, 'navExplore'), icon: Landmark },
        { id: 'saved', label: tr(language, 'navSaved'), icon: Bookmark },
        { id: 'insights', label: tr(language, 'navInsights'), icon: Clock },
        { id: 'settings', label: tr(language, 'navSettings'), icon: SlidersHorizontal },
      ];

  const handleSelect = (id: string) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  if (!mobileOpen) return null;

  const drawerNode = (
    <div className="lg:hidden">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[950]"
        onClick={() => setMobileOpen(false)}
      />

      <aside
        className="fixed top-0 bottom-0 left-0 z-[1000] w-72 max-w-[85vw] flex flex-col border-r k1-overlay-surface k1-animate-page"
        style={{
          backgroundColor: 'var(--k1-bg-overlay)',
          borderColor: 'var(--k1-border-strong)',
          color: 'var(--k1-text-primary)',
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--k1-border)' }}
        >
          <img
            src="/assets/kolkata-one-logo.png"
            alt="Kolkata One — One City. Connected Movement."
            className="h-11 w-auto object-contain select-none transition-[filter] duration-300"
            style={
              isMidnight
                ? {
                    filter:
                      'drop-shadow(0 0 1.2px rgba(251, 247, 238, 0.92)) drop-shadow(0 0 7px rgba(251, 247, 238, 0.34))',
                  }
                : undefined
            }
          />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-2 rounded-xl border"
            style={{ borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-all min-h-[44px]"
                style={{
                  backgroundColor: isActive ? 'var(--k1-primary)' : 'transparent',
                  color: isActive ? '#FFFFFF' : 'var(--k1-text-primary)',
                }}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t space-y-3" style={{ borderColor: 'var(--k1-border)' }}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: 'var(--k1-text-secondary)' }}>
              Simple Mode
            </span>
            <button
              type="button"
              onClick={toggleSimpleMode}
              aria-pressed={simpleMode}
              className="px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              style={
                simpleMode
                  ? { backgroundColor: 'var(--k1-primary)', borderColor: 'var(--k1-primary)', color: '#FFFFFF' }
                  : { backgroundColor: 'var(--k1-bg-surface)', borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }
              }
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{simpleMode ? 'On' : 'Off'}</span>
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: 'var(--k1-text-secondary)' }}>
              Atmosphere
            </span>
            <ThemeSwitcher />
          </div>
          <div
            className="p-3 rounded-xl border text-[11px] flex items-start gap-2"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-amber)' }} />
            <span>Kolkata & Howrah Metropolitan Service Area</span>
          </div>
        </div>
      </aside>
    </div>
  );

  if (typeof document === 'undefined') return drawerNode;
  return createPortal(drawerNode, document.body);
};
