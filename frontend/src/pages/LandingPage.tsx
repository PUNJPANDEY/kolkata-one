import React from 'react';
import {
  Train,
  Bus,
  Ship,
  Zap,
  Footprints,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  BarChart3,
  Compass,
  CarTaxiFront,
  TramFront,
  Navigation,
} from 'lucide-react';

interface LandingPageProps {
  onPlanJourney: () => void;
  onExploreMobility: () => void;
  onExploreLocations: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onPlanJourney,
  onExploreMobility,
  onExploreLocations,
}) => {
  const modes = [
    {
      name: 'Kolkata Metro (Green & Blue)',
      icon: Train,
      color: '#06D6C8',
      badge: 'Official Tariff',
      desc: 'Calculated directly from official KMRC / Metro Railway distance slabs (₹5–₹30) across underwater & heritage corridors.',
    },
    {
      name: 'WBTC & City Buses',
      icon: Bus,
      color: '#F59E0B',
      badge: 'Stage Estimate',
      desc: 'Surface road routes with honest stage-fare estimates and clear status when bus telemetry is unavailable.',
    },
    {
      name: 'Yellow Taxi & App Cabs',
      icon: CarTaxiFront,
      color: '#FBBF24',
      badge: 'Metered Range',
      desc: 'Real OSRM street distance with WB metered taxi ranges (₹min–₹max) — never fabricating live surge.',
    },
    {
      name: 'Autorickshaw & Toto',
      icon: Zap,
      color: '#A78BFA',
      badge: 'Feeder Estimate',
      desc: 'Last-mile feeder connections within 3.5 km of transit hubs, clearly marked infeasible when outside range.',
    },
    {
      name: 'Heritage Electric Trams',
      icon: TramFront,
      color: '#E14D43',
      badge: 'Corridor Check',
      desc: 'Official ₹7 fare on Esplanade–College Street; transparently marked "Can’t go" on unsupported corridors.',
    },
    {
      name: 'Hooghly Ferries & Walk',
      icon: Ship,
      color: '#38BDF8',
      badge: 'Jetty Tariff',
      desc: 'Official WBTIDC ₹6 river crossings and pedestrian links evaluated against 8 km walking feasibility.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Search Any Kolkata Place',
      desc: 'Type any Kolkata neighbourhood, street, landmark, coordinates, use GPS, or tap directly on the map.',
    },
    {
      num: '02',
      title: 'Check Mode Feasibility',
      desc: 'See instantly which modes can complete your trip and which modes report "Can’t go using this route".',
    },
    {
      num: '03',
      title: 'Compare Honest Fares',
      desc: 'View ₹ fares labeled clearly as Official, Calculated, Estimated, or Unavailable with pricing sources.',
    },
    {
      num: '04',
      title: 'Navigate with Live HUD',
      desc: 'Launch the midnight-cyan Floating HUD with dynamic remaining distance countdown and turn guidance.',
    },
  ];

  return (
    <div className="space-y-12 pb-12 k1-animate-page">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0D1627] via-[#131F35] to-[#070D19] text-[#F1F5F9] p-6 sm:p-10 lg:p-14 shadow-2xl border border-slate-800">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#06D6C8]/10 text-[#06D6C8] text-xs font-bold border border-[#06D6C8]/25 mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>KOLKATA ONE • NEXT-GEN URBAN MOBILITY</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-[1.12] mb-5">
            ONE CITY. <br />
            <span className="text-[#06D6C8]">CONNECTED MOVEMENT.</span>
          </h1>

          <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed mb-7 max-w-2xl">
            Built exclusively for Kolkata & Howrah. Search any local destination, inspect honest official and estimated ₹ fares, verify which transport modes can actually complete your route, and follow a live Floating Navigation HUD.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlanJourney}
              className="px-6 py-3.5 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] font-extrabold text-sm shadow-lg shadow-[#06D6C8]/20 transition-all active:scale-[0.98] flex items-center gap-2 min-h-[46px]"
            >
              <Compass className="w-4 h-4" />
              <span>Plan Kolkata Journey</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onExploreMobility}
              className="px-5 py-3.5 rounded-xl bg-[#131F35] hover:bg-slate-800 text-[#F1F5F9] font-bold text-sm border border-slate-700 transition-all flex items-center gap-2 min-h-[46px]"
            >
              <BarChart3 className="w-4 h-4 text-[#F59E0B]" />
              <span>Mobility Insights</span>
            </button>
          </div>

          <div className="mt-10 pt-7 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-xl sm:text-2xl font-black text-white">8 Modes</div>
              <div className="text-xs text-[#94A3B8]">Metro to Ferries & Cabs</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#06D6C8]">Kolkata-Only</div>
              <div className="text-xs text-[#94A3B8]">Any Street or Landmark</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#F59E0B]">Honest Fares</div>
              <div className="text-xs text-[#94A3B8]">Official vs Estimated ₹</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#E14D43]">Feasibility</div>
              <div className="text-xs text-[#94A3B8]">"Can’t Go" Route Checks</div>
            </div>
          </div>
        </div>
      </section>

      {/* Modes Grid */}
      <section className="space-y-6">
        <div className="max-w-2xl">
          <span className="text-xs font-bold tracking-wider uppercase text-[#06D6C8]">
            Multimodal Architecture
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F1F5F9] mt-1">
            Transparent Fares & Mode Feasibility
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1.5">
            Every transportation mode displays its pricing source and accurately flags when a route cannot be completed.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modes.map((m, idx) => {
            const Icon = m.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-[#0D1627] border border-slate-800 hover:border-slate-700 transition-all k1-animate-card"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-[#070D19] shrink-0"
                    style={{ backgroundColor: m.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#131F35] text-[#F59E0B] border border-slate-700">
                    {m.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#F1F5F9]">{m.name}</h3>
                <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">{m.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Problem vs Solution */}
      <section className="rounded-3xl bg-[#0D1627] border border-slate-800 p-6 sm:p-10 shadow-xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="space-y-3 border-b lg:border-b-0 lg:border-r border-slate-800 pb-6 lg:pb-0 lg:pr-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#E14D43]/15 text-rose-300 border border-[#E14D43]/30 font-bold text-xs">
            THE MOBILITY GAP
          </span>
          <h3 className="text-xl font-bold text-[#F1F5F9]">
            Why Generic Apps Mislead Kolkata Commuters
          </h3>
          <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            Generic navigation ignores Hooghly river ferries, heritage tram limits, and feeder auto boundaries — or fabricates transit availability where no station exists.
          </p>
          <ul className="space-y-2 text-xs text-[#94A3B8] pt-1">
            <li className="flex items-start gap-2">
              <Footprints className="w-4 h-4 text-[#E14D43] shrink-0 mt-0.5" />
              <span>Unclear last-mile handoffs & missing station feasibility checks.</span>
            </li>
            <li className="flex items-start gap-2">
              <Navigation className="w-4 h-4 text-[#E14D43] shrink-0 mt-0.5" />
              <span>Opaque fares mixing unverified estimates with official tariffs.</span>
            </li>
          </ul>
        </div>

        <div className="space-y-3 lg:pl-2">
          <span className="inline-block px-3 py-1 rounded-full bg-[#06D6C8]/15 text-[#06D6C8] border border-[#06D6C8]/30 font-bold text-xs">
            THE KOLKATA ONE SOLUTION
          </span>
          <h3 className="text-xl font-bold text-[#F1F5F9]">
            Honest Feasibility + Official Slabs + Live HUD
          </h3>
          <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            Kolkata One evaluates all 8 modes per trip, separates official slabs from OSRM road estimates, and displays clear "Can’t go using this route" reasons when a mode is infeasible.
          </p>
          <ul className="space-y-2 text-xs text-[#F1F5F9] pt-1">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>Dynamic Kolkata search across neighbourhoods, landmarks & coordinates.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>Floating Navigation HUD with dynamic distance countdown.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* 4-Step Flow */}
      <section className="space-y-6">
        <div className="text-center max-w-xl mx-auto">
          <span className="text-xs font-bold tracking-wider uppercase text-[#06D6C8]">
            Workflow
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F1F5F9] mt-1">
            How KOLKATA ONE Works
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((st) => (
            <div key={st.num} className="p-5 rounded-2xl bg-[#0D1627] border border-slate-800">
              <span className="text-2xl font-black text-[#06D6C8]/40 block mb-2">{st.num}</span>
              <h4 className="text-sm font-bold text-[#F1F5F9] mb-1.5">{st.title}</h4>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{st.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="rounded-3xl bg-[#0D1627] text-white p-8 text-center border border-[#06D6C8]/30">
        <div className="max-w-xl mx-auto space-y-4">
          <h3 className="text-2xl font-bold">Ready to Navigate Kolkata?</h3>
          <p className="text-xs sm:text-sm text-[#94A3B8]">
            Compare Metro, Bus, Cab, Ferry, and Tram feasibility between any two Kolkata locations.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onPlanJourney}
              className="px-6 py-3 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] font-extrabold text-sm text-[#070D19] transition-all flex items-center gap-2"
            >
              <span>Launch Planner</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onExploreLocations}
              className="px-5 py-3 rounded-xl bg-[#131F35] hover:bg-slate-800 border border-slate-700 font-bold text-sm text-[#F1F5F9] transition-all"
            >
              Explore Kolkata Hubs
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
