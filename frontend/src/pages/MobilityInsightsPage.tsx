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
import { useKolkataTheme } from '../context/themeCore';

export const MobilityInsightsPage: React.FC = () => {
  const { simpleMode } = useKolkataTheme();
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
        <span
          className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
          style={{
            backgroundColor: 'var(--k1-primary-soft)',
            borderColor: 'var(--k1-border-strong)',
            color: 'var(--k1-primary)',
          }}
        >
          Chokepoint ({score}/100)
        </span>
      );
    if (score >= 45)
      return (
        <span
          className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
          style={{
            backgroundColor: 'var(--k1-amber-soft)',
            borderColor: 'var(--k1-amber)',
            color: 'var(--k1-amber)',
          }}
        >
          Moderate ({score}/100)
        </span>
      );
    return (
      <span
        className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
        style={{
          backgroundColor: 'var(--k1-emerald-soft)',
          borderColor: 'var(--k1-emerald)',
          color: 'var(--k1-emerald)',
        }}
      >
        Fluid ({score}/100)
      </span>
    );
  };

  const tooltipStyle = {
    backgroundColor: 'var(--k1-bg-overlay)',
    color: 'var(--k1-text-primary)',
    borderRadius: '12px',
    border: '1px solid var(--k1-border-strong)',
    fontSize: '12px',
  };

  return (
    <div className="space-y-8 pb-16 k1-animate-page">
      <div
        className="rounded-3xl p-6 sm:p-10 border space-y-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border"
          style={{
            backgroundColor: 'var(--k1-primary-soft)',
            borderColor: 'var(--k1-border-strong)',
            color: 'var(--k1-primary)',
          }}
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BarChart3 className="w-4 h-4" />}
          <span>CITY-LEVEL TRANSIT INTELLIGENCE</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
          {simpleMode ? 'Travel Information' : 'Kolkata Multimodal Mobility Gap Analytics'}
        </h1>

        <p className="text-xs sm:text-sm max-w-3xl leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
          {insights.summary}
        </p>

        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t text-xs"
          style={{ borderColor: 'var(--k1-border)' }}
        >
          <div>
            <div style={{ color: 'var(--k1-text-muted)' }}>Peak Transit Hours</div>
            <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--k1-primary)' }}>
              {insights.busiest_peak_hours}
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--k1-text-muted)' }}>Monitored Corridors</div>
            <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--k1-text-primary)' }}>
              {insights.total_monitored_corridors} Major Lines
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--k1-text-muted)' }}>Fastest Arterial Line</div>
            <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--k1-emerald)' }}>
              Green Line Metro (27m)
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--k1-text-muted)' }}>Critical Last-Mile Gap</div>
            <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--k1-amber)' }}>
              Sector V Inner Loop
            </div>
          </div>
        </div>
      </div>

      {/* Hourly Demand */}
      <div
        className="rounded-3xl p-6 border space-y-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold" style={{ color: 'var(--k1-text-primary)' }}>
              Hourly Commuter Demand vs. Street Traffic Congestion
            </h3>
            <p className="text-xs" style={{ color: 'var(--k1-text-secondary)' }}>
              Simulated 24-hour demand curve across the Howrah ↔ Salt Lake corridor.
            </p>
          </div>
          <span
            className="text-[10px] font-bold px-2.5 py-1 rounded-md border"
            style={{
              backgroundColor: 'var(--k1-bg-elevated)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            24-Hour Cycle
          </span>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={insights.hourly_demand_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.22)" />
              <XAxis dataKey="hour" stroke="#64748B" fontSize={11} />
              <YAxis stroke="#64748B" fontSize={11} domain={[0, 100]} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line
                type="monotone"
                dataKey="ridership_index"
                name="Passenger Demand Index"
                stroke="#2B5C8F"
                strokeWidth={3}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="congestion_pct"
                name="Surface Road Congestion (%)"
                stroke="#C97608"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
              <Line
                type="monotone"
                dataKey="active_fleet_pct"
                name="Transit Fleet In-Service (%)"
                stroke="#C8232C"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Modal Split & Friction */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div
          className="rounded-3xl p-6 border space-y-4"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            boxShadow: 'var(--k1-shadow-card)',
          }}
        >
          <div>
            <h3 className="text-base font-bold" style={{ color: 'var(--k1-text-primary)' }}>
              Kolkata Modal Split Distribution
            </h3>
            <p className="text-xs" style={{ color: 'var(--k1-text-secondary)' }}>
              Share of passenger journeys by transit mode.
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
                    <Cell key={`cell-${index}`} fill={entry.fill || '#2B5C8F'} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: unknown) => [`${val}% of city transit`, 'Share']}
                  contentStyle={tooltipStyle}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {insights.modal_share.map((m, i) => (
              <div
                key={i}
                className="p-2 rounded-xl border flex items-center gap-2"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                }}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: m.fill }} />
                <div className="truncate">
                  <div className="font-bold text-[11px] truncate" style={{ color: 'var(--k1-text-primary)' }}>
                    {m.mode}
                  </div>
                  <div className="text-[10px]" style={{ color: 'var(--k1-text-secondary)' }}>
                    {m.share_pct}% ({m.growth_yoy})
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="rounded-3xl p-6 border space-y-4"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            boxShadow: 'var(--k1-shadow-card)',
          }}
        >
          <div>
            <h3 className="text-base font-bold" style={{ color: 'var(--k1-text-primary)' }}>
              Intermodal Transfer Friction
            </h3>
            <p className="text-xs" style={{ color: 'var(--k1-text-secondary)' }}>
              Latency &amp; passenger friction across connections.
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.transfer_friction_data}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.22)" />
                <XAxis dataKey="corridor" stroke="#64748B" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="friction_score" name="Friction Score" fill="#2B5C8F" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avg_wait_min" name="Avg Wait (min)" fill="#C97608" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Corridor Table */}
      <div
        className="rounded-3xl p-6 border space-y-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <h3 className="text-base font-bold" style={{ color: 'var(--k1-text-primary)' }}>
          Key Transit Corridor Performance Matrix
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr
                className="border-b uppercase text-[10px] tracking-wider"
                style={{ borderColor: 'var(--k1-border)', color: 'var(--k1-text-muted)' }}
              >
                <th className="py-3 px-3">Corridor</th>
                <th className="py-3 px-3">Est. Daily Riders</th>
                <th className="py-3 px-3">Avg Time</th>
                <th className="py-3 px-3">Transfers</th>
                <th className="py-3 px-3">Bottleneck</th>
                <th className="py-3 px-3">Intervention</th>
              </tr>
            </thead>
            <tbody className="divide-y font-medium" style={{ borderColor: 'var(--k1-border)' }}>
              {insights.corridor_metrics.map((c, idx) => (
                <tr key={idx}>
                  <td className="py-3.5 px-3">
                    <div className="font-bold" style={{ color: 'var(--k1-text-primary)' }}>
                      {c.corridor_name}
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--k1-text-muted)' }}>
                      {c.origin_zone} ↔ {c.destination_zone}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-semibold" style={{ color: 'var(--k1-amber)' }}>
                    {c.daily_commuters_est.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-3" style={{ color: 'var(--k1-text-primary)' }}>
                    {c.avg_travel_time_min} mins
                  </td>
                  <td className="py-3.5 px-3" style={{ color: 'var(--k1-text-secondary)' }}>
                    {c.avg_transfers}
                  </td>
                  <td className="py-3.5 px-3">{getBottleneckBadge(c.bottleneck_score)}</td>
                  <td className="py-3.5 px-3 max-w-xs text-[11px] leading-tight" style={{ color: 'var(--k1-text-secondary)' }}>
                    {c.recommended_intervention}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disclaimer */}
      <div
        className="p-4 rounded-2xl border text-xs flex items-start gap-3"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          color: 'var(--k1-text-secondary)',
        }}
      >
        <Info className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--k1-primary)' }} />
        <div className="leading-relaxed">
          <span className="font-bold" style={{ color: 'var(--k1-text-primary)' }}>
            Data Notice:{' '}
          </span>
          {insights.disclaimer}
        </div>
      </div>
    </div>
  );
};
