import React from 'react';
import { 
  Navigation, 
  MapPin, 
  Compass, 
  Bookmark, 
  BarChart3, 
  Info, 
  Sparkles,
  Train,
  ShieldCheck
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
  setMobileOpen
}) => {
  const menuItems = [
    { id: 'landing', label: 'Overview', icon: Compass },
    { id: 'dashboard', label: 'Dashboard', icon: Navigation },
    { id: 'planner', label: 'Plan Journey', icon: Sparkles, badge: 'Smart' },
    { id: 'explore', label: 'Explore Locations', icon: MapPin },
    { id: 'saved', label: 'My Journeys', icon: Bookmark },
    { id: 'insights', label: 'Mobility Insights', icon: BarChart3, badge: 'City AI' },
    { id: 'about', label: 'About Us', icon: Info },
  ];

  const handleSelect = (id: string) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Sidebar */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-[#102A43] text-white flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-700/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#16B8A6] to-[#0D9488] flex items-center justify-center shadow-lg shadow-[#16B8A6]/20">
              <Train className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-wider text-white">KOLKATA ONE</span>
              </div>
              <p className="text-[10px] tracking-widest uppercase font-semibold text-[#16B8A6]">
                TEAM AKYA • CITY TRANSIT
              </p>
            </div>
          </div>
          <div className="mt-3 px-3 py-1.5 rounded-lg bg-[#173B57] text-[11px] text-slate-300 flex items-center justify-between border border-slate-700/50">
            <span className="font-medium text-slate-200">ONE CITY. CONNECTED.</span>
            <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Live Grid
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <div className="px-3 py-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Urban Mobility Platform
          </div>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#16B8A6] to-[#0D9488] text-white shadow-md shadow-[#16B8A6]/20'
                    : 'text-slate-300 hover:text-white hover:bg-[#173B57]/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    isActive ? 'bg-white/20 text-white' : 'bg-[#173B57] text-[#16B8A6] border border-[#16B8A6]/30'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Corridor Demonstration Indicator */}
        <div className="p-4 mx-4 mb-4 rounded-xl bg-[#173B57]/90 border border-slate-700/80 text-xs">
          <div className="flex items-center gap-1.5 text-amber-300 font-semibold mb-1">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Ideathon Showcase Corridor</span>
          </div>
          <div className="text-slate-300 text-[11px] leading-relaxed">
            <span className="font-semibold text-white">Howrah Station</span> ↔ <span className="font-semibold text-white">Sector V, Salt Lake</span>
            <div className="text-[10px] text-slate-400 mt-1">
              Supports intermediate riverways, rail, surface bus & expandable Kolkata nodes.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-700/60 text-center text-[11px] text-slate-400">
          KOLKATA ONE v1.0 • Built with Google Antigravity
        </div>
      </aside>
    </>
  );
};
