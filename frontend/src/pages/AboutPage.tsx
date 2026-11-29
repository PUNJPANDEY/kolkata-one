import React from 'react';
import { Users, Sparkles, CheckCircle2 } from 'lucide-react';

export const AboutPage: React.FC = () => {
  const teamMembers = [
    {
      role: 'Frontend & Experience Design',
      name: 'Team AKYA Frontend Lead',
      focus: 'Cream & Midnight paper design system, living Kolkata illustrations, MapLibre vector mapping, and Floating Navigation HUD.',
    },
    {
      role: 'Backend, Fares & Feasibility Engine',
      name: 'Team AKYA Backend Lead',
      focus: 'FastAPI, Dijkstra transit solver, official Kolkata Metro slabs, and “Can’t go” mode feasibility.',
    },
    {
      role: 'Intelligence & Mobility Analytics',
      name: 'Team AKYA AI / Data Lead',
      focus: 'Journey Intelligence Score (JIS) multi-criteria engine, explainability, and bottleneck diagnostics.',
    },
  ];

  return (
    <div className="space-y-8 pb-16 k1-animate-page">
      <div
        className="rounded-3xl p-8 sm:p-12 border space-y-4"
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
          <Sparkles className="w-4 h-4" />
          <span>TEAM AKYA • KOLKATA ONE</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black" style={{ color: 'var(--k1-text-primary)' }}>
          ONE CITY. CONNECTED MOVEMENT.
        </h1>

        <p className="text-xs sm:text-sm max-w-2xl leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
          KOLKATA ONE is an urban mobility intelligence platform engineered exclusively for Kolkata &amp; Howrah — unifying Metro, Hooghly ferries, suburban rail, trams, buses, autos, and metered taxis with transparent fares and honest route feasibility checks.
        </p>
      </div>

      {/* JIS Matrix */}
      <div
        className="rounded-3xl p-6 sm:p-8 border space-y-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div>
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--k1-primary)' }}>
            Mathematical Foundation
          </div>
          <h3 className="text-lg font-bold mt-1" style={{ color: 'var(--k1-text-primary)' }}>
            Journey Intelligence Score (JIS) Weighting
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr
                className="border-b uppercase text-[10px] tracking-wider"
                style={{ borderColor: 'var(--k1-border)', color: 'var(--k1-text-muted)' }}
              >
                <th className="py-2.5 px-3">Preference</th>
                <th className="py-2.5 px-3">Time</th>
                <th className="py-2.5 px-3">Cost</th>
                <th className="py-2.5 px-3">Walking</th>
                <th className="py-2.5 px-3">Transfers</th>
                <th className="py-2.5 px-3">Goal</th>
              </tr>
            </thead>
            <tbody className="divide-y font-medium" style={{ borderColor: 'var(--k1-border)', color: 'var(--k1-text-secondary)' }}>
              <tr>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-text-primary)' }}>Fastest</td>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-blue)' }}>50%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3">Minimize commute latency</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-text-primary)' }}>Cheapest</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-amber)' }}>50%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3">Minimize transit fares</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-text-primary)' }}>Least Walking</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-emerald)' }}>50%</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3">Maximum pedestrian comfort</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-text-primary)' }}>Fewest Transfers</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-primary)' }}>50%</td>
                <td className="py-2.5 px-3">Direct single-vehicle travel</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-text-primary)' }}>Best Overall</td>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-text-primary)' }}>30%</td>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-text-primary)' }}>25%</td>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-text-primary)' }}>20%</td>
                <td className="py-2.5 px-3 font-bold" style={{ color: 'var(--k1-text-primary)' }}>25%</td>
                <td className="py-2.5 px-3">Balanced multi-objective mix</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Policy */}
      <div
        className="rounded-3xl p-6 sm:p-8 border space-y-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <h3 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--k1-text-primary)' }}>
          <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--k1-emerald)' }} />
          <span>Fare &amp; Route Honesty Policy</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div
            className="p-4 rounded-xl border text-xs"
            style={{
              backgroundColor: 'var(--k1-emerald-soft)',
              borderColor: 'var(--k1-emerald)',
            }}
          >
            <span className="font-bold uppercase block mb-1" style={{ color: 'var(--k1-emerald)' }}>
              OFFICIAL TARIFFS
            </span>
            <p className="leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
              Metro Railway Kolkata official slabs (Blue ₹5–₹25; Green/Orange/Purple/Yellow ₹5–₹30), WBTIDC Hooghly Ferry (₹6–₹10), Suburban EMU, and CTC Tram tariffs.
            </p>
          </div>
          <div
            className="p-4 rounded-xl border text-xs"
            style={{
              backgroundColor: 'var(--k1-amber-soft)',
              borderColor: 'var(--k1-amber)',
            }}
          >
            <span className="font-bold uppercase block mb-1" style={{ color: 'var(--k1-amber)' }}>
              ESTIMATED FARES
            </span>
            <p className="leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
              388 verified Kolkata/Howrah bus route directions from OpenStreetMap (WB 2018 stage &amp; WBTC AC ranges; 17 highway-gap express relations excluded), and metered yellow taxis (Notification 2529-WT: ₹30 + ₹15/km). Audited 2026-11-29.
            </p>
          </div>
          <div
            className="p-4 rounded-xl border text-xs"
            style={{
              backgroundColor: 'var(--k1-primary-soft)',
              borderColor: 'var(--k1-border-strong)',
            }}
          >
            <span className="font-bold uppercase block mb-1" style={{ color: 'var(--k1-primary)' }}>
              UNAVAILABLE / CAN’T GO
            </span>
            <p className="leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
              Infeasible modes and unconnected live municipal GPS/cab surge feeds are explicitly marked unavailable.
            </p>
          </div>
        </div>
      </div>

      {/* Team */}
      <div
        className="rounded-3xl p-6 sm:p-8 border space-y-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5" style={{ color: 'var(--k1-primary)' }} />
          <h3 className="text-lg font-bold" style={{ color: 'var(--k1-text-primary)' }}>
            Developed by TEAM AKYA
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {teamMembers.map((m, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl border space-y-2"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
              }}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--k1-primary)' }}>
                {m.role}
              </div>
              <h4 className="text-sm font-bold" style={{ color: 'var(--k1-text-primary)' }}>
                {m.name}
              </h4>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
                {m.focus}
              </p>
            </div>
          ))}
        </div>

        <p className="text-[11px] pt-2 border-t" style={{ borderColor: 'var(--k1-border)', color: 'var(--k1-text-muted)' }}>
          Map tiles &copy; OpenStreetMap contributors. Architectural landmark photography sourced from Wikimedia Commons (Victoria Memorial Hall &amp; Howrah Bridge).
        </p>
      </div>
    </div>
  );
};
