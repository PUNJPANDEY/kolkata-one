import React, { useState } from 'react';
import { 
  X, 
  Clock, 
  IndianRupee, 
  Footprints, 
  Train, 
  Bus, 
  Ship, 
  Zap, 
  ChevronDown, 
  ChevronUp, 
  Sparkles,
  MapPin,
  CheckCircle2,
  Users
} from 'lucide-react';
import { JourneyOption, SurroundingStop } from '../types';

interface JourneyDetailsModalProps {
  journey: JourneyOption;
  onClose: () => void;
  originFeeders?: SurroundingStop[];
  destinationFeeders?: SurroundingStop[];
}

export const JourneyDetailsModal: React.FC<JourneyDetailsModalProps> = ({
  journey,
  onClose,
  originFeeders = [],
  destinationFeeders = []
}) => {
  const [expandedLegs, setExpandedLegs] = useState<Record<string, boolean>>({});

  const toggleLegStops = (legId: string) => {
    setExpandedLegs(prev => ({ ...prev, [legId]: !prev[legId] }));
  };

  const getModeIcon = (mode: string) => {
    switch (mode.toLowerCase()) {
      case 'metro': return <Train className="w-4 h-4 text-[#16B8A6]" />;
      case 'bus': return <Bus className="w-4 h-4 text-[#FFAA45]" />;
      case 'ferry': return <Ship className="w-4 h-4 text-[#0284C7]" />;
      case 'train': return <Train className="w-4 h-4 text-[#102A43]" />;
      case 'auto': return <Zap className="w-4 h-4 text-purple-600" />;
      default: return <Footprints className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 bg-[#102A43] text-white flex items-center justify-between border-b border-slate-700">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-teal-400 uppercase tracking-wider">
                Detailed Journey Itinerary
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30">
                JIS: {journey.jis_score}/100
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
              {journey.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Metrics Bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4 text-slate-700 font-semibold">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              {journey.total_duration_minutes} min total
            </span>
            <span className="flex items-center gap-1 text-emerald-700">
              <IndianRupee className="w-3.5 h-3.5" />
              ₹{journey.total_fare_inr} fare
            </span>
            <span className="flex items-center gap-1">
              <Footprints className="w-3.5 h-3.5 text-slate-500" />
              {journey.total_walking_meters}m walk
            </span>
          </div>

          <span className="text-[11px] font-medium text-slate-500 bg-white px-2.5 py-1 rounded-md border border-slate-200">
            {journey.data_confidence}
          </span>
        </div>

        {/* Scrollable Itinerary Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* Executive Rationale Banner */}
          <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-200/80 text-xs text-teal-950">
            <div className="font-bold flex items-center gap-1.5 text-teal-900 mb-1">
              <Sparkles className="w-4 h-4 text-teal-600" />
              Route Recommendation Rationale
            </div>
            <p className="leading-relaxed text-teal-900/90">
              {journey.recommendation_reason}
            </p>
          </div>

          {/* Timeline of Transit Legs */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Step-by-Step Multimodal Transit Legs ({journey.legs.length} segments)
            </h3>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
              {journey.legs.map((leg, index) => (
                <div key={leg.leg_id || index} className="relative group">
                  {/* Timeline Node Icon */}
                  <div className="absolute -left-6 top-0 w-5 h-5 rounded-full bg-white border-2 border-[#16B8A6] flex items-center justify-center text-[10px] font-bold text-[#102A43] shadow-xs">
                    {index + 1}
                  </div>

                  <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs hover:border-slate-300 transition-all">
                    {/* Leg Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-slate-100">
                          {getModeIcon(leg.mode)}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#102A43]">
                            {leg.line_name}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {leg.from_stop} → {leg.to_stop}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-slate-900">
                          {leg.duration_minutes} min
                        </span>
                        <div className="text-[10px] text-emerald-600 font-semibold">
                          {leg.fare_inr > 0 ? `₹${leg.fare_inr}` : 'Free'}
                        </div>
                      </div>
                    </div>

                    {/* Instructions */}
                    <p className="text-xs text-slate-600 mt-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100 leading-relaxed">
                      {leg.instructions}
                    </p>

                    {/* Operational Metas */}
                    <div className="flex items-center gap-3 mt-3 text-[11px] text-slate-500 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        Freq: every {leg.schedule_frequency_min}m
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-slate-400" />
                        Crowd: {leg.crowd_status}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-600">
                        {leg.status_label}
                      </span>
                    </div>

                    {/* Intermediate Stops Dropdown (if any) */}
                    {leg.intermediate_stops && leg.intermediate_stops.length > 0 && (
                      <div className="mt-3 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => toggleLegStops(leg.leg_id)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-[#16B8A6] hover:text-[#0D9488]"
                        >
                          {expandedLegs[leg.leg_id] ? (
                            <>Hide {leg.intermediate_stops.length} intermediate stops <ChevronUp className="w-3 h-3" /></>
                          ) : (
                            <>View {leg.intermediate_stops.length} intermediate stops <ChevronDown className="w-3 h-3" /></>
                          )}
                        </button>

                        {expandedLegs[leg.leg_id] && (
                          <div className="mt-2 pl-3 py-1 space-y-1 border-l-2 border-teal-200 text-[11px] text-slate-600">
                            {leg.intermediate_stops.map((st, sidx) => (
                              <div key={sidx} className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
                                <span>{st}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Surrounding Feeder Connections */}
          {(originFeeders.length > 0 || destinationFeeders.length > 0) && (
            <div className="pt-2 border-t border-slate-200">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Nearby Feeder Hubs & Last-Mile Connectivity
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {originFeeders.length > 0 && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="font-bold text-[#102A43] mb-1.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-teal-600" /> Around Origin Hub
                    </div>
                    <ul className="space-y-1.5 text-slate-600">
                      {originFeeders.slice(0, 3).map((f) => (
                        <li key={f.id} className="text-[11px] leading-tight">
                          <span className="font-semibold text-slate-800">{f.name}</span>
                          <span className="text-slate-400"> ({f.distance_meters}m • {f.walking_min}m walk)</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {destinationFeeders.length > 0 && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="font-bold text-[#102A43] mb-1.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-600" /> Around Destination Hub
                    </div>
                    <ul className="space-y-1.5 text-slate-600">
                      {destinationFeeders.slice(0, 3).map((f) => (
                        <li key={f.id} className="text-[11px] leading-tight">
                          <span className="font-semibold text-slate-800">{f.name}</span>
                          <span className="text-slate-400"> ({f.distance_meters}m • {f.walking_min}m walk)</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">
            KOLKATA ONE • Multimodal Urban Transit
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#102A43] text-white font-semibold hover:bg-[#173B57] transition-colors"
          >
            Close Itinerary
          </button>
        </div>

      </div>
    </div>
  );
};
