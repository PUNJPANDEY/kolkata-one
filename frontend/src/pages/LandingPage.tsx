import React from 'react';
import { 
  Train, 
  Bus, 
  Ship, 
  Zap, 
  Footprints, 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  CheckCircle2, 
  MapPin, 
  Layers, 
  BarChart3,
  Compass
} from 'lucide-react';

interface LandingPageProps {
  onPlanJourney: () => void;
  onExploreMobility: () => void;
  onExploreLocations: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onPlanJourney,
  onExploreMobility,
  onExploreLocations
}) => {
  const modes = [
    { name: 'Underwater Metro', icon: Train, color: '#16B8A6', desc: 'India’s first underwater river tunnel traversing the Hooghly in 45 seconds.' },
    { name: 'Public City Buses', icon: Bus, color: '#FFAA45', desc: 'Dense CSTC & WBTC road network connecting far-flung suburban corridors.' },
    { name: 'Suburban Rail', icon: Train, color: '#102A43', desc: 'Massive Eastern Railway EMU suburban trunks feeding Sealdah and Howrah.' },
    { name: 'Hooghly Ferries', icon: Ship, color: '#0284C7', desc: 'Scenic cross-river waterway ghats avoiding surface bridge chokepoints.' },
    { name: 'Heritage Trams', icon: Zap, color: '#9333EA', desc: 'Historic zero-emission electric tram corridors through intellectual Kolkata.' },
    { name: 'Feeder Autos & Walk', icon: Footprints, color: '#16A36A', desc: 'Synchronized shared autos & pedestrian paths solving the last-mile mile.' },
  ];

  const steps = [
    { num: '01', title: 'Choose Any Origin & Destination', desc: 'Select from our rich database of Kolkata stations, IT parks, river ghats, and transit hubs.' },
    { num: '02', title: 'Pick Your Commute Preference', desc: 'Optimize for Fastest, Cheapest, Least Walking, Fewest Transfers, or AI Best Overall.' },
    { num: '03', title: 'Discover Connected Multi-Modes', desc: 'Our multimodal graph engine discovers direct underwater metro, river ferries, local trains, and feeder autos.' },
    { num: '04', title: 'Travel with Explainable Intelligence', desc: 'Evaluate JIS scores out of 100 with transparent explanations of trade-offs and sacrifices.' },
  ];

  return (
    <div className="space-y-16 pb-12">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#102A43] via-[#173B57] to-[#0A1929] text-white p-8 sm:p-12 lg:p-16 shadow-xl border border-slate-700/60">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-[#16B8A6]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-24 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-teal-300 text-xs font-semibold backdrop-blur-md border border-white/10 mb-6">
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
            <span>KOLKATA ONE • TEAM AKYA • IDEATHON MVP</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.1] mb-6">
            THE CITY IS CONNECTED. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-teal-200 to-emerald-300">
              NOW YOUR JOURNEY CAN BE TOO.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 font-normal leading-relaxed mb-8 max-w-2xl">
            Discover smarter ways to move through Kolkata. Explore transport connections, 
            compare journeys and travel with confidence across underwater metro, historic river ferries, suburban rail, and last-mile feeder networks.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={onPlanJourney}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#16B8A6] to-[#0D9488] text-white font-bold text-sm shadow-lg shadow-[#16B8A6]/25 hover:shadow-[#16B8A6]/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2"
            >
              <Compass className="w-4 h-4" />
              <span>Plan My Journey</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onExploreMobility}
              className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-sm backdrop-blur-md border border-white/15 transition-all flex items-center gap-2"
            >
              <BarChart3 className="w-4 h-4 text-teal-300" />
              <span>Explore Mobility Insights</span>
            </button>
          </div>

          {/* Quick stats ribbon */}
          <div className="mt-12 pt-8 border-t border-slate-700/60 grid grid-cols-2 sm:grid-cols-4 gap-4 text-left">
            <div>
              <div className="text-2xl font-black text-white">6+</div>
              <div className="text-xs text-slate-400 font-medium">Multimodal Modes</div>
            </div>
            <div>
              <div className="text-2xl font-black text-teal-300">27m</div>
              <div className="text-xs text-slate-400 font-medium">Howrah ↔ Sector V Metro</div>
            </div>
            <div>
              <div className="text-2xl font-black text-emerald-400">100%</div>
              <div className="text-xs text-slate-400 font-medium">Explainable JIS Scoring</div>
            </div>
            <div>
              <div className="text-2xl font-black text-amber-300">Expandable</div>
              <div className="text-xs text-slate-400 font-medium">Network Architecture</div>
            </div>
          </div>
        </div>
      </section>

      {/* Kolkata Transit Modes Visual Grid */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold tracking-wider uppercase text-[#16B8A6]">
            Integrated Transportation Ecosystem
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102A43] mt-1">
            Bridging Heritage and Rapid Transit
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-2">
            Kolkata’s transit is unique in the subcontinent. We unify all operating modes into one coordinated digital intelligence layer.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modes.map((m, idx) => {
            const Icon = m.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md hover:border-teal-300 transition-all group"
              >
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white mb-3 shadow-xs"
                  style={{ backgroundColor: m.color }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#102A43] group-hover:text-[#16B8A6] transition-colors">
                  {m.name}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {m.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Problem vs Solution Section */}
      <section className="rounded-3xl bg-white border border-slate-200 p-8 sm:p-12 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* The Problem */}
        <div className="space-y-4 pr-0 lg:pr-6 border-b lg:border-b-0 lg:border-r border-slate-200 pb-8 lg:pb-0">
          <div className="inline-block px-3 py-1 rounded-full bg-rose-50 text-rose-600 font-bold text-xs">
            THE COMMUTER CHALLENGE
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-[#102A43]">
            Fragmented Information Across Multiple Transit Silos
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Non-locals, daily office workers heading to Salt Lake Sector V, and students frequently face confusing transfers, 
            unexpected last-mile auto negotiations, and lack of clarity on whether a river ferry, suburban train, or metro is best for their individual budget or schedule.
          </p>
          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <span className="text-rose-500 font-bold">✕</span>
              <span>Single-mode apps ignore crucial river ferries and feeder totos.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-rose-500 font-bold">✕</span>
              <span>Generic maps suggest expensive taxis when rapid metro exists.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-rose-500 font-bold">✕</span>
              <span>No transparency on why a route was recommended.</span>
            </li>
          </ul>
        </div>

        {/* Our Solution */}
        <div className="space-y-4 pl-0 lg:pl-6">
          <div className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-600 font-bold text-xs">
            OUR MULTIMODAL SOLUTION
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-[#102A43]">
            KOLKATA ONE Multimodal Mobility Intelligence
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            We don’t merely calculate distances. We connect surrounding transit nodes, evaluate Journey Intelligence Scores (JIS), 
            and explain recommendations transparently according to your priorities.
          </p>
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Full corridor connectivity from Howrah to Sector V and beyond.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Multi-criteria scoring: Fastest, Cheapest, Fewest Transfers, Least Walk.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Surrounding-area discovery for last-mile feeder totos and stops.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* How it Works 4-Step Flow */}
      <section className="space-y-8">
        <div className="text-center max-w-xl mx-auto">
          <span className="text-xs font-bold tracking-wider uppercase text-[#16B8A6]">
            Simplified Flow
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102A43] mt-1">
            How KOLKATA ONE Works
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((st, i) => (
            <div key={i} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs relative">
              <span className="text-3xl font-black text-slate-200 block mb-2">{st.num}</span>
              <h4 className="text-sm font-bold text-[#102A43] mb-1.5">{st.title}</h4>
              <p className="text-xs text-slate-500 leading-relaxed">{st.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="rounded-3xl bg-[#102A43] text-white p-8 sm:p-10 text-center relative overflow-hidden border border-slate-700">
        <div className="max-w-xl mx-auto space-y-4 relative z-10">
          <h3 className="text-2xl sm:text-3xl font-bold">Ready to Experience Kolkata Movement?</h3>
          <p className="text-xs sm:text-sm text-slate-300">
            Test our initial demonstration corridor: Howrah Railway Station to Salt Lake Sector V, or explore surrounding intermediate connections.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={onPlanJourney}
              className="px-6 py-3 rounded-xl bg-[#16B8A6] hover:bg-[#0D9488] font-bold text-sm text-white shadow-md transition-all flex items-center gap-2"
            >
              <span>Launch Smart Journey Planner</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onExploreLocations}
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-sm text-white transition-all"
            >
              View Transit Map
            </button>
          </div>
        </div>
      </section>

    </div>
  );
};
