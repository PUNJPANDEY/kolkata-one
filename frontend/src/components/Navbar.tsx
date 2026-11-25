import React, { useState, useRef, useEffect } from 'react';
import { Menu, Sparkles, Info, CheckCircle2, AlertCircle } from 'lucide-react';

interface NavbarProps {
  onToggleSidebar: () => void;
  activeTabTitle: string;
  onOpenPlanner?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleSidebar,
  activeTabTitle,
  onOpenPlanner,
}) => {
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

  return (
    <header className="sticky top-0 z-30 bg-[#070D19]/90 backdrop-blur-md border-b border-slate-800/90 px-4 py-3 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-[#131F35] transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
          aria-label="Open Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile Brand */}
        <div className="flex items-center gap-1.5 lg:hidden shrink-0">
          <div className="w-7 h-7 rounded-lg bg-[#0D1627] border border-[#06D6C8]/30 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 48 48" className="w-4.5 h-4.5" fill="none">
              <path
                d="M10 31L17 15L24 26L31 15L38 31"
                stroke="#06D6C8"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M7 33C15 29.5 33 29.5 41 33"
                stroke="#F59E0B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="font-extrabold text-xs sm:text-sm text-white whitespace-nowrap">
            KOLKATA <span className="text-[#06D6C8]">ONE</span>
          </span>
        </div>

        {/* Desktop Active View Title */}
        <div className="hidden lg:block min-w-0">
          <h1 className="text-base font-bold text-[#F1F5F9] tracking-tight truncate">
            {activeTabTitle}
          </h1>
          <p className="text-[11px] text-[#94A3B8] font-medium truncate">
            Kolkata Multimodal Intelligence • Honest Fares & Feasibility Engine
          </p>
        </div>
      </div>

      {/* Right Action Bar */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {onOpenPlanner && (
          <button
            type="button"
            onClick={onOpenPlanner}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] text-xs font-extrabold shadow-sm shadow-[#06D6C8]/20 transition-all active:scale-[0.98] min-h-[38px]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Plan Route</span>
            <span className="sm:hidden">Route</span>
          </button>
        )}

        <div ref={popoverRef} className="relative pl-2 border-l border-slate-800">
          <button
            type="button"
            onClick={() => setStatusOpen((s) => !s)}
            aria-label="View transit data availability status"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#0D1627] hover:bg-[#131F35] border border-slate-700/80 text-xs text-[#F1F5F9] transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            <span className="hidden md:inline font-semibold">Fare & Data Policy</span>
            <Info className="w-3.5 h-3.5 text-[#94A3B8]" />
          </button>

          {statusOpen && (
            <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-[#0D1627] rounded-2xl border border-slate-700 shadow-2xl p-4 z-50 text-xs space-y-2.5 k1-animate-modal">
              <div className="font-bold text-[#F1F5F9] text-xs border-b border-slate-800 pb-2">
                Fare & Telemetry Transparency
              </div>
              <div className="flex items-start gap-2 text-[#94A3B8]">
                <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#F1F5F9]">Official Tariffs:</span> Kolkata Metro distance slabs, Hooghly Ferry, Suburban EMU & Tram fares.
                </div>
              </div>
              <div className="flex items-start gap-2 text-[#94A3B8]">
                <AlertCircle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#F1F5F9]">Estimated Pricing:</span> Bus stage fares, shared autos & metered taxi ranges via OSRM road distance.
                </div>
              </div>
              <div className="flex items-start gap-2 text-[#94A3B8]">
                <Info className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#F1F5F9]">Unavailable Live:</span> Real-time municipal vehicle GPS & app-cab surge APIs are not connected.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
