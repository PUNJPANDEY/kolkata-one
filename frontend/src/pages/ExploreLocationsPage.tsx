import React, { useState } from 'react';
import { 
  Search, 
  MapPin, 
  Train, 
  Bus, 
  Ship, 
  Zap, 
  Footprints, 
  Accessibility, 
  ChevronRight, 
  ArrowRight,
  Filter
} from 'lucide-react';
import { LocationItem } from '../types';
import { MapComponent } from '../components/MapComponent';

interface ExploreLocationsPageProps {
  locations: LocationItem[];
  onSelectRoute: (origId: string, destId: string) => void;
}

export const ExploreLocationsPage: React.FC<ExploreLocationsPageProps> = ({
  locations,
  onSelectRoute
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState('All');
  const [selectedMode, setSelectedMode] = useState('All');
  const [activeLocation, setActiveLocation] = useState<LocationItem | null>(locations[0] || null);

  const zones = ['All', 'Howrah', 'Central Kolkata', 'Salt Lake', 'Riverfront', 'North Kolkata', 'South Kolkata'];
  const modes = ['All', 'metro', 'bus', 'ferry', 'train', 'tram', 'auto'];

  const filteredLocations = locations.filter((loc) => {
    const matchesSearch = 
      loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.nearby_landmarks.some(l => l.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesZone = selectedZone === 'All' || loc.zone.toLowerCase() === selectedZone.toLowerCase();
    const matchesMode = selectedMode === 'All' || loc.available_modes.includes(selectedMode.toLowerCase());

    return matchesSearch && matchesZone && matchesMode;
  });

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

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#102A43]">
            Kolkata Transit Network Explorer
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Browse verified stations, multimodal interchanges, river ghats and feeder stops across the Kolkata metropolitan area.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            placeholder="Search by station name, landmark (e.g. Writers' Building, EM Bypass, Howrah Bridge)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs sm:text-sm pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#16B8A6]/30 transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          
          {/* Zone filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="font-bold text-slate-400 uppercase text-[10px] shrink-0 mr-1">Zone:</span>
            {zones.map((z) => (
              <button
                key={z}
                onClick={() => setSelectedZone(z)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedZone === z
                    ? 'bg-[#102A43] text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {z}
              </button>
            ))}
          </div>

          {/* Mode filter */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-bold text-slate-400 uppercase text-[10px]">Mode:</span>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="text-xs font-semibold px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-hidden"
            >
              {modes.map(m => (
                <option key={m} value={m} className="capitalize">{m === 'All' ? 'All Modes' : m}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* Grid: Locations Directory & Interactive Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left List */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 px-1">
            <span>Showing {filteredLocations.length} locations</span>
            <span>Click to locate on map</span>
          </div>

          <div className="space-y-3 max-h-[750px] overflow-y-auto pr-1">
            {filteredLocations.map((loc) => {
              const isSelected = activeLocation?.id === loc.id;
              return (
                <div
                  key={loc.id}
                  onClick={() => setActiveLocation(loc)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-white border-[#16B8A6] shadow-md ring-2 ring-[#16B8A6]/20' 
                      : 'bg-white hover:bg-slate-50/80 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#16B8A6] block">
                        {loc.zone} • {loc.category.replace('_', ' ')}
                      </span>
                      <h4 className="text-sm font-bold text-[#102A43] mt-0.5">
                        {loc.name}
                      </h4>
                    </div>

                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {loc.data_status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                    {loc.description}
                  </p>

                  {/* Mode Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    {loc.available_modes.map((m, mi) => (
                      <span
                        key={mi}
                        className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 capitalize"
                      >
                        {getModeIcon(m)}
                        <span>{m}</span>
                      </span>
                    ))}
                  </div>

                  {/* Actions & Accessibility */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Accessibility className="w-3.5 h-3.5 text-slate-400" />
                      {loc.accessibility.wheelchair_accessible ? 'Wheelchair Accessible' : 'Standard'}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRoute(loc.id, 'sector_v_metro');
                        }}
                        className="text-[11px] font-bold text-[#16B8A6] hover:underline"
                      >
                        To Sector V →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Map & Active Location Preview */}
        <div className="lg:col-span-6 space-y-4 sticky top-20">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Spatial Distribution View</span>
            {activeLocation && (
              <span className="text-slate-900 font-bold truncate max-w-[220px]">
                Active: {activeLocation.name}
              </span>
            )}
          </div>

          <MapComponent
            allLocations={filteredLocations}
            origin={activeLocation}
            height="460px"
            onSelectLocation={(loc) => setActiveLocation(loc)}
          />

          {/* Active Station Deep Dive Box */}
          {activeLocation && (
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-[#102A43]">
                    {activeLocation.name}
                  </h4>
                  <div className="text-xs text-slate-400">
                    Lat: {activeLocation.coordinates.lat.toFixed(4)}, Lng: {activeLocation.coordinates.lng.toFixed(4)}
                  </div>
                </div>

                <button
                  onClick={() => onSelectRoute(activeLocation.id, 'sector_v_metro')}
                  className="px-4 py-2 rounded-xl bg-[#16B8A6] hover:bg-[#0D9488] text-white text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <span>Route From Here</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Surrounding stops */}
              {activeLocation.surrounding_stops && activeLocation.surrounding_stops.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Surrounding Transit Stops ({activeLocation.surrounding_stops.length}):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {activeLocation.surrounding_stops.map((st) => (
                      <div key={st.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="font-semibold text-slate-800 text-[11px]">{st.name}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {st.distance_meters}m • {st.walking_min}m walk • {st.mode}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
