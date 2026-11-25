import React, { useState, useEffect } from 'react';
import { Bookmark, Trash2, ArrowRight, Navigation, PlusCircle, MapPin } from 'lucide-react';
import { LocationItem, PlacePoint } from '../types';
import { LocationSearchInput } from '../components/LocationSearchInput';
import { hubToPlacePoint } from '../services/locationService';

interface MyJourneysPageProps {
  onPlanRoute: (origin: PlacePoint, destination: PlacePoint) => void;
  locations: LocationItem[];
}

interface SavedRoute {
  id: string;
  name: string;
  origin: PlacePoint;
  destination: PlacePoint;
  note: string;
  preferredMode: string;
}

export const MyJourneysPage: React.FC<MyJourneysPageProps> = ({
  onPlanRoute,
  locations,
}) => {
  const getHubPoint = (
    id: string,
    fallbackName: string,
    lat: number,
    lng: number,
    zone: string
  ): PlacePoint => {
    const found = locations.find((l) => l.id === id);
    if (found) return hubToPlacePoint(found);
    return {
      id,
      name: fallbackName,
      coordinates: { lat, lng },
      zone,
      source: 'verified_hub',
    };
  };

  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>(() => {
    const local = localStorage.getItem('kolkata_one_v2_saved_routes');
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // Ignore malformed cache
      }
    }
    return [
      {
        id: '1',
        name: 'Office Commute (Howrah to Sector V)',
        origin: getHubPoint('howrah_station', 'Howrah Railway Station', 22.583, 88.3426, 'Howrah'),
        destination: getHubPoint('sector_v_metro', 'Salt Lake Sector V Metro Station', 22.5802, 88.4332, 'Salt Lake'),
        note: 'Direct Green Line underwater metro bypassing surface bridge rush.',
        preferredMode: 'Metro',
      },
      {
        id: '2',
        name: 'River Crossing to BBD Bagh',
        origin: getHubPoint('howrah_ghat', 'Howrah Ferry Ghat', 22.5842, 88.3468, 'Riverfront'),
        destination: getHubPoint('mahakaran_metro', 'Mahakaran Metro Station (BBD Bagh)', 22.5714, 88.3498, 'Central Kolkata'),
        note: 'Hooghly ferry across to Fairlie Ghat + short walk.',
        preferredMode: 'Ferry',
      },
      {
        id: '3',
        name: 'Shyambazar to Techno India University',
        origin: {
          id: 'saved_shyambazar',
          name: 'Shyambazar, Kolkata',
          subtitle: 'North Kolkata',
          coordinates: { lat: 22.6012, lng: 88.3736 },
          zone: 'North Kolkata',
          source: 'geocoded',
        },
        destination: {
          id: 'saved_tiu',
          name: 'Techno India University, Sector V',
          subtitle: 'Salt Lake Sector V',
          coordinates: { lat: 22.5757, lng: 88.4274 },
          zone: 'Salt Lake',
          source: 'geocoded',
        },
        note: 'Dynamic non-hub origin/destination commute across North Kolkata & Salt Lake.',
        preferredMode: 'Multimodal',
      },
    ];
  });

  const [newOrig, setNewOrig] = useState<PlacePoint | null>(null);
  const [newDest, setNewDest] = useState<PlacePoint | null>(null);
  const [newName, setNewName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    localStorage.setItem('kolkata_one_v2_saved_routes', JSON.stringify(savedRoutes));
  }, [savedRoutes]);

  const handleAdd = () => {
    if (!newName.trim() || !newOrig || !newDest) {
      setFormError('Please enter a label and select both Origin and Destination in Kolkata.');
      return;
    }
    const item: SavedRoute = {
      id: Date.now().toString(),
      name: newName.trim(),
      origin: newOrig,
      destination: newDest,
      note: 'Custom saved Kolkata commute',
      preferredMode: 'Multimodal',
    };
    setSavedRoutes([item, ...savedRoutes]);
    setNewName('');
    setNewOrig(null);
    setNewDest(null);
    setFormError(null);
    setIsAdding(false);
  };

  const handleDelete = (id: string) => {
    setSavedRoutes(savedRoutes.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-6 pb-12 k1-animate-page">
      <div className="bg-[#0D1627] rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#131F35] text-[#06D6C8] text-xs font-semibold border border-slate-700 mb-2">
            <Bookmark className="w-3.5 h-3.5" />
            <span>COMMUTER BOOKMARKS</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F1F5F9]">
            Saved Kolkata Commutes
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            Bookmark any custom Kolkata address-to-address route for instant fare & feasibility checks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding(!isAdding)}
          className="px-4 py-2.5 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] text-xs font-extrabold transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{isAdding ? 'Cancel' : 'Bookmark New Route'}</span>
        </button>
      </div>

      {isAdding && (
        <div className="bg-[#0D1627] rounded-2xl p-5 border border-[#06D6C8]/35 shadow-lg space-y-4 k1-animate-modal">
          <h3 className="text-sm font-bold text-[#F1F5F9]">Save a Custom Kolkata Route</h3>

          <div>
            <label className="block text-[11px] font-bold text-[#94A3B8] uppercase mb-1">
              Route Label
            </label>
            <input
              type="text"
              placeholder="e.g. Morning University Commute"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl border border-slate-700 bg-[#070D19] text-[#F1F5F9] placeholder-[#64748B] focus:bg-[#131F35] focus:outline-none focus:ring-2 focus:ring-[#06D6C8]/30"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <LocationSearchInput
              label="Origin (Kolkata)"
              placeholder="Search any Kolkata starting address..."
              value={newOrig}
              onChange={setNewOrig}
              variant="origin"
            />
            <LocationSearchInput
              label="Destination (Kolkata)"
              placeholder="Search any Kolkata destination..."
              value={newDest}
              onChange={setNewDest}
              variant="destination"
            />
          </div>

          {formError && <div className="text-xs text-rose-400 font-semibold">{formError}</div>}

          <button
            type="button"
            onClick={handleAdd}
            className="px-5 py-2.5 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] text-xs font-extrabold"
          >
            Save Route Bookmark
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {savedRoutes.map((route) => (
          <div
            key={route.id}
            className="p-5 rounded-2xl bg-[#0D1627] border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between k1-animate-card"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#06D6C8]/15 text-[#06D6C8] border border-[#06D6C8]/30">
                  {route.preferredMode}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(route.id)}
                  title="Remove Bookmark"
                  aria-label="Remove Bookmark"
                  className="p-1.5 rounded-md text-[#64748B] hover:text-[#E14D43] hover:bg-[#E14D43]/15 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <h4 className="text-sm font-bold text-[#F1F5F9] mb-2">{route.name}</h4>

              <div className="space-y-1.5 text-xs text-[#94A3B8] bg-[#070D19] p-2.5 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <MapPin className="w-3 h-3 text-[#06D6C8] shrink-0" />
                  <span className="truncate">{route.origin.name}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <Navigation className="w-3 h-3 text-[#E14D43] shrink-0" />
                  <span className="truncate">{route.destination.name}</span>
                </div>
              </div>

              {route.note && (
                <p className="text-[11px] text-[#64748B] mt-2 italic">"{route.note}"</p>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-end">
              <button
                type="button"
                onClick={() => onPlanRoute(route.origin, route.destination)}
                className="px-4 py-2 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] text-xs font-extrabold transition-all flex items-center gap-1.5"
              >
                <span>Plan & Compare</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
