import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  ShieldCheck, 
  Layers, 
  Activity, 
  Shuffle, 
  Clock, 
  Users,
  Compass,
  ArrowRight,
  Info
} from 'lucide-react';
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
  Legend 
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
      } catch (err) {
        console.error('Insights fetch failed:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const getBottleneckBadge = (score: number) => {
    if (score >= 70) return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">Chokepoint ({score}/100)</span>;
    if (score >= 45) return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">Moderate ({score}/100)</span>;
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">Fluid ({score}/100)</span>;
  };

  return (
    <div className="space-y-8 pb-16">
      
      {/* Executive Header Banner */}
      <div className="bg-gradient-to-br from-[#102A43] via-[#173B57] to-[#0A1929] text-white rounded-3xl p-6 sm:p-10 shadow-lg border border-slate-700 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-teal-300 text-xs font-bold backdrop-blur-md border border-white/10">
          <BarChart3 className="w-4 h-4 text-teal-400" />
          <span>CITY-LEVEL TRANSIT INTELLIGENCE</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Kolkata Multimodal Mobility Gap Analytics
        </h1>

        <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
          {insights.summary}
        </p>

        {/* Quick Highlights Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-700/60 text-xs">
          <div>
            <div className="text-slate-400">Peak Transit Hours</div>
            <div className="text-sm font-bold text-teal-300 mt-0.5">{insights.busiest_peak_hours}</div>
          </div>
          <div>
            <div className="text-slate-400">Monitored Corridors</div>
            <div className="text-sm font-bold text-white mt-0.5">{insights.total_monitored_corridors} Major Lines</div>
          </div>
          <div>
            <div className="text-slate-400">Fastest Arterial Line</div>
            <div className="text-sm font-bold text-emerald-300 mt-0.5">Green Line Metro (27m)</div>
          </div>
          <div>
            <div className="text-slate-400">Critical Last-Mile Gap</div>
            <div className="text-sm font-bold text-amber-300 mt-0.5">Sector V Inner Loop</div>
          </div>
        </div>
      </div>

      {/* Hourly Demand vs Congestion Chart */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#102A43]">
              Hourly Commuter Demand Curve vs. Street Traffic Congestion
            </h3>
            <p className="text-xs text-slate-500">
              Correlating passenger ridership intensity with surface congestion indices across the Howrah ↔ Salt Lake corridor.
            </p>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600">
            24-Hour Cycle
          </span>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={insights.hourly_demand_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="hour" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#102A43', color: '#fff', borderRadius: '12px', border: 'none', fontSize: '12px' }}
                itemStyle={{ color: '#fff' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line 
                type="monotone" 
                dataKey="ridership_index" 
                name="Passenger Demand Index" 
                stroke="#16B8A6" 
                strokeWidth={3} 
                dot={{ r: 4 }} 
                activeDot={{ r: 6 }} 
              />
              <Line 
                type="monotone" 
                dataKey="congestion_pct" 
                name="Surface Road Congestion (%)" 
                stroke="#FFAA45" 
                strokeWidth={2} 
                strokeDasharray="4 4" 
              />
              <Line 
                type="monotone" 
                dataKey="active_fleet_pct" 
                name="Transit Fleet In-Service (%)" 
                stroke="#102A43" 
                strokeWidth={2} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Modal Split and Transfer Friction Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Modal Share Breakdown */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#102A43]">
              Kolkata Modal Split Distribution
            </h3>
            <p className="text-xs text-slate-500">
              Share of passenger journeys carried by each transit mode in monitored corridors.
            </p>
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
                    <Cell key={`cell-${index}`} fill={entry.fill || '#16B8A6'} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(val: any) => [`${val}% of city transit`, 'Share']}
                  contentStyle={{ backgroundColor: '#102A43', color: '#fff', borderRadius: '12px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {insights.modal_share.map((m, i) => (
              <div key={i} className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: m.fill }}></span>
                <div className="truncate">
                  <div className="font-bold text-slate-800 text-[11px] truncate">{m.mode}</div>
                  <div className="text-[10px] text-slate-500">{m.share_pct}% ({m.growth_yoy})</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Transfer Friction Comparison */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#102A43]">
              Intermodal Transfer Friction Index
            </h3>
            <p className="text-xs text-slate-500">
              Evaluation of transfer latency and passenger friction across multimodal connections.
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.transfer_friction_data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="corridor" stroke="#94a3b8" fontSize={10} tick={{ width: 80 }} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#102A43', color: '#fff', borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="friction_score" name="Friction Score (lower is smoother)" fill="#16B8A6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avg_wait_min" name="Avg Wait Time (min)" fill="#FFAA45" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="text-[11px] text-slate-500 italic text-center">
            * Direct Green Line Metro exhibits the lowest friction (12 pts), while multi-leg tram and surface connections show higher latency.
          </div>
        </div>

      </div>

      {/* Corridor Breakdown Table */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#102A43]">
            Key Transit Corridor Performance Matrix
          </h3>
          <p className="text-xs text-slate-500">
            Systemic performance metrics, daily ridership estimates and recommended urban interventions.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3">Corridor</th>
                <th className="py-3 px-3">Est. Daily Riders</th>
                <th className="py-3 px-3">Avg Travel Time</th>
                <th className="py-3 px-3">Transfers</th>
                <th className="py-3 px-3">Bottleneck</th>
                <th className="py-3 px-3">Recommended Intervention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {insights.corridor_metrics.map((c, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-slate-900">{c.corridor_name}</div>
                    <div className="text-[10px] text-slate-400">{c.origin_zone} ↔ {c.destination_zone}</div>
                  </td>
                  <td className="py-3.5 px-3 font-semibold text-slate-700">
                    {c.daily_commuters_est.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-3 text-slate-700">
                    {c.avg_travel_time_min} mins
                  </td>
                  <td className="py-3.5 px-3 text-slate-700">
                    {c.avg_transfers}
                  </td>
                  <td className="py-3.5 px-3">
                    {getBottleneckBadge(c.bottleneck_score)}
                  </td>
                  <td className="py-3.5 px-3 text-slate-600 max-w-xs text-[11px] leading-tight">
                    {c.recommended_intervention}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Identified Transit Gaps Cards */}
      <div className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#102A43]">
            Identified Structural Transit Gaps
          </h3>
          <p className="text-xs text-slate-500">
            Actionable problem statements flagged for transport planners and authorities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {insights.identified_gaps.map((gap) => (
            <div 
              key={gap.id}
              className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    gap.severity === 'CRITICAL' ? 'bg-rose-100 text-rose-700' :
                    gap.severity === 'HIGH' ? 'bg-amber-100 text-amber-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {gap.severity} GAP
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold">{gap.zone}</span>
                </div>

                <h4 className="text-sm font-bold text-[#102A43] mb-1">
                  {gap.title}
                </h4>

                <div className="text-xs text-slate-600 font-semibold mb-2">
                  Metric: <span className="text-slate-800">{gap.metric}</span>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed mb-3">
                  {gap.impact}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-teal-50/70 border border-teal-100 text-xs text-teal-950 font-medium">
                <span className="font-bold text-teal-900 block mb-0.5">Proposed Intervention:</span>
                {gap.solution}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Official MVP Disclaimer */}
      <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-start gap-3">
        <Info className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-bold text-slate-800">Ideathon MVP Data Notice: </span>
          {insights.disclaimer}
        </div>
      </div>

    </div>
  );
};
