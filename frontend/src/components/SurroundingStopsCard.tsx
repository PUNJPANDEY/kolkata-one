import React from 'react';
import { MapPin, Footprints, Train, Bus, Ship, Zap } from 'lucide-react';
import { LocationItem } from '../types';

interface SurroundingStopsCardProps {
  location: LocationItem;
  type: 'Origin' | 'Destination';
}

export const SurroundingStopsCard: React.FC<SurroundingStopsCardProps> = ({
  location,
  type
}) => {
  const getModeIcon = (mode: string) => {
    switch (mode.toLowerCase()) {
      case 'metro': return <Train className="w-3.5 h-3.5 text-[#16B8A6]" />;
      case 'bus': return <Bus className="w-3.5 h-3.5 text-[#FFAA45]" />;
      case 'ferry': return <Ship className="w-3.5 h-3.5 text-[#0284C7]" />;
      case 'train': return <Train className="w-3.5 h-3.5 text-[#102A43]" />;
      case 'auto': return <Zap className="w-3.5 h-3.5 text-purple-600" />;
      default: return <Footprints className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  const isOrigin = type === 'Origin';

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg ${
            isOrigin ? 'bg-teal-50 text-[#16B8A6]' : 'bg-rose-50 text-rose-600'
          }`}>
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {type} Surroundings
            </div>
            <h4 className="text-sm font-bold text-[#102A43]">
              {location.name}
            </h4>
          </div>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
          {location.zone}
        </span>
      </div>

      <p className="text-xs text-slate-600 mb-3 line-clamp-2 leading-relaxed">
        {location.description}
      </p>

      {/* Surrounding Stops List */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
          Nearby Feeder Stops & Walking Links:
        </div>
        {location.surrounding_stops && location.surrounding_stops.length > 0 ? (
          location.surrounding_stops.map((stop) => (
            <div
              key={stop.id}
              className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-1 rounded-md bg-white shadow-2xs shrink-0">
                  {getModeIcon(stop.mode)}
                </div>
                <div className="truncate">
                  <div className="font-semibold text-slate-800 truncate">{stop.name}</div>
                  {stop.description && (
                    <div className="text-[10px] text-slate-400 truncate">{stop.description}</div>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="font-bold text-slate-700">{stop.walking_min}m</span>
                <span className="text-[10px] text-slate-400 block">{stop.distance_meters}m walk</span>
              </div>
            </div>
          ))
        ) : (
          <div className="text-xs text-slate-400 italic">No direct secondary stops mapped.</div>
        )}
      </div>

      {/* Nearby Landmarks */}
      {location.nearby_landmarks && location.nearby_landmarks.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">
            Key Landmarks Nearby:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {location.nearby_landmarks.map((lm, i) => (
              <span
                key={i}
                className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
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
