import React from 'react';
import { Navigation, Clock, ArrowRight, Sparkles } from 'lucide-react';
import { StatusBulletin } from '../components/StatusBulletin';
import { LocationItem } from '../types';
import { useKolkataTheme } from '../context/themeCore';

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
  const { simpleMode } = useKolkataTheme();
  const quickCorridors = [
    {
      title: 'Howrah Station ↔ Sector V, Salt Lake',
      tag: 'Flagship Corridor',
      origId: 'howrah_station',
      destId: 'sector_v_metro',
      time: '32 min via Underwater Green Metro',
      fare: '₹30 Official',
      modes: ['Metro', 'Walk'],
      highlight: true,
    },
    {
      title: 'Sealdah Railway Hub ↔ Sector V IT Park',
      tag: 'High Density Daily Commute',
      origId: 'sealdah_station',
      destId: 'sector_v_metro',
      time: '21 min via Green Line Metro',
      fare: '₹20 Official',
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
      <div
        className="rounded-3xl p-6 sm:p-8 border flex flex-col md:flex-row md:items-center justify-between gap-6"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div className="space-y-2">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border"
            style={{
              backgroundColor: 'var(--k1-primary-soft)',
              borderColor: 'var(--k1-border-strong)',
              color: 'var(--k1-primary)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>KOLKATA ONE MOBILITY ENGINE</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
            {simpleMode ? 'Ticket & Travel Costs' : 'Kolkata Urban Mobility Hub'}
          </h2>
          <p className="text-xs sm:text-sm max-w-xl leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
            {simpleMode
              ? 'Check common travel costs around Kolkata, or pick a popular trip below to see step-by-step directions.'
              : 'Search any Kolkata address, inspect transparent ₹ fares, or launch one of the core corridors below.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPlanner}
          className="self-start md:self-auto px-6 py-3.5 rounded-2xl text-white font-extrabold text-sm transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--k1-primary)',
            boxShadow: '0 8px 20px -6px rgba(200, 35, 44, 0.45)',
          }}
        >
          <Navigation className="w-4 h-4" />
          <span>{simpleMode ? 'Plan My Journey' : 'Search Kolkata Location'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <StatusBulletin />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold" style={{ color: 'var(--k1-text-primary)' }}>
              Featured Kolkata Corridors
            </h3>
            <p className="text-xs" style={{ color: 'var(--k1-text-secondary)' }}>
              One-click launch into the Dynamic Journey &amp; Fare Planner
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPlanner}
            className="text-xs font-bold hover:underline"
            style={{ color: 'var(--k1-primary)' }}
          >
            Enter Custom Kolkata Origin &amp; Destination →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickCorridors.map((c, i) => (
            <div
              key={i}
              onClick={() => onQuickRoute(c.origId, c.destId)}
              className="p-5 rounded-2xl border transition-all cursor-pointer group"
              style={{
                backgroundColor: 'var(--k1-bg-surface)',
                borderColor: c.highlight ? 'var(--k1-border-strong)' : 'var(--k1-border)',
                boxShadow: 'var(--k1-shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--k1-bg-elevated)',
                    borderColor: 'var(--k1-border)',
                    color: 'var(--k1-text-secondary)',
                  }}
                >
                  {c.tag}
                </span>
                <span
                  className="text-xs font-extrabold px-2 py-0.5 rounded-md border"
                  style={{
                    backgroundColor: 'var(--k1-amber-soft)',
                    borderColor: 'var(--k1-amber)',
                    color: 'var(--k1-amber)',
                  }}
                >
                  {c.fare}
                </span>
              </div>

              <h4 className="text-sm sm:text-base font-bold transition-colors" style={{ color: 'var(--k1-text-primary)' }}>
                {c.title}
              </h4>

              <div className="flex items-center gap-2 mt-3 text-xs font-semibold" style={{ color: 'var(--k1-text-secondary)' }}>
                <Clock className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
                <span>{c.time}</span>
              </div>

              <div
                className="flex items-center justify-between mt-4 pt-3 border-t text-xs"
                style={{ borderColor: 'var(--k1-border)' }}
              >
                <div className="flex items-center gap-1.5">
                  {c.modes.map((m, midx) => (
                    <span
                      key={midx}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md border"
                      style={{
                        backgroundColor: 'var(--k1-bg-elevated)',
                        borderColor: 'var(--k1-border)',
                        color: 'var(--k1-text-secondary)',
                      }}
                    >
                      {m}
                    </span>
                  ))}
                </div>
                <span
                  className="text-xs font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                  style={{ color: 'var(--k1-primary)' }}
                >
                  Plan &amp; Compare <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className="p-5 rounded-2xl border"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            boxShadow: 'var(--k1-shadow-card)',
          }}
        >
          <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--k1-text-muted)' }}>
            Kolkata Service Network
          </div>
          <div className="text-2xl font-black" style={{ color: 'var(--k1-text-primary)' }}>
            {allLocations.length || 18} Hubs + Open OSM
          </div>
          <p className="text-xs mt-1" style={{ color: 'var(--k1-text-secondary)' }}>
            Verified hubs plus bounded Kolkata OpenStreetMap address &amp; coordinate lookup.
          </p>
        </div>

        <div
          className="p-5 rounded-2xl border"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            boxShadow: 'var(--k1-shadow-card)',
          }}
        >
          <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--k1-text-muted)' }}>
            Feasibility Engine
          </div>
          <div className="text-2xl font-black" style={{ color: 'var(--k1-primary)' }}>
            8 Modes Checked
          </div>
          <p className="text-xs mt-1" style={{ color: 'var(--k1-text-secondary)' }}>
            Distinguishes Available routes from “Can’t go using this route” transparently.
          </p>
        </div>

        <div
          className="p-5 rounded-2xl border"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            boxShadow: 'var(--k1-shadow-card)',
          }}
        >
          <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--k1-text-muted)' }}>
            Fare Transparency
          </div>
          <div className="text-2xl font-black" style={{ color: 'var(--k1-amber)' }}>
            Official + Est.
          </div>
          <p className="text-xs mt-1" style={{ color: 'var(--k1-text-secondary)' }}>
            Official KMRC/WBTIDC/EMU slabs alongside honest metered taxi &amp; bus estimates.
          </p>
        </div>
      </div>
    </div>
  );
};
