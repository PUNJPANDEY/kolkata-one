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
    <div
      className="rounded-2xl p-4 sm:p-5 border"
      style={{
        backgroundColor: 'var(--k1-bg-surface)',
        borderColor: 'var(--k1-border)',
        boxShadow: 'var(--k1-shadow-card)',
      }}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="p-1.5 rounded-lg shrink-0"
            style={{
              backgroundColor: isOrigin ? 'var(--k1-emerald-soft)' : 'var(--k1-primary-soft)',
              color: isOrigin ? 'var(--k1-emerald)' : 'var(--k1-primary)',
            }}
          >
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--k1-text-muted)' }}>
              {type} Surroundings
            </div>
            <h4 className="text-sm font-bold truncate" style={{ color: 'var(--k1-text-primary)' }}>
              {location.name}
            </h4>
          </div>
        </div>
        <span
          className="text-[10px] font-semibold px-2 py-0.5 rounded-md border shrink-0"
          style={{
            backgroundColor: 'var(--k1-bg-elevated)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-secondary)',
          }}
        >
          {location.zone}
        </span>
      </div>

      <p className="text-xs mb-3 line-clamp-2 leading-relaxed" style={{ color: 'var(--k1-text-secondary)' }}>
        {location.description}
      </p>

      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--k1-text-muted)' }}>
          Nearby Transit Feeders (≤ 3.5 km):
        </div>
        {location.surrounding_stops && location.surrounding_stops.length > 0 ? (
          location.surrounding_stops.map((stop) => (
            <div
              key={stop.id}
              className="p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-1.5 rounded-md shrink-0" style={{ backgroundColor: 'var(--k1-bg-surface)' }}>
                  <ModeIcon mode={stop.mode} className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold truncate" style={{ color: 'var(--k1-text-primary)' }}>
                    {stop.name}
                  </div>
                  {stop.description && (
                    <div className="text-[10px] truncate" style={{ color: 'var(--k1-text-muted)' }}>
                      {stop.description}
                    </div>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="font-bold" style={{ color: 'var(--k1-primary)' }}>
                  {stop.walking_min}m
                </span>
                <span className="text-[10px] block" style={{ color: 'var(--k1-text-muted)' }}>
                  {formatDistance(stop.distance_meters)}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="text-xs italic" style={{ color: 'var(--k1-text-muted)' }}>
            No mapped Metro/Rail hub within 3.5 km — road cab or bus estimates apply.
          </div>
        )}
      </div>
    </div>
  );
};
