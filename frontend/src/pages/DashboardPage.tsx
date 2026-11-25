import React from 'react';
import { Navigation, Clock, ArrowRight, Sparkles } from 'lucide-react';
import { StatusBulletin } from '../components/StatusBulletin';
import { LocationItem } from '../types';

interface DashboardPageProps {
  onQuickRoute: (origId: string, destId: string) => void;
  onOpenPlanner: () => void;
  allLocations: LocationItem[];
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onQuickRoute,
  onOpenPlanner,
  allLocations,
}) => {
  const quickCorridors = [
    {
      title: 'Howrah Station ↔ Sector V, Salt Lake',
      tag: 'Flagship Corridor',
      origId: 'howrah_station',
      destId: 'sector_v_metro',
      time: '31 min via Underwater Green Metro',
      fare: '₹20 Official',
      modes: ['Metro', 'Walk'],
      highlight: true,
    },
    {
      title: 'Sealdah Railway Hub ↔ Sector V IT Park',
      tag: 'High Density Daily Commute',
      origId: 'sealdah_station',
      destId: 'sector_v_metro',
      time: '21 min via Green Line Metro',
      fare: '₹15 Official',
      modes: ['Metro'],
      highlight: false,
    },
    {
      title: 'Howrah Ghat ↔ Mahakaran Metro (BBD Bagh)',
      tag: 'Hooghly Riverfront Express',
      origId: 'howrah_ghat',
      destId: 'mahakaran_metro',
      time: '13 min (Ferry + 5m Walk)',
      fare: '₹6 Official',
      modes: ['Ferry', 'Walk'],
      highlight: false,
    },
    {
      title: 'Bidhannagar Road ↔ College More, Sector V',
      tag: 'Suburban Feeder Line',
      origId: 'bidhannagar_station',
      destId: 'college_more_sector_v',
      time: '12 min via Shared Auto',
      fare: '₹20 Est.',
      modes: ['Shared Auto', 'Bus'],
      highlight: false,
    },
  ];

  return (
    <div className="space-y-6 pb-12 k1-animate-page">
      <div className="bg-[#0D1627] rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#06D6C8]/10 text-[#06D6C8] text-xs font-bold border border-[#06D6C8]/25">
            <Sparkles className="w-3.5 h-3.5" />
            <span>KOLKATA ONE MOBILITY ENGINE</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F1F5F9]">
            Kolkata Urban Mobility Hub
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-xl leading-relaxed">
            Search any Kolkata address, inspect transparent ₹ fares, or launch one of the core corridors below.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPlanner}
          className="self-start md:self-auto px-6 py-3.5 rounded-2xl bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] font-extrabold text-sm shadow-md shadow-[#06D6C8]/20 transition-all flex items-center gap-2 shrink-0"
        >
          <Navigation className="w-4 h-4" />
          <span>Search Kolkata Location</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <StatusBulletin />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#F1F5F9]">Featured Kolkata Corridors</h3>
            <p className="text-xs text-[#94A3B8]">
              One-click launch into the Dynamic Journey & Fare Planner
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPlanner}
            className="text-xs font-semibold text-[#06D6C8] hover:underline"
          >
            Enter Custom Kolkata Origin & Destination →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickCorridors.map((c, i) => (
            <div
              key={i}
              onClick={() => onQuickRoute(c.origId, c.destId)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer group ${
                c.highlight
                  ? 'bg-[#131F35] border-[#06D6C8]/50 shadow-lg'
                  : 'bg-[#0D1627] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#070D19] text-[#94A3B8] border border-slate-800 uppercase tracking-wider">
                  {c.tag}
                </span>
                <span className="text-xs font-extrabold text-[#F59E0B] bg-[#F59E0B]/15 px-2 py-0.5 rounded-md border border-[#F59E0B]/30">
                  {c.fare}
                </span>
              </div>

              <h4 className="text-sm sm:text-base font-bold text-[#F1F5F9] group-hover:text-[#06D6C8] transition-colors">
                {c.title}
              </h4>

              <div className="flex items-center gap-2 mt-3 text-xs text-[#94A3B8] font-semibold">
                <Clock className="w-3.5 h-3.5 text-[#06D6C8]" />
                <span>{c.time}</span>
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800 text-xs">
                <div className="flex items-center gap-1.5">
                  {c.modes.map((m, midx) => (
                    <span
                      key={midx}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#070D19] border border-slate-800 text-[#94A3B8]"
                    >
                      {m}
                    </span>
                  ))}
                </div>
                <span className="text-xs font-bold text-[#06D6C8] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Plan & Compare <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#0D1627] border border-slate-800">
          <div className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-1">
            Kolkata Service Network
          </div>
          <div className="text-2xl font-black text-[#F1F5F9]">
            {allLocations.length || 18} Hubs + Open OSM
          </div>
          <p className="text-xs text-[#94A3B8] mt-1">
            Verified hubs plus bounded Kolkata OpenStreetMap address & coordinate lookup.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0D1627] border border-slate-800">
          <div className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-1">
            Feasibility Engine
          </div>
          <div className="text-2xl font-black text-[#06D6C8]">8 Modes Checked</div>
          <p className="text-xs text-[#94A3B8] mt-1">
            Distinguishes Available routes from "Can’t go using this route" transparently.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0D1627] border border-slate-800">
          <div className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-1">
            Fare Transparency
          </div>
          <div className="text-2xl font-black text-[#F59E0B]">Official + Est.</div>
          <p className="text-xs text-[#94A3B8] mt-1">
            Official KMRC/WBTIDC/EMU slabs alongside honest metered taxi & bus estimates.
          </p>
        </div>
      </div>
    </div>
  );
};
