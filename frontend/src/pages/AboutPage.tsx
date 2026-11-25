import React from 'react';
import { Users, Sparkles, CheckCircle2 } from 'lucide-react';

export const AboutPage: React.FC = () => {
  const teamMembers = [
    {
      role: 'Frontend & Experience Design',
      name: 'Team AKYA Frontend Lead',
      focus: 'Midnight design tokens, Leaflet mapping, Floating Navigation HUD, and responsive ergonomics.',
    },
    {
      role: 'Backend, Fares & Feasibility Engine',
      name: 'Team AKYA Backend Lead',
      focus: 'FastAPI, Dijkstra transit solver, official Kolkata Metro slabs, and "Can’t go" mode feasibility.',
    },
    {
      role: 'Intelligence & Mobility Analytics',
      name: 'Team AKYA AI / Data Lead',
      focus: 'Journey Intelligence Score (JIS) multi-criteria engine, explainability, and bottleneck diagnostics.',
    },
  ];

  return (
    <div className="space-y-8 pb-16 k1-animate-page">
      <div className="bg-[#0D1627] text-[#F1F5F9] rounded-3xl p-8 sm:p-12 shadow-xl border border-slate-800 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#06D6C8]/15 text-[#06D6C8] text-xs font-bold border border-[#06D6C8]/30">
          <Sparkles className="w-4 h-4" />
          <span>TEAM AKYA • KOLKATA ONE</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-white">
          ONE CITY. CONNECTED MOVEMENT.
        </h1>

        <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
          KOLKATA ONE is an urban mobility intelligence platform engineered exclusively for Kolkata & Howrah — unifying Metro, Hooghly ferries, suburban rail, trams, buses, autos, and metered taxis with transparent fares and honest route feasibility checks.
        </p>
      </div>

      {/* JIS Matrix */}
      <div className="bg-[#0D1627] rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-4">
        <div>
          <div className="text-xs font-bold text-[#06D6C8] uppercase tracking-wider">
            Mathematical Foundation
          </div>
          <h3 className="text-lg font-bold text-[#F1F5F9] mt-1">
            Journey Intelligence Score (JIS) Weighting
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[#64748B] uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">Preference</th>
                <th className="py-2.5 px-3">Time</th>
                <th className="py-2.5 px-3">Cost</th>
                <th className="py-2.5 px-3">Walking</th>
                <th className="py-2.5 px-3">Transfers</th>
                <th className="py-2.5 px-3">Goal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-medium text-[#94A3B8]">
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#F1F5F9]">Fastest</td>
                <td className="py-2.5 px-3 text-[#06D6C8] font-bold">50%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3">Minimize commute latency</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#F1F5F9]">Cheapest</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3 text-[#F59E0B] font-bold">50%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3">Minimize transit fares</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#F1F5F9]">Least Walking</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3 text-violet-300 font-bold">50%</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3">Maximum pedestrian comfort</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#F1F5F9]">Fewest Transfers</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3 text-[#E14D43] font-bold">50%</td>
                <td className="py-2.5 px-3">Direct single-vehicle travel</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#F1F5F9]">Best Overall</td>
                <td className="py-2.5 px-3 font-bold text-white">30%</td>
                <td className="py-2.5 px-3 font-bold text-white">25%</td>
                <td className="py-2.5 px-3 font-bold text-white">20%</td>
                <td className="py-2.5 px-3 font-bold text-white">25%</td>
                <td className="py-2.5 px-3">Balanced multi-objective mix</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Policy */}
      <div className="bg-[#0D1627] rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-4">
        <h3 className="text-lg font-bold text-[#F1F5F9] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
          <span>Fare & Route Honesty Policy</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs">
            <span className="font-bold text-emerald-300 uppercase block mb-1">OFFICIAL TARIFFS</span>
            <p className="text-[#94A3B8] leading-relaxed">
              Kolkata Metro distance slabs (₹5–₹30), WBTIDC Hooghly Ferry (₹6), Suburban EMU, and CTC Tram tariffs.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/25 text-xs">
            <span className="font-bold text-[#F59E0B] uppercase block mb-1">ESTIMATED FARES</span>
            <p className="text-[#94A3B8] leading-relaxed">
              WBTC stage bus ranges, shared auto corridors, and metered taxi ranges calculated from OSRM road distance.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#E14D43]/10 border border-[#E14D43]/25 text-xs">
            <span className="font-bold text-rose-300 uppercase block mb-1">UNAVAILABLE / CAN’T GO</span>
            <p className="text-[#94A3B8] leading-relaxed">
              Infeasible modes and unconnected live municipal GPS/cab surge feeds are explicitly marked unavailable.
            </p>
          </div>
        </div>
      </div>

      {/* Team */}
      <div className="bg-[#0D1627] rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-[#06D6C8]" />
          <h3 className="text-lg font-bold text-[#F1F5F9]">Developed by TEAM AKYA</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {teamMembers.map((m, i) => (
            <div key={i} className="p-4 rounded-2xl bg-[#131F35] border border-slate-800 space-y-2">
              <div className="text-[10px] font-bold text-[#06D6C8] uppercase tracking-wider">
                {m.role}
              </div>
              <h4 className="text-sm font-bold text-[#F1F5F9]">{m.name}</h4>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{m.focus}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
