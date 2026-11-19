import React from 'react';
import { Menu, Train, Bell, Sparkles } from 'lucide-react';

interface NavbarProps {
  onToggleSidebar: () => void;
  activeTabTitle: string;
  onOpenPlanner?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleSidebar,
  activeTabTitle,
  onOpenPlanner
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {/* Mobile menu trigger */}
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Open Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Small Brand on Mobile */}
        <div className="flex items-center gap-2 lg:hidden">
          <div className="w-8 h-8 rounded-lg bg-[#102A43] flex items-center justify-center text-teal-400 font-bold">
            <Train className="w-5 h-5 text-[#16B8A6]" />
          </div>
          <span className="font-extrabold text-sm text-[#102A43]">KOLKATA ONE</span>
        </div>

        {/* Desktop Active View Title */}
        <div className="hidden lg:block">
          <h1 className="text-lg font-bold text-[#102A43] tracking-tight">{activeTabTitle}</h1>
          <p className="text-xs text-slate-500 font-medium">Urban Multimodal Transit Intelligence • Team AKYA</p>
        </div>
      </div>

      {/* Action / Notification Pill */}
      <div className="flex items-center gap-3">
        {onOpenPlanner && (
          <button
            onClick={onOpenPlanner}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16B8A6] hover:bg-[#0D9488] text-white text-xs font-semibold shadow-sm transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Find Journey</span>
          </button>
        )}

        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 text-xs text-slate-600">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></div>
          <span className="hidden md:inline font-medium text-slate-700">East-West Metro Operational</span>
          <div className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800">
            <Bell className="w-4 h-4" />
          </div>
        </div>
      </div>
    </header>
  );
};
