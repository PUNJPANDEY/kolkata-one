import React, { useState } from 'react';
import {
  X,
  Clock,
  IndianRupee,
  Footprints,
  ChevronDown,
  ChevronUp,
  Sparkles,
  MapPin,
  Users,
  Navigation,
} from 'lucide-react';
import { JourneyOption, SurroundingStop } from '../types';
import { ModeIcon } from './ModeIcon';
import { formatDistance } from '../services/routeProgress';

interface JourneyDetailsModalProps {
  journey: JourneyOption;
  onClose: () => void;
  onStartNavigation?: () => void;
  originFeeders?: SurroundingStop[];
  destinationFeeders?: SurroundingStop[];
}

export const JourneyDetailsModal: React.FC<JourneyDetailsModalProps> = ({
  journey,
  onClose,
  onStartNavigation,
  originFeeders = [],
  destinationFeeders = [],
}) => {
  const [expandedLegs, setExpandedLegs] = useState<Record<string, boolean>>({});

  const toggleLegStops = (legId: string) => {
    setExpandedLegs((prev) => ({ ...prev, [legId]: !prev[legId] }));
  };

  return (
    <div className="fixed inset-0 z-[1050] overflow-y-auto bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-2xl bg-[#0D1627] text-[#F1F5F9] rounded-3xl shadow-2xl border border-slate-700 overflow-hidden flex flex-col max-h-[90dvh] k1-animate-modal">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#070D19] flex items-center justify-between border-b border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-[#06D6C8] uppercase tracking-wider">
                Detailed Journey Itinerary
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#06D6C8]/15 text-[#06D6C8] font-semibold border border-[#06D6C8]/30">
                JIS: {journey.jis_score}/100
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5 truncate">
              {journey.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close itinerary modal"
            className="p-2 rounded-full bg-[#131F35] text-slate-300 hover:text-white hover:bg-slate-700 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Metrics Bar */}
        <div className="px-5 sm:px-6 py-3 bg-[#131F35] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-[#F1F5F9] font-semibold">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#06D6C8]" />
              {journey.total_duration_minutes} min
            </span>
            <span className="flex items-center gap-1 text-[#F59E0B] font-bold">
              <IndianRupee className="w-3.5 h-3.5" />₹{journey.total_fare_inr}
            </span>
            <span className="flex items-center gap-1">
              <Footprints className="w-3.5 h-3.5 text-[#94A3B8]" />
              {formatDistance(journey.total_walking_meters)} walk
            </span>
          </div>

          <span className="text-[11px] font-medium text-[#94A3B8] bg-[#070D19] px-2.5 py-1 rounded-md border border-slate-700">
            {journey.fare_details?.pricing_source || journey.data_confidence}
          </span>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          <div className="p-3.5 rounded-2xl bg-[#06D6C8]/10 border border-[#06D6C8]/25 text-xs text-[#F1F5F9]">
            <div className="font-bold flex items-center gap-1.5 text-[#06D6C8] mb-1">
              <Sparkles className="w-4 h-4" />
              Route & Fare Rationale
            </div>
            <p className="leading-relaxed text-[#94A3B8]">{journey.recommendation_reason}</p>
            {journey.fare_details?.fare_conditions && (
              <p className="text-[11px] text-[#F59E0B] mt-1.5 font-medium">
                Condition: {journey.fare_details.fare_conditions}
              </p>
            )}
          </div>

          {/* Transit Legs */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Step-by-Step Multimodal Segments ({journey.legs.length})
            </h3>

            <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-800">
              {journey.legs.map((leg, index) => (
                <div key={leg.leg_id || index} className="relative">
                  <div className="absolute -left-6 top-0 w-5 h-5 rounded-full bg-[#070D19] border-2 border-[#06D6C8] flex items-center justify-center text-[10px] font-bold text-[#06D6C8]">
                    {index + 1}
                  </div>

                  <div className="bg-[#131F35] rounded-2xl p-4 border border-slate-800">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-2 rounded-lg bg-[#070D19] border border-slate-700 shrink-0">
                          <ModeIcon mode={leg.mode} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F1F5F9] truncate">
                            {leg.line_name}
                          </div>
                          <div className="text-[11px] text-[#94A3B8] flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-[#64748B] shrink-0" />
                            <span className="truncate">
                              {leg.from_stop} → {leg.to_stop}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-[#F1F5F9]">
                          {leg.duration_minutes} min
                        </span>
                        <div className="text-[11px] text-[#F59E0B] font-bold">
                          {leg.fare_inr > 0 ? `₹${leg.fare_inr}` : 'Free'}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#94A3B8] mt-2.5 bg-[#070D19]/70 p-2.5 rounded-xl border border-slate-800 leading-relaxed">
                      {leg.instructions}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 mt-3 text-[11px] text-[#94A3B8] font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#64748B]" />
                        Freq: ~{leg.schedule_frequency_min}m
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-[#64748B]" />
                        {leg.crowd_status}
                      </span>
                      {leg.distance_meters ? <span>{formatDistance(leg.distance_meters)}</span> : null}
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#070D19] border border-slate-700 font-semibold text-[#06D6C8]">
                        {leg.fare_details?.fare_type?.toUpperCase() || leg.status_label}
                      </span>
                    </div>

                    {leg.intermediate_stops && leg.intermediate_stops.length > 0 && (
                      <div className="mt-3 pt-2 border-t border-slate-800">
                        <button
                          type="button"
                          onClick={() => toggleLegStops(leg.leg_id)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-[#06D6C8] hover:underline"
                        >
                          {expandedLegs[leg.leg_id] ? (
                            <>
                              Hide {leg.intermediate_stops.length} stops <ChevronUp className="w-3 h-3" />
                            </>
                          ) : (
                            <>
                              View {leg.intermediate_stops.length} intermediate stops{' '}
                              <ChevronDown className="w-3 h-3" />
                            </>
                          )}
                        </button>

                        {expandedLegs[leg.leg_id] && (
                          <div className="mt-2 pl-3 py-1 space-y-1 border-l-2 border-[#06D6C8]/40 text-[11px] text-[#94A3B8]">
                            {leg.intermediate_stops.map((st, sidx) => (
                              <div key={sidx} className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#06D6C8]" />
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
            <div className="pt-2 border-t border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-3">
                Nearby Kolkata Transit Hubs
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {originFeeders.length > 0 && (
                  <div className="p-3 bg-[#131F35] rounded-xl border border-slate-800">
                    <div className="font-bold text-[#F1F5F9] mb-1.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#06D6C8]" /> Near Origin
                    </div>
                    <ul className="space-y-1.5 text-[#94A3B8]">
                      {originFeeders.slice(0, 3).map((f) => (
                        <li key={f.id} className="text-[11px] leading-tight">
                          <span className="font-semibold text-[#F1F5F9]">{f.name}</span>
                          <span className="text-[#64748B]">
                            {' '}
                            ({formatDistance(f.distance_meters)} • {f.walking_min}m walk)
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {destinationFeeders.length > 0 && (
                  <div className="p-3 bg-[#131F35] rounded-xl border border-slate-800">
                    <div className="font-bold text-[#F1F5F9] mb-1.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#E14D43]" /> Near Destination
                    </div>
                    <ul className="space-y-1.5 text-[#94A3B8]">
                      {destinationFeeders.slice(0, 3).map((f) => (
                        <li key={f.id} className="text-[11px] leading-tight">
                          <span className="font-semibold text-[#F1F5F9]">{f.name}</span>
                          <span className="text-[#64748B]">
                            {' '}
                            ({formatDistance(f.distance_meters)} • {f.walking_min}m walk)
                          </span>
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
        <div className="px-5 sm:px-6 py-3 bg-[#070D19] border-t border-slate-800 flex items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-700 bg-[#131F35] text-[#F1F5F9] font-semibold hover:bg-slate-800 transition-colors"
          >
            Close
          </button>

          {onStartNavigation && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartNavigation();
              }}
              className="px-4 py-2 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] font-extrabold flex items-center gap-1.5 transition-colors"
            >
              <Navigation className="w-4 h-4" />
              <span>Start Live Navigation</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
