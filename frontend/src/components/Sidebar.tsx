import React from 'react';
import {
  Navigation,
  MapPin,
  Compass,
  Bookmark,
  BarChart3,
  Info,
  Sparkles,
  ShieldCheck,
  X,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  mobileOpen,
  setMobileOpen,
}) => {
  const menuItems = [
    { id: 'landing', label: 'Overview', icon: Compass },
    { id: 'dashboard', label: 'Mobility Hub', icon: Navigation },
    { id: 'planner', label: 'Plan & Navigate', icon: Sparkles, badge: 'Live' },
    { id: 'explore', label: 'Explore Kolkata', icon: MapPin },
    { id: 'saved', label: 'Saved Routes', icon: Bookmark },
    { id: 'insights', label: 'Mobility Insights', icon: BarChart3, badge: 'Data' },
    { id: 'about', label: 'Architecture & Team', icon: Info },
  ];

  const handleSelect = (id: string) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs z-[950] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-[1000] w-72 bg-[#070D19] text-[#F1F5F9] flex flex-col border-r border-slate-800/90 transition-transform duration-300 ease-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0D1627] border border-[#06D6C8]/35 flex items-center justify-center shrink-0 shadow-md shadow-[#06D6C8]/10">
                <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none">
                  <path
                    d="M10 31L17 15L24 26L31 15L38 31"
                    stroke="#06D6C8"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M7 33C15 29.5 33 29.5 41 33"
                    stroke="#F59E0B"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle cx="24" cy="13" r="3" fill="#E14D43" />
                </svg>
              </div>
              <div>
                <span className="font-extrabold text-lg tracking-wider text-white block leading-none">
                  KOLKATA <span className="text-[#06D6C8]">ONE</span>
                </span>
                <p className="text-[10px] tracking-widest uppercase font-semibold text-[#94A3B8] mt-1">
                  One City. Connected Movement.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-4 px-3 py-2 rounded-xl bg-[#0D1627] text-[11px] text-[#94A3B8] flex items-center justify-between border border-slate-800">
            <span className="font-semibold text-[#F1F5F9]">Kolkata Transit Grid</span>
            <span className="flex items-center gap-1.5 text-[10px] text-[#06D6C8] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
              Active
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
            Kolkata Mobility Suite
          </div>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-all min-h-[44px] ${
                  isActive
                    ? 'bg-[#06D6C8] text-[#070D19] shadow-md shadow-[#06D6C8]/20'
                    : 'text-[#94A3B8] hover:text-white hover:bg-[#131F35]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#070D19]' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-[#070D19]/15 text-[#070D19]'
                        : 'bg-[#131F35] text-[#06D6C8] border border-[#06D6C8]/25'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Kolkata Service Area Badge */}
        <div className="p-4 mx-4 mb-4 rounded-xl bg-[#0D1627] border border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 text-[#F59E0B] font-bold mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Kolkata Metropolitan Scope</span>
          </div>
          <p className="text-[#94A3B8] text-[11px] leading-relaxed">
            Covers Howrah, Central Kolkata, Salt Lake, New Town, Dum Dum, Behala & Garia with official fare slabs and route feasibility checks.
          </p>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-800/80 text-center text-[11px] text-[#64748B]">
          KOLKATA ONE v3.0 • Team AKYA
        </div>
      </aside>
    </>
  );
};
