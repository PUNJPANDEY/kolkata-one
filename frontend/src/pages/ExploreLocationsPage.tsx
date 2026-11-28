import React, { useState } from 'react';
import { Search, Accessibility, ArrowRight, Globe2, Loader2 } from 'lucide-react';
import { LocationItem, PlacePoint } from '../types';
import { MapComponent } from '../components/MapComponent';
import { ModeIcon } from '../components/ModeIcon';
import { hubToPlacePoint, searchDynamicLocations } from '../services/locationService';
import { useKolkataTheme } from '../context/themeCore';

interface ExploreLocationsPageProps {
  locations: LocationItem[];
  onSelectRoute: (origin: PlacePoint, destination: PlacePoint) => void;
}

export const ExploreLocationsPage: React.FC<ExploreLocationsPageProps> = ({
  locations,
  onSelectRoute,
}) => {
  const { simpleMode } = useKolkataTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState('All');
  const [selectedMode, setSelectedMode] = useState('All');
  const [activeLocation, setActiveLocation] = useState<LocationItem | null>(
    locations[0] || null
  );
  const [globalResults, setGlobalResults] = useState<PlacePoint[]>([]);
  const [searchingGlobal, setSearchingGlobal] = useState(false);

  const zones = [
    'All',
    'Howrah',
    'Central Kolkata',
    'Salt Lake',
    'Riverfront',
    'North Kolkata',
    'South Kolkata',
  ];
  const modes = ['All', 'metro', 'bus', 'ferry', 'train', 'tram', 'auto'];

  const filteredLocations = locations.filter((loc) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      loc.name.toLowerCase().includes(q) ||
      loc.description.toLowerCase().includes(q) ||
      loc.zone.toLowerCase().includes(q) ||
      loc.nearby_landmarks.some((l) => l.toLowerCase().includes(q));

    const matchesZone =
      selectedZone === 'All' || loc.zone.toLowerCase() === selectedZone.toLowerCase();
    const matchesMode =
      selectedMode === 'All' || loc.available_modes.includes(selectedMode.toLowerCase());

    return matchesSearch && matchesZone && matchesMode;
  });

  const handleKolkataOsmSearch = async () => {
    if (searchQuery.trim().length < 2) return;
    setSearchingGlobal(true);
    try {
      const res = await searchDynamicLocations(searchQuery);
      setGlobalResults(res.results.filter((r) => r.source !== 'verified_hub'));
    } finally {
      setSearchingGlobal(false);
    }
  };

  const defaultSectorV = (): PlacePoint => {
    const secV = locations.find((l) => l.id === 'sector_v_metro') || locations[0];
    return hubToPlacePoint(secV);
  };

  return (
    <div className="space-y-6 pb-12 k1-animate-page">
      <div
        className="rounded-3xl p-5 sm:p-6 border space-y-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div>
          <h2 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--k1-text-primary)' }}>
            {simpleMode ? 'Places in Kolkata' : 'Kolkata Transit & Neighbourhood Explorer'}
          </h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--k1-text-secondary)' }}>
            {simpleMode
              ? 'Find major railway stations, metro stops, ferry piers, and neighbourhoods around Kolkata.'
              : 'Browse verified Kolkata transit hubs or search any local street, ward, or landmark within the Kolkata service area.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--k1-text-muted)' }}
            />
            <input
              type="text"
              placeholder="Search Kolkata hubs or neighbourhoods (e.g. Shyambazar, Behala, Victoria Memorial)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleKolkataOsmSearch();
              }}
              className="w-full text-xs sm:text-sm pl-10 pr-4 py-3 rounded-xl border focus:outline-none transition-all"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-primary)',
              }}
            />
          </div>

          <button
            type="button"
            onClick={handleKolkataOsmSearch}
            disabled={searchingGlobal || searchQuery.trim().length < 2}
            className="px-4 py-3 rounded-xl text-white text-xs font-extrabold flex items-center justify-center gap-2 shrink-0 min-h-[44px] disabled:opacity-50"
            style={{ backgroundColor: 'var(--k1-primary)' }}
          >
            {searchingGlobal ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Globe2 className="w-4 h-4" />
            )}
            <span>Search Kolkata OSM</span>
          </button>
        </div>

        {globalResults.length > 0 && (
          <div
            className="p-3 rounded-2xl border space-y-2"
            style={{
              backgroundColor: 'var(--k1-bg-elevated)',
              borderColor: 'var(--k1-border-strong)',
            }}
          >
            <div
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--k1-primary)' }}
            >
              Kolkata OpenStreetMap Results for &ldquo;{searchQuery}&rdquo;
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {globalResults.map((place) => (
                <div
                  key={place.id}
                  onClick={() =>
                    setActiveLocation({
                      id: place.id,
                      name: place.name,
                      category: 'geocoded_place',
                      coordinates: place.coordinates,
                      zone: place.zone,
                      description: place.subtitle || place.name,
                      available_modes: ['taxi', 'bus', 'walking'],
                      nearby_landmarks: [],
                      surrounding_stops: [],
                      accessibility: {
                        wheelchair_accessible: true,
                        tactile_paths: false,
                        elevator_present: false,
                        escalators: false,
                        crowd_index: 'Moderate',
                        data_confidence: 'ESTIMATED',
                      },
                      data_status: 'ESTIMATED',
                    })
                  }
                  className="p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--k1-bg-surface)',
                    borderColor: 'var(--k1-border)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate" style={{ color: 'var(--k1-text-primary)' }}>
                      {place.name}
                    </div>
                    <div className="text-[10px] truncate" style={{ color: 'var(--k1-text-secondary)' }}>
                      {place.subtitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectRoute(place, defaultSectorV());
                    }}
                    className="text-[11px] font-bold hover:underline shrink-0"
                    style={{ color: 'var(--k1-primary)' }}
                  >
                    Route →
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t text-xs"
          style={{ borderColor: 'var(--k1-border)' }}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span
              className="font-bold uppercase text-[10px] shrink-0 mr-1"
              style={{ color: 'var(--k1-text-muted)' }}
            >
              Zone:
            </span>
            {zones.map((z) => {
              const active = selectedZone === z;
              return (
                <button
                  key={z}
                  type="button"
                  onClick={() => setSelectedZone(z)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap border transition-all"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--k1-primary)',
                          borderColor: 'var(--k1-primary)',
                          color: '#FFFFFF',
                        }
                      : {
                          backgroundColor: 'var(--k1-bg-elevated)',
                          borderColor: 'var(--k1-border)',
                          color: 'var(--k1-text-secondary)',
                        }
                  }
                >
                  {z}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-bold uppercase text-[10px]" style={{ color: 'var(--k1-text-muted)' }}>
              Mode:
            </span>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border focus:outline-none"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-primary)',
              }}
            >
              {modes.map((m) => (
                <option key={m} value={m} className="capitalize">
                  {m === 'All' ? 'All Modes' : m}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-3">
          <div
            className="flex items-center justify-between text-xs font-semibold px-1"
            style={{ color: 'var(--k1-text-secondary)' }}
          >
            <span>{filteredLocations.length} verified Kolkata transit hubs</span>
            <span>Select to inspect on map</span>
          </div>

          <div className="space-y-3 max-h-[720px] overflow-y-auto pr-1">
            {filteredLocations.length === 0 ? (
              <div
                className="p-6 rounded-2xl border text-xs text-center space-y-2"
                style={{
                  backgroundColor: 'var(--k1-bg-surface)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-text-secondary)',
                }}
              >
                <div className="font-bold" style={{ color: 'var(--k1-text-primary)' }}>
                  No verified hubs match &ldquo;{searchQuery}&rdquo;
                </div>
                <p>
                  Click <b>Search Kolkata OSM</b> above to locate any Kolkata street, neighbourhood, or landmark.
                </p>
              </div>
            ) : (
              filteredLocations.map((loc) => {
                const isSelected = activeLocation?.id === loc.id;
                return (
                  <div
                    key={loc.id}
                    onClick={() => setActiveLocation(loc)}
                    className="p-4 rounded-2xl border transition-all cursor-pointer"
                    style={{
                      backgroundColor: 'var(--k1-bg-surface)',
                      borderColor: isSelected ? 'var(--k1-border-strong)' : 'var(--k1-border)',
                      boxShadow: isSelected ? 'var(--k1-shadow-card)' : undefined,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider block"
                          style={{ color: 'var(--k1-primary)' }}
                        >
                          {loc.zone} • {loc.category.replace('_', ' ')}
                        </span>
                        <h4 className="text-sm font-bold mt-0.5" style={{ color: 'var(--k1-text-primary)' }}>
                          {loc.name}
                        </h4>
                      </div>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0"
                        style={{
                          backgroundColor: 'var(--k1-bg-elevated)',
                          borderColor: 'var(--k1-border)',
                          color: 'var(--k1-text-secondary)',
                        }}
                      >
                        {loc.data_status}
                      </span>
                    </div>

                    <p className="text-xs line-clamp-2 leading-relaxed mb-3" style={{ color: 'var(--k1-text-secondary)' }}>
                      {loc.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 mb-3">
                      {loc.available_modes.map((m, mi) => (
                        <span
                          key={mi}
                          className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md border capitalize"
                          style={{
                            backgroundColor: 'var(--k1-bg-elevated)',
                            borderColor: 'var(--k1-border)',
                            color: 'var(--k1-text-primary)',
                          }}
                        >
                          <ModeIcon mode={m} className="w-3.5 h-3.5" />
                          <span>{m}</span>
                        </span>
                      ))}
                    </div>

                    <div
                      className="flex items-center justify-between pt-3 border-t text-xs"
                      style={{ borderColor: 'var(--k1-border)' }}
                    >
                      <span className="text-[11px] flex items-center gap-1" style={{ color: 'var(--k1-text-muted)' }}>
                        <Accessibility className="w-3.5 h-3.5" />
                        {loc.accessibility.wheelchair_accessible ? 'Wheelchair Accessible' : 'Standard'}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRoute(hubToPlacePoint(loc), defaultSectorV());
                        }}
                        className="text-[11px] font-bold hover:underline"
                        style={{ color: 'var(--k1-primary)' }}
                      >
                        Plan From Here →
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-24 z-10 isolate">
          <MapComponent
            allLocations={filteredLocations}
            origin={activeLocation}
            height="440px"
            onSelectLocation={(loc) => setActiveLocation(loc)}
          />

          {activeLocation && (
            <div
              className="p-5 rounded-2xl border space-y-3"
              style={{
                backgroundColor: 'var(--k1-bg-surface)',
                borderColor: 'var(--k1-border)',
                boxShadow: 'var(--k1-shadow-card)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="text-base font-bold truncate" style={{ color: 'var(--k1-text-primary)' }}>
                    {activeLocation.name}
                  </h4>
                  <div className="text-xs" style={{ color: 'var(--k1-text-muted)' }}>
                    {activeLocation.coordinates.lat.toFixed(4)},{' '}
                    {activeLocation.coordinates.lng.toFixed(4)}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSelectRoute(
                      {
                        id: activeLocation.id,
                        name: activeLocation.name,
                        subtitle: activeLocation.zone,
                        coordinates: activeLocation.coordinates,
                        zone: activeLocation.zone,
                        source:
                          activeLocation.data_status === 'VERIFIED'
                            ? 'verified_hub'
                            : 'geocoded',
                      },
                      defaultSectorV()
                    )
                  }
                  className="px-4 py-2 rounded-xl text-white text-xs font-extrabold transition-all flex items-center gap-1.5"
                  style={{ backgroundColor: 'var(--k1-primary)' }}
                >
                  <span>Route From Here</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
