import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Navigation,
  Search,
  X,
  LocateFixed,
  Crosshair,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { PlacePoint } from '../types';
import {
  searchDynamicLocations,
  detectCurrentLocation,
  parseCoordinateInput,
  isWithinKolkataBounds,
} from '../services/locationService';

interface LocationSearchInputProps {
  label: string;
  placeholder: string;
  value: PlacePoint | null;
  onChange: (place: PlacePoint | null) => void;
  variant: 'origin' | 'destination';
  isPickingOnMap?: boolean;
  onToggleMapPick?: () => void;
}

export const LocationSearchInput: React.FC<LocationSearchInputProps> = ({
  label,
  placeholder,
  value,
  onChange,
  variant,
  isPickingOnMap = false,
  onToggleMapPick,
}) => {
  const [draftText, setDraftText] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [detectingGps, setDetectingGps] = useState<boolean>(false);
  const [results, setResults] = useState<PlacePoint[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [highlightIndex, setHighlightIndex] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const inputText = isEditing ? draftText : value?.name || '';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsEditing(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await searchDynamicLocations(inputText, controller.signal);
        setResults(res.results);
        setHighlightIndex(res.results.length > 0 ? 0 : -1);
        if (res.error) setErrorMsg(res.error);
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setErrorMsg('Search failed. Check your connection or try Kolkata coordinates.');
        }
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [inputText, isOpen]);

  const handleSelect = (place: PlacePoint) => {
    setIsEditing(false);
    setDraftText(place.name);
    setIsOpen(false);
    setErrorMsg(null);
    onChange(place);
  };

  const handleClear = () => {
    setIsEditing(true);
    setDraftText('');
    onChange(null);
    setErrorMsg(null);
    setIsOpen(true);
  };

  const handleUseGps = async () => {
    setDetectingGps(true);
    setErrorMsg(null);
    try {
      const gpsPlace = await detectCurrentLocation();
      if (!isWithinKolkataBounds(gpsPlace.coordinates)) {
        setErrorMsg(
          'Your current GPS is outside Kolkata & Howrah. Please search any location within Kolkata.'
        );
        return;
      }
      handleSelect(gpsPlace);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to access GPS. Enter any Kolkata address manually.');
    } finally {
      setDetectingGps(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) => Math.min(results.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightIndex >= 0 && results[highlightIndex]) {
        handleSelect(results[highlightIndex]);
      } else {
        const coord = parseCoordinateInput(inputText);
        if (coord) {
          if (!isWithinKolkataBounds(coord)) {
            setErrorMsg('Coordinates are outside Kolkata One’s Kolkata & Howrah service area.');
            return;
          }
          handleSelect({
            id: `coord_${coord.lat.toFixed(4)}_${coord.lng.toFixed(4)}`,
            name: `Coordinates (${coord.lat.toFixed(4)}, ${coord.lng.toFixed(4)})`,
            subtitle: 'Kolkata Custom Lat/Lng Input',
            coordinates: coord,
            zone: 'Kolkata Custom',
            source: 'coordinates',
          });
        }
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const isOrigin = variant === 'origin';

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider flex items-center gap-1.5">
          {isOrigin ? (
            <MapPin className="w-3.5 h-3.5 text-[#06D6C8]" />
          ) : (
            <Navigation className="w-3.5 h-3.5 text-[#E14D43]" />
          )}
          <span>{label}</span>
        </label>

        {value && (
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${
              value.source === 'verified_hub'
                ? 'bg-[#06D6C8]/15 text-[#06D6C8] border border-[#06D6C8]/30'
                : value.source === 'gps'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
            }`}
          >
            <CheckCircle2 className="w-2.5 h-2.5" />
            {value.source === 'verified_hub'
              ? 'Verified Hub'
              : value.source === 'gps'
                ? 'GPS'
                : value.source === 'map_pick'
                  ? 'Map Pin'
                  : value.source === 'coordinates'
                    ? 'Coords'
                    : 'OSM Kolkata'}
          </span>
        )}
      </div>

      {/* Main Input + Action Toolbar */}
      <div className="flex items-stretch gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={inputText}
            placeholder={placeholder}
            aria-label={label}
            onFocus={() => {
              setIsEditing(true);
              setDraftText(value?.name || '');
              setIsOpen(true);
            }}
            onChange={(e) => {
              setIsEditing(true);
              setDraftText(e.target.value);
              if (value && e.target.value !== value.name) {
                onChange(null);
              }
              setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            className={`w-full text-xs sm:text-sm font-semibold pl-9 pr-8 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2 ${
              value
                ? 'bg-[#131F35] border-slate-600 text-[#F1F5F9] focus:ring-[#06D6C8]/40 focus:border-[#06D6C8]'
                : 'bg-[#070D19] border-slate-700/90 text-[#F1F5F9] placeholder-[#64748B] focus:bg-[#131F35] focus:ring-[#06D6C8]/40 focus:border-[#06D6C8]'
            }`}
          />

          {(inputText || loading) && (
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
              {loading ? (
                <Loader2 className="w-4 h-4 text-[#06D6C8] animate-spin" />
              ) : (
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear location"
                  aria-label="Clear location"
                  className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-700/60"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Detect Current GPS Button */}
        <button
          type="button"
          onClick={handleUseGps}
          disabled={detectingGps}
          title="Use current Kolkata GPS location"
          aria-label="Use current GPS location"
          className="px-3 rounded-xl border border-slate-700 bg-[#131F35] hover:border-[#06D6C8] text-slate-300 hover:text-[#06D6C8] transition-all flex items-center justify-center shrink-0 min-h-[44px]"
        >
          {detectingGps ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#06D6C8]" />
          ) : (
            <LocateFixed className="w-4 h-4" />
          )}
        </button>

        {/* Map Picker Toggle */}
        {onToggleMapPick && (
          <button
            type="button"
            onClick={onToggleMapPick}
            title="Pick location on Kolkata map"
            aria-label="Pick on map"
            className={`px-3 rounded-xl border transition-all flex items-center justify-center shrink-0 min-h-[44px] ${
              isPickingOnMap
                ? 'bg-[#06D6C8] border-[#06D6C8] text-[#070D19] shadow-md shadow-[#06D6C8]/25'
                : 'border-slate-700 bg-[#131F35] hover:border-slate-500 text-slate-300'
            }`}
          >
            <Crosshair className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Inline error / bounds warning */}
      {errorMsg && (
        <div className="mt-1.5 flex items-start gap-1.5 text-[11px] font-medium text-amber-200 bg-[#F59E0B]/15 border border-[#F59E0B]/30 px-2.5 py-1.5 rounded-lg">
          <AlertCircle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Autocomplete Suggestions Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 bg-[#0D1627] rounded-2xl border border-slate-700 shadow-2xl z-50 max-h-72 overflow-y-auto divide-y divide-slate-800 k1-animate-modal">
          {loading && results.length === 0 && (
            <div className="p-4 text-xs text-[#94A3B8] flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#06D6C8]" />
              <span>Searching Kolkata hubs & streets...</span>
            </div>
          )}

          {!loading && results.length === 0 && inputText.trim().length >= 2 && (
            <div className="p-4 text-xs text-[#94A3B8] space-y-1">
              <div className="font-semibold text-[#F1F5F9]">
                No Kolkata locations found for "{inputText}"
              </div>
              <p className="text-[11px] text-[#64748B]">
                Try a Kolkata neighbourhood or street (e.g. "Behala, Kolkata", "Shyambazar"), enter coordinates, or click the crosshair to pin on the map.
              </p>
            </div>
          )}

          {results.map((item, idx) => {
            const isHighlighted = idx === highlightIndex;
            return (
              <button
                key={`${item.id}_${idx}`}
                type="button"
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setHighlightIndex(idx)}
                className={`w-full text-left px-3.5 py-2.5 flex items-start justify-between gap-3 transition-colors ${
                  isHighlighted ? 'bg-[#131F35]' : 'hover:bg-[#131F35]/70'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold text-[#F1F5F9] truncate">
                    {item.name}
                  </div>
                  <div className="text-[11px] text-[#94A3B8] truncate mt-0.5">
                    {item.subtitle || `${item.coordinates.lat.toFixed(4)}, ${item.coordinates.lng.toFixed(4)}`}
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 mt-0.5 ${
                    item.source === 'verified_hub'
                      ? 'bg-[#06D6C8]/15 text-[#06D6C8] border border-[#06D6C8]/30'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  {item.source === 'verified_hub' ? 'Transit Hub' : 'Place'}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
