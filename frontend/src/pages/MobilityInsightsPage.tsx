import React, { useState, useEffect } from 'react';
import { BarChart3, Info, Loader2 } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { MobilityInsightsResponse } from '../types';
import { fetchMobilityInsights, FALLBACK_INSIGHTS } from '../services/api';

export const MobilityInsightsPage: React.FC = () => {
  const [insights, setInsights] = useState<MobilityInsightsResponse>(FALLBACK_INSIGHTS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetchMobilityInsights();
        setInsights(res);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const getBottleneckBadge = (score: number) => {
    if (score >= 70)
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E14D43]/20 text-rose-300 border border-[#E14D43]/30">
          Chokepoint ({score}/100)
        </span>
      );
    if (score >= 45)
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/30">
          Moderate ({score}/100)
        </span>
      );
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
        Fluid ({score}/100)
      </span>
    );
  };

  return (
    <div className="space-y-8 pb-16 k1-animate-page">
      <div className="bg-[#0D1627] text-[#F1F5F9] rounded-3xl p-6 sm:p-10 shadow-xl border border-slate-800 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#06D6C8]/15 text-[#06D6C8] text-xs font-bold border border-[#06D6C8]/30">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <BarChart3 className="w-4 h-4" />
          )}
          <span>CITY-LEVEL TRANSIT INTELLIGENCE</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Kolkata Multimodal Mobility Gap Analytics
        </h1>

        <p className="text-xs sm:text-sm text-[#94A3B8] max-w-3xl leading-relaxed">
          {insights.summary}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800 text-xs">
          <div>
            <div className="text-[#64748B]">Peak Transit Hours</div>
            <div className="text-sm font-bold text-[#06D6C8] mt-0.5">{insights.busiest_peak_hours}</div>
          </div>
          <div>
            <div className="text-[#64748B]">Monitored Corridors</div>
            <div className="text-sm font-bold text-white mt-0.5">{insights.total_monitored_corridors} Major Lines</div>
          </div>
          <div>
            <div className="text-[#64748B]">Fastest Arterial Line</div>
            <div className="text-sm font-bold text-emerald-300 mt-0.5">Green Line Metro (27m)</div>
          </div>
          <div>
            <div className="text-[#64748B]">Critical Last-Mile Gap</div>
            <div className="text-sm font-bold text-[#F59E0B] mt-0.5">Sector V Inner Loop</div>
          </div>
        </div>
      </div>

      {/* Hourly Demand */}
      <div className="bg-[#0D1627] rounded-3xl p-6 border border-slate-800 shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#F1F5F9]">
              Hourly Commuter Demand vs. Street Traffic Congestion
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Simulated 24-hour demand curve across the Howrah ↔ Salt Lake corridor.
            </p>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-[#131F35] text-[#94A3B8] border border-slate-700">
            24-Hour Cycle
          </span>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={insights.hourly_demand_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
              <XAxis dataKey="hour" stroke="#64748B" fontSize={11} />
              <YAxis stroke="#64748B" fontSize={11} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#070D19',
                  color: '#F1F5F9',
                  borderRadius: '12px',
                  border: '1px solid #334155',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line
                type="monotone"
                dataKey="ridership_index"
                name="Passenger Demand Index"
                stroke="#06D6C8"
                strokeWidth={3}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="congestion_pct"
                name="Surface Road Congestion (%)"
                stroke="#F59E0B"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
              <Line
                type="monotone"
                dataKey="active_fleet_pct"
                name="Transit Fleet In-Service (%)"
                stroke="#E14D43"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Modal Split & Friction */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0D1627] rounded-3xl p-6 border border-slate-800 space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#F1F5F9]">Kolkata Modal Split Distribution</h3>
            <p className="text-xs text-[#94A3B8]">Share of passenger journeys by transit mode.</p>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={insights.modal_share}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="share_pct"
                  nameKey="mode"
                >
                  {insights.modal_share.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill || '#06D6C8'} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [`${val}% of city transit`, 'Share']}
                  contentStyle={{
                    backgroundColor: '#070D19',
                    color: '#F1F5F9',
                    borderRadius: '12px',
                    border: '1px solid #334155',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {insights.modal_share.map((m, i) => (
              <div
                key={i}
                className="p-2 rounded-xl bg-[#070D19] border border-slate-800 flex items-center gap-2"
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: m.fill }} />
                <div className="truncate">
                  <div className="font-bold text-[#F1F5F9] text-[11px] truncate">{m.mode}</div>
                  <div className="text-[10px] text-[#94A3B8]">
                    {m.share_pct}% ({m.growth_yoy})
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#0D1627] rounded-3xl p-6 border border-slate-800 space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#F1F5F9]">Intermodal Transfer Friction</h3>
            <p className="text-xs text-[#94A3B8]">Latency & passenger friction across connections.</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.transfer_friction_data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="corridor" stroke="#64748B" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#070D19',
                    color: '#F1F5F9',
                    borderRadius: '12px',
                    border: '1px solid #334155',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="friction_score" name="Friction Score" fill="#06D6C8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avg_wait_min" name="Avg Wait (min)" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Corridor Table */}
      <div className="bg-[#0D1627] rounded-3xl p-6 border border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-[#F1F5F9]">Key Transit Corridor Performance Matrix</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[#64748B] uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3">Corridor</th>
                <th className="py-3 px-3">Est. Daily Riders</th>
                <th className="py-3 px-3">Avg Time</th>
                <th className="py-3 px-3">Transfers</th>
                <th className="py-3 px-3">Bottleneck</th>
                <th className="py-3 px-3">Intervention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-medium">
              {insights.corridor_metrics.map((c, idx) => (
                <tr key={idx} className="hover:bg-[#131F35] transition-colors">
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-[#F1F5F9]">{c.corridor_name}</div>
                    <div className="text-[10px] text-[#64748B]">
                      {c.origin_zone} ↔ {c.destination_zone}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-semibold text-[#F59E0B]">
                    {c.daily_commuters_est.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-3 text-[#F1F5F9]">{c.avg_travel_time_min} mins</td>
                  <td className="py-3.5 px-3 text-[#94A3B8]">{c.avg_transfers}</td>
                  <td className="py-3.5 px-3">{getBottleneckBadge(c.bottleneck_score)}</td>
                  <td className="py-3.5 px-3 text-[#94A3B8] max-w-xs text-[11px] leading-tight">
                    {c.recommended_intervention}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="p-4 rounded-2xl bg-[#0D1627] border border-slate-800 text-xs text-[#94A3B8] flex items-start gap-3">
        <Info className="w-5 h-5 text-[#06D6C8] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-bold text-[#F1F5F9]">Data Notice: </span>
          {insights.disclaimer}
        </div>
      </div>
    </div>
  );
};
