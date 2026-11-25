import React, { useState } from 'react';
import { Search, Accessibility, ArrowRight, Globe2, Loader2 } from 'lucide-react';
import { LocationItem, PlacePoint } from '../types';
import { MapComponent } from '../components/MapComponent';
import { ModeIcon } from '../components/ModeIcon';
import { hubToPlacePoint, searchDynamicLocations } from '../services/locationService';

interface ExploreLocationsPageProps {
  locations: LocationItem[];
  onSelectRoute: (origin: PlacePoint, destination: PlacePoint) => void;
}

export const ExploreLocationsPage: React.FC<ExploreLocationsPageProps> = ({
  locations,
  onSelectRoute,
}) => {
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
      <div className="bg-[#0D1627] rounded-3xl p-5 sm:p-6 border border-slate-800 shadow-xl space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F1F5F9]">
            Kolkata Transit & Neighbourhood Explorer
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            Browse verified Kolkata transit hubs or search any local street, ward, or landmark within the Kolkata service area.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Kolkata hubs or neighbourhoods (e.g. Shyambazar, Behala, Victoria Memorial)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleKolkataOsmSearch();
              }}
              className="w-full text-xs sm:text-sm pl-10 pr-4 py-3 rounded-xl border border-slate-700 bg-[#070D19] text-[#F1F5F9] placeholder-[#64748B] focus:bg-[#131F35] focus:outline-none focus:ring-2 focus:ring-[#06D6C8]/30 transition-all"
            />
          </div>

          <button
            type="button"
            onClick={handleKolkataOsmSearch}
            disabled={searchingGlobal || searchQuery.trim().length < 2}
            className="px-4 py-3 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] disabled:opacity-50 text-[#070D19] text-xs font-extrabold flex items-center justify-center gap-2 shrink-0 min-h-[44px]"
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
          <div className="p-3 rounded-2xl bg-[#131F35] border border-[#06D6C8]/30 space-y-2">
            <div className="text-[11px] font-bold text-[#06D6C8] uppercase tracking-wider">
              Kolkata OpenStreetMap Results for "{searchQuery}"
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
                  className="p-3 rounded-xl bg-[#070D19] border border-slate-700 hover:border-[#06D6C8] cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F1F5F9] truncate">{place.name}</div>
                    <div className="text-[10px] text-[#94A3B8] truncate">{place.subtitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectRoute(place, defaultSectorV());
                    }}
                    className="text-[11px] font-bold text-[#06D6C8] hover:underline shrink-0"
                  >
                    Route →
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="font-bold text-[#64748B] uppercase text-[10px] shrink-0 mr-1">
              Zone:
            </span>
            {zones.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setSelectedZone(z)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedZone === z
                    ? 'bg-[#06D6C8] text-[#070D19]'
                    : 'bg-[#131F35] text-[#94A3B8] hover:text-white border border-slate-800'
                }`}
              >
                {z}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-bold text-[#64748B] uppercase text-[10px]">Mode:</span>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#131F35] text-[#F1F5F9] focus:outline-none"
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
          <div className="flex items-center justify-between text-xs font-semibold text-[#94A3B8] px-1">
            <span>{filteredLocations.length} verified Kolkata transit hubs</span>
            <span>Select to inspect on map</span>
          </div>

          <div className="space-y-3 max-h-[720px] overflow-y-auto pr-1">
            {filteredLocations.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#0D1627] border border-slate-800 text-xs text-[#94A3B8] text-center space-y-2">
                <div className="font-bold text-[#F1F5F9]">
                  No verified hubs match "{searchQuery}"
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
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#131F35] border-[#06D6C8] shadow-md ring-1 ring-[#06D6C8]/30'
                        : 'bg-[#0D1627] hover:bg-[#131F35]/70 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#06D6C8] block">
                          {loc.zone} • {loc.category.replace('_', ' ')}
                        </span>
                        <h4 className="text-sm font-bold text-[#F1F5F9] mt-0.5">{loc.name}</h4>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#070D19] border border-slate-700 text-[#94A3B8] shrink-0">
                        {loc.data_status}
                      </span>
                    </div>

                    <p className="text-xs text-[#94A3B8] line-clamp-2 leading-relaxed mb-3">
                      {loc.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 mb-3">
                      {loc.available_modes.map((m, mi) => (
                        <span
                          key={mi}
                          className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#070D19] border border-slate-800 text-[#F1F5F9] capitalize"
                        >
                          <ModeIcon mode={m} className="w-3.5 h-3.5" />
                          <span>{m}</span>
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
                      <span className="text-[11px] text-[#64748B] flex items-center gap-1">
                        <Accessibility className="w-3.5 h-3.5" />
                        {loc.accessibility.wheelchair_accessible ? 'Wheelchair Accessible' : 'Standard'}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRoute(hubToPlacePoint(loc), defaultSectorV());
                        }}
                        className="text-[11px] font-bold text-[#06D6C8] hover:underline"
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

        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-20">
          <MapComponent
            allLocations={filteredLocations}
            origin={activeLocation}
            height="440px"
            onSelectLocation={(loc) => setActiveLocation(loc)}
          />

          {activeLocation && (
            <div className="p-5 rounded-2xl bg-[#0D1627] border border-slate-800 shadow-md space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="text-base font-bold text-[#F1F5F9] truncate">
                    {activeLocation.name}
                  </h4>
                  <div className="text-xs text-[#64748B]">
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
                  className="px-4 py-2 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] text-xs font-extrabold transition-all flex items-center gap-1.5"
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
