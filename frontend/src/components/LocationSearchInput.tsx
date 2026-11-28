import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Navigation,
  X,
  LocateFixed,
  Crosshair,
  Loader2,
  AlertCircle,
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
  const [dropdownLayout, setDropdownLayout] = useState<{ openAbove: boolean; maxHeight: number }>({
    openAbove: false,
    maxHeight: 272,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const inputBoxRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Measure viewport clearance whenever dropdown opens or window resizes/scrolls
  // so PC/laptop short viewports flip upward cleanly instead of clipping below fold.
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const updatePosition = () => {
      const anchor = inputBoxRef.current || containerRef.current;
      if (!anchor) return;
      const r = anchor.getBoundingClientRect();
      const vh = window.innerHeight || 720;
      const spaceBelow = vh - r.bottom - 12;
      const spaceAbove = r.top - 84;
      const openAbove = spaceBelow < 200 && spaceAbove > spaceBelow;
      const avail = openAbove ? spaceAbove : spaceBelow;
      setDropdownLayout({
        openAbove,
        maxHeight: Math.max(136, Math.min(272, Math.floor(avail))),
      });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition, { passive: true });
    window.addEventListener('scroll', updatePosition, { passive: true, capture: true });
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen]);

  const inputText = isEditing ? draftText : value?.name || '';

  useEffect(() => {
    const handlePointerOutside = (e: Event) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsEditing(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerOutside, true);
    document.addEventListener('mousedown', handlePointerOutside, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerOutside, true);
      document.removeEventListener('mousedown', handlePointerOutside, true);
    };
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
          setErrorMsg('Search failed. Check your connection or enter Kolkata coordinates.');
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
          'Current GPS is outside Kolkata & Howrah. Search any location within Kolkata.'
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
    <div ref={containerRef} className={`relative w-full ${isOpen ? 'z-[90]' : 'z-10'}`}>
      <div className="relative">
      <div
        ref={inputBoxRef}
        className="flex items-center gap-2 rounded-2xl border px-3 py-2 transition-all"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: isOpen ? 'var(--k1-primary)' : 'var(--k1-border)',
        }}
      >
        <div className="shrink-0">
          {isOrigin ? (
            <LocateFixed className="w-4 h-4" style={{ color: 'var(--k1-ink)' }} />
          ) : (
            <MapPin className="w-4 h-4" style={{ color: 'var(--k1-primary)' }} />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-[10px] font-bold leading-none mb-0.5" style={{ color: 'var(--k1-text-muted)' }}>
            {label}
          </div>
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
            className="w-full text-xs sm:text-sm font-bold bg-transparent focus:outline-none truncate"
            style={{ color: 'var(--k1-text-primary)' }}
          />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--k1-primary)' }} />
          ) : inputText ? (
            <button
              type="button"
              onClick={handleClear}
              title="Clear location"
              aria-label="Clear location"
              className="p-1.5 rounded-full hover:opacity-75 transition-opacity"
              style={{ color: 'var(--k1-text-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleUseGps}
            disabled={detectingGps}
            title="Use current Kolkata GPS location"
            aria-label="Use current GPS location"
            className="p-1.5 rounded-lg border transition-colors"
            style={{
              backgroundColor: 'var(--k1-bg-elevated)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            {detectingGps ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: 'var(--k1-primary)' }} />
            ) : (
              <Navigation className="w-3.5 h-3.5" />
            )}
          </button>

          {onToggleMapPick && (
            <button
              type="button"
              onClick={onToggleMapPick}
              title="Pick location on Kolkata map"
              aria-label="Pick on map"
              className="p-1.5 rounded-lg border transition-colors"
              style={{
                backgroundColor: isPickingOnMap ? 'var(--k1-primary)' : 'var(--k1-bg-elevated)',
                borderColor: isPickingOnMap ? 'var(--k1-primary)' : 'var(--k1-border)',
                color: isPickingOnMap ? '#FFFFFF' : 'var(--k1-text-secondary)',
              }}
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div
          data-testid={`location-dropdown-${variant}`}
          className={`absolute left-0 right-0 z-[120] overflow-y-auto overscroll-contain divide-y rounded-2xl border k1-dropdown-surface k1-animate-modal ${
            dropdownLayout.openAbove ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
          style={{
            backgroundColor: 'var(--k1-bg-popover)',
            borderColor: 'var(--k1-border-strong)',
            maxHeight: `${dropdownLayout.maxHeight}px`,
          }}
        >
          {loading && results.length === 0 && (
            <div className="p-4 text-xs flex items-center gap-2" style={{ color: 'var(--k1-text-secondary)' }}>
              <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--k1-primary)' }} />
              <span>Searching Kolkata hubs & streets...</span>
            </div>
          )}

          {!loading && results.length === 0 && inputText.trim().length >= 2 && (
            <div className="p-4 text-xs space-y-1" style={{ color: 'var(--k1-text-secondary)' }}>
              <div className="font-bold" style={{ color: 'var(--k1-text-primary)' }}>
                No Kolkata locations found for "{inputText}"
              </div>
              <p className="text-[11px]" style={{ color: 'var(--k1-text-muted)' }}>
                Try a Kolkata neighbourhood (e.g. "Behala, Kolkata", "Shyambazar"), coordinates, or tap the map pin icon.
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
                className="w-full text-left px-3.5 py-2.5 flex items-start justify-between gap-3 transition-colors"
                style={{
                  backgroundColor: isHighlighted ? 'var(--k1-bg-elevated)' : 'transparent',
                  borderColor: 'var(--k1-border)',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold truncate" style={{ color: 'var(--k1-text-primary)' }}>
                    {item.name}
                  </div>
                  <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--k1-text-muted)' }}>
                    {item.subtitle || `${item.coordinates.lat.toFixed(4)}, ${item.coordinates.lng.toFixed(4)}`}
                  </div>
                </div>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 mt-0.5"
                  style={{
                    backgroundColor:
                      item.source === 'verified_hub' ? 'var(--k1-primary-soft)' : 'var(--k1-bg-elevated)',
                    color:
                      item.source === 'verified_hub' ? 'var(--k1-primary)' : 'var(--k1-text-secondary)',
                  }}
                >
                  {item.source === 'verified_hub' ? 'Transit Hub' : 'Place'}
                </span>
              </button>
            );
          })}
        </div>
      )}
      </div>

      {/* GPS accuracy readout + parallel-street / alternative quick switcher */}
      {value && (value.source === 'gps' || (value.nearbyAlternatives && value.nearbyAlternatives.length > 0)) && (
        <div
          className="mt-1.5 px-2.5 py-2 rounded-xl border text-[11px] space-y-1.5"
          style={{
            backgroundColor: 'var(--k1-bg-elevated)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-secondary)',
          }}
        >
          {value.source === 'gps' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                GPS precision:{' '}
                <strong style={{ color: (value.accuracyMeters || 0) > 65 ? 'var(--k1-amber)' : 'var(--k1-emerald)' }}>
                  {value.accuracyMeters ? `±${value.accuracyMeters}m` : 'Active'}
                </strong>
                {(value.accuracyMeters || 0) > 65 ? ' (low — confirm exact road below)' : ''}
              </span>
              <span className="text-[10px]" style={{ color: 'var(--k1-text-muted)' }}>
                Type or pick another road to correct
              </span>
            </div>
          )}

          {value.nearbyAlternatives && value.nearbyAlternatives.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--k1-text-muted)' }}>
                Nearby road?
              </span>
              {value.nearbyAlternatives.map((alt) => (
                <button
                  key={alt.name}
                  type="button"
                  onClick={() =>
                    handleSelect({
                      id: `alt_${alt.coordinates.lat.toFixed(5)}_${alt.coordinates.lng.toFixed(5)}`,
                      name: alt.name,
                      subtitle: alt.subtitle || value.zone,
                      coordinates: alt.coordinates,
                      zone: value.zone,
                      source: value.source,
                      accuracyMeters: value.accuracyMeters,
                    })
                  }
                  className="px-2 py-0.5 rounded-full border text-[10px] font-bold transition-colors hover:opacity-85 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--k1-bg-surface)',
                    borderColor: 'var(--k1-border-strong)',
                    color: 'var(--k1-primary)',
                  }}
                  title={alt.subtitle || `Switch to ${alt.name}`}
                >
                  {alt.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div
          className="mt-1.5 flex items-start gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-xl border"
          style={{
            backgroundColor: 'var(--k1-amber-soft)',
            borderColor: 'var(--k1-amber)',
            color: 'var(--k1-text-primary)',
          }}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--k1-amber)' }} />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};
