import React from 'react';
import { 
  Users, 
  ShieldCheck, 
  Sparkles, 
  Layers, 
  Compass, 
  Code2, 
  Cpu, 
  Database,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  const teamMembers = [
    {
      role: 'Person 1: Frontend & UI/UX Architecture',
      name: 'Team AKYA Frontend Lead',
      focus: 'React, Tailwind CSS, Leaflet spatial mapping, responsive design system & accessibility.'
    },
    {
      role: 'Person 2: Backend & Data Integration',
      name: 'Team AKYA Backend Lead',
      focus: 'FastAPI, Pydantic schemas, multimodal graph structure, station geometry & REST API contracts.'
    },
    {
      role: 'Person 3: Intelligence & Mobility Analytics',
      name: 'Team AKYA AI / Data Lead',
      focus: 'Journey Intelligence Score (JIS) multi-criteria engine, explainability, bottleneck diagnostics.'
    }
  ];

  return (
    <div className="space-y-8 pb-16">
      
      {/* Brand Hero Card */}
      <div className="bg-gradient-to-br from-[#102A43] via-[#173B57] to-[#0A1929] text-white rounded-3xl p-8 sm:p-12 shadow-lg border border-slate-700 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-teal-300 text-xs font-bold backdrop-blur-md border border-white/10">
          <Sparkles className="w-4 h-4 text-teal-400" />
          <span>TEAM AKYA • KOLKATA ONE</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-white">
          ONE CITY. CONNECTED MOVEMENT.
        </h1>

        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          KOLKATA ONE is an AI-powered multimodal urban mobility platform engineered specifically for Kolkata’s distinctive urban transit fabric. 
          We connect underwater rapid transit, river ferries, suburban rail, historic trams, city buses, and shared feeder autos into one unified intelligent layer.
        </p>

        <div className="pt-4 flex flex-wrap gap-2 text-xs">
          <span className="px-3 py-1 rounded-lg bg-white/10 text-slate-200 border border-white/10">
            Expandable Kolkata Coverage
          </span>
          <span className="px-3 py-1 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/30">
            Explainable AI Scoring (JIS)
          </span>
          <span className="px-3 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30">
            Demonstration Ideathon MVP
          </span>
        </div>
      </div>

      {/* Core Philosophy & Differentiator */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
        <h2 className="text-xl font-bold text-[#102A43]">
          Our Primary Differentiator
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm text-slate-600 leading-relaxed">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
            <div className="font-bold text-rose-700 flex items-center gap-1.5">
              <span>✕</span> What Generic Route Finders Do
            </div>
            <p>
              Traditional apps treat navigation as a simple line between two points. They often fail to understand that a 5-minute river ferry trip can bypass a 45-minute congested bridge crawl, or that a 4-seater shared auto solves the last-mile problem where buses don't reach.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-100 space-y-2">
            <div className="font-bold text-teal-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-600" /> What KOLKATA ONE Delivers
            </div>
            <p>
              KOLKATA ONE evaluates complete journeys. We discover surrounding stops, calculate transparent trade-offs between cost and time, and explain the exact reasons why a recommendation fits the user's selected preference.
            </p>
          </div>
        </div>
      </div>

      {/* JIS Formulation Details */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
        <div>
          <div className="text-xs font-bold text-[#16B8A6] uppercase tracking-wider">
            Mathematical Foundation
          </div>
          <h3 className="text-lg font-bold text-[#102A43] mt-1">
            Journey Intelligence Score (JIS) Formulation
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            JIS calculates a normalized score out of 100 using user-selected weighting parameters.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">Preference</th>
                <th className="py-2.5 px-3">Time Weight</th>
                <th className="py-2.5 px-3">Cost Weight</th>
                <th className="py-2.5 px-3">Walking Weight</th>
                <th className="py-2.5 px-3">Transfers Weight</th>
                <th className="py-2.5 px-3">Strategic Goal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#102A43]">Fastest</td>
                <td className="py-2.5 px-3 text-teal-600 font-bold">50%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3 text-[11px]">Minimize commute latency</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#102A43]">Cheapest</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3 text-emerald-600 font-bold">50%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3 text-[11px]">Minimize out-of-pocket transit fares</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#102A43]">Least Walking</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3 text-purple-600 font-bold">50%</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3 text-[11px]">Maximum comfort & accessibility</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#102A43]">Fewest Transfers</td>
                <td className="py-2.5 px-3">20%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3">15%</td>
                <td className="py-2.5 px-3 text-amber-600 font-bold">50%</td>
                <td className="py-2.5 px-3 text-[11px]">Direct boarding with zero friction</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-bold text-[#102A43]">Best Overall</td>
                <td className="py-2.5 px-3 font-bold text-slate-900">30%</td>
                <td className="py-2.5 px-3 font-bold text-slate-900">25%</td>
                <td className="py-2.5 px-3 font-bold text-slate-900">20%</td>
                <td className="py-2.5 px-3 font-bold text-slate-900">25%</td>
                <td className="py-2.5 px-3 text-[11px]">Holistic multi-objective balance</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Integrity Principles */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-lg font-bold text-[#102A43]">
          Data Integrity and Reliability Policy
        </h3>
        <p className="text-xs text-slate-500">
          KOLKATA ONE strictly adheres to data transparency. We never invent fake routes or pretend to have live feeds where none exist.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
            <span className="font-bold text-emerald-800 uppercase block mb-1">VERIFIED DATA</span>
            <p className="text-emerald-950/80 leading-relaxed">
              Official station coordinates, operational Green & Blue Line metro routes, river ferry piers, and official fare slabs.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs">
            <span className="font-bold text-amber-800 uppercase block mb-1">ESTIMATED DATA</span>
            <p className="text-amber-950/80 leading-relaxed">
              Surface road travel durations subject to bridge congestion, peak-hour bus travel times, and shared auto tariffs.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs">
            <span className="font-bold text-slate-700 uppercase block mb-1">SIMULATED DATA</span>
            <p className="text-slate-600 leading-relaxed">
              Aggregated citywide passenger hourly demand curves and bottleneck scores compiled for ideathon presentation.
            </p>
          </div>
        </div>
      </div>

      {/* Team AKYA Roles */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-[#16B8A6]" />
          <h3 className="text-lg font-bold text-[#102A43]">
            Developed by TEAM AKYA
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {teamMembers.map((m, i) => (
            <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-[10px] font-bold text-teal-600 uppercase tracking-wider">
                {m.role}
              </div>
              <h4 className="text-sm font-bold text-[#102A43]">
                {m.name}
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                {m.focus}
              </p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
