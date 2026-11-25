import React from 'react';
import { MapPin } from 'lucide-react';
import { LocationItem } from '../types';
import { ModeIcon } from './ModeIcon';
import { formatDistance } from '../services/routeProgress';

interface SurroundingStopsCardProps {
  location: LocationItem;
  type: 'Origin' | 'Destination';
}

export const SurroundingStopsCard: React.FC<SurroundingStopsCardProps> = ({
  location,
  type,
}) => {
  const isOrigin = type === 'Origin';

  return (
    <div className="bg-[#0D1627] rounded-2xl p-4 sm:p-5 border border-slate-800 shadow-md">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`p-1.5 rounded-lg shrink-0 ${
              isOrigin
                ? 'bg-[#06D6C8]/15 text-[#06D6C8]'
                : 'bg-[#E14D43]/15 text-[#E14D43]'
            }`}
          >
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
              {type} Surroundings
            </div>
            <h4 className="text-sm font-bold text-[#F1F5F9] truncate">{location.name}</h4>
          </div>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#131F35] text-[#94A3B8] border border-slate-700 shrink-0">
          {location.zone}
        </span>
      </div>

      <p className="text-xs text-[#94A3B8] mb-3 line-clamp-2 leading-relaxed">
        {location.description}
      </p>

      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase text-[#64748B] tracking-wider">
          Nearby Transit Feeders (≤ 3.5 km):
        </div>
        {location.surrounding_stops && location.surrounding_stops.length > 0 ? (
          location.surrounding_stops.map((stop) => (
            <div
              key={stop.id}
              className="p-2.5 rounded-xl bg-[#070D19] border border-slate-800 flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-1.5 rounded-md bg-[#131F35] shrink-0">
                  <ModeIcon mode={stop.mode} className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-[#F1F5F9] truncate">{stop.name}</div>
                  {stop.description && (
                    <div className="text-[10px] text-[#64748B] truncate">{stop.description}</div>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="font-bold text-[#06D6C8]">{stop.walking_min}m</span>
                <span className="text-[10px] text-[#64748B] block">
                  {formatDistance(stop.distance_meters)}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="text-xs text-[#64748B] italic">
            No mapped Metro/Rail hub within 3.5 km — road cab or bus estimates apply.
          </div>
        )}
      </div>

      {location.nearby_landmarks && location.nearby_landmarks.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-800">
          <div className="text-[10px] font-bold uppercase text-[#64748B] tracking-wider mb-1.5">
            Nearby Landmarks / Hubs:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {location.nearby_landmarks.map((lm, i) => (
              <span
                key={i}
                className="text-[10px] font-medium bg-[#131F35] text-[#94A3B8] border border-slate-800 px-2 py-0.5 rounded-md"
              >
                {lm}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
