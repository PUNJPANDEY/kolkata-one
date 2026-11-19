import React from 'react';
import { 
  Navigation, 
  MapPin, 
  Clock, 
  IndianRupee, 
  ArrowRight, 
  Sparkles, 
  Train, 
  Bus, 
  Ship, 
  Zap, 
  TrendingUp, 
  ShieldCheck, 
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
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
  allLocations
}) => {
  const quickCorridors = [
    {
      title: 'Howrah Station ↔ Sector V, Salt Lake',
      tag: 'Flagship Demonstration Corridor',
      origId: 'howrah_station',
      destId: 'sector_v_metro',
      time: '27 min via Underwater Green Metro',
      fare: '₹20',
      modes: ['Metro', 'Feeder Walk'],
      highlight: true
    },
    {
      title: 'Sealdah Railway Hub ↔ Sector V IT Park',
      tag: 'High Density Daily Commute',
      origId: 'sealdah_station',
      destId: 'sector_v_metro',
      time: '18 min via Green Line Metro',
      fare: '₹15',
      modes: ['Metro'],
      highlight: false
    },
    {
      title: 'Howrah Ghat ↔ Fairlie Place & Mahakaran',
      tag: 'Hooghly Riverfront Express',
      origId: 'howrah_ghat',
      destId: 'mahakaran_metro',
      time: '10 min (Ferry + 5m Walk)',
      fare: '₹6',
      modes: ['Ferry', 'Walk'],
      highlight: false
    },
    {
      title: 'Bidhannagar Road ↔ College More, Sector V',
      tag: 'Suburban Feeder Line',
      origId: 'bidhannagar_station',
      destId: 'college_more_sector_v',
      time: '14 min via Shared Auto',
      fare: '₹20',
      modes: ['Shared Auto', 'Bus'],
      highlight: false
    }
  ];

  return (
    <div className="space-y-6 pb-12">
      
      {/* Top Welcome Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-[#16B8A6] text-xs font-bold border border-teal-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>KOLKATA ONE MOBILITY ENGINE</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102A43]">
            Welcome to Kolkata Urban Transit Intelligence
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xl leading-relaxed">
            Plan seamless multimodal trips across riverways, underground rapid rail, suburban trains and surface feeders. 
            All powered by transparent Journey Intelligence Scoring (JIS).
          </p>
        </div>

        <button
          onClick={onOpenPlanner}
          className="self-start md:self-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#16B8A6] to-[#0D9488] text-white font-bold text-sm shadow-md shadow-[#16B8A6]/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 shrink-0"
        >
          <Navigation className="w-4 h-4" />
          <span>Start Journey Planner</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Transit Live Bulletin */}
      <StatusBulletin />

      {/* Quick Launch Commute Corridors */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#102A43]">Popular Commute Corridors</h3>
            <p className="text-xs text-slate-500">One-click instant multi-modal calculation</p>
          </div>
          <button
            onClick={onOpenPlanner}
            className="text-xs font-semibold text-[#16B8A6] hover:text-[#0D9488]"
          >
            Custom Origin & Destination →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickCorridors.map((c, i) => (
            <div
              key={i}
              onClick={() => onQuickRoute(c.origId, c.destId)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer group relative ${
                c.highlight
                  ? 'bg-gradient-to-br from-white to-teal-50/40 border-teal-300 shadow-sm hover:shadow-md ring-1 ring-teal-400/20'
                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs hover:shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 uppercase tracking-wider">
                  {c.tag}
                </span>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  {c.fare}
                </span>
              </div>

              <h4 className="text-sm sm:text-base font-bold text-[#102A43] group-hover:text-[#16B8A6] transition-colors">
                {c.title}
              </h4>

              <div className="flex items-center gap-3 mt-3 text-xs text-slate-600">
                <span className="flex items-center gap-1 font-semibold text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {c.time}
                </span>
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-1.5">
                  {c.modes.map((m, midx) => (
                    <span key={midx} className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {m}
                    </span>
                  ))}
                </div>
                <span className="text-xs font-bold text-[#16B8A6] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Plan This <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Network Infrastructure Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Active Supported Nodes
          </div>
          <div className="text-2xl font-black text-[#102A43]">
            {allLocations.length || 18} Locations
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Covering Howrah, Central Hubs, Salt Lake IT Corridor, and Riverfront.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Multimodal Coverage
          </div>
          <div className="text-2xl font-black text-[#16B8A6]">
            6 Operating Modes
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Metro, Ferry, Suburban Rail, Public Buses, Trams, and Feeder Autos.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Intelligence Engine
          </div>
          <div className="text-2xl font-black text-amber-500">
            JIS Multi-Criteria
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Normalized weighting across Time, Fare, Walking distance, and Transfers.
          </p>
        </div>
      </div>

    </div>
  );
};
