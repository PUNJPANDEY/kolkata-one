import React, { useState, useEffect } from 'react';
import { Bookmark, Trash2, ArrowRight, Navigation, PlusCircle, MapPin, Clock, RotateCcw } from 'lucide-react';
import { LocationItem, PlacePoint } from '../types';
import { LocationSearchInput } from '../components/LocationSearchInput';
import { hubToPlacePoint } from '../services/locationService';
import { useKolkataTheme } from '../context/themeCore';
import {
  getRecentJourneys,
  removeRecentJourney,
  RecentJourneyItem,
} from '../services/savedJourneysService';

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
  const { simpleMode } = useKolkataTheme();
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
  const [recentTrips, setRecentTrips] = useState<RecentJourneyItem[]>(() => getRecentJourneys());

  useEffect(() => {
    localStorage.setItem('kolkata_one_v2_saved_routes', JSON.stringify(savedRoutes));
  }, [savedRoutes]);

  const handleDeleteRecent = (id: string) => {
    removeRecentJourney(id);
    setRecentTrips(getRecentJourneys());
  };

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
      <div
        className="rounded-3xl p-6 sm:p-8 border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div>
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border mb-2"
            style={{
              backgroundColor: 'var(--k1-primary-soft)',
              borderColor: 'var(--k1-border-strong)',
              color: 'var(--k1-primary)',
            }}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>COMMUTER BOOKMARKS</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--k1-text-primary)' }}>
            {simpleMode ? 'My Saved Journeys' : 'Saved Kolkata Commutes'}
          </h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--k1-text-secondary)' }}>
            {simpleMode
              ? 'Your saved trips are kept here so you can check travel choices and prices with one tap.'
              : 'Bookmark any custom Kolkata address-to-address route for instant fare & feasibility checks.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding(!isAdding)}
          className="px-4 py-2.5 rounded-xl text-white text-xs font-extrabold transition-all flex items-center gap-2 self-start sm:self-auto"
          style={{ backgroundColor: 'var(--k1-primary)' }}
        >
          <PlusCircle className="w-4 h-4" />
          <span>{isAdding ? 'Cancel' : 'Bookmark New Route'}</span>
        </button>
      </div>

      {isAdding && (
        <div
          className="relative z-30 rounded-2xl p-5 border space-y-4 k1-animate-modal"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border-strong)',
            boxShadow: 'var(--k1-shadow-card)',
          }}
        >
          <h3 className="text-sm font-bold" style={{ color: 'var(--k1-text-primary)' }}>
            Save a Custom Kolkata Route
          </h3>

          <div>
            <label
              className="block text-[11px] font-bold uppercase mb-1"
              style={{ color: 'var(--k1-text-secondary)' }}
            >
              Route Label
            </label>
            <input
              type="text"
              placeholder="e.g. Morning University Commute"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl border focus:outline-none"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-primary)',
              }}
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

          {formError && (
            <div className="text-xs font-semibold" style={{ color: 'var(--k1-primary)' }}>
              {formError}
            </div>
          )}

          <button
            type="button"
            onClick={handleAdd}
            className="px-5 py-2.5 rounded-xl text-white text-xs font-extrabold"
            style={{ backgroundColor: 'var(--k1-primary)' }}
          >
            Save Route Bookmark
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {savedRoutes.map((route) => (
          <div
            key={route.id}
            className="p-5 rounded-2xl border transition-all flex flex-col justify-between k1-animate-card"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
              boxShadow: 'var(--k1-shadow-card)',
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md border"
                  style={{
                    backgroundColor: 'var(--k1-primary-soft)',
                    borderColor: 'var(--k1-border-strong)',
                    color: 'var(--k1-primary)',
                  }}
                >
                  {route.preferredMode}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(route.id)}
                  title="Remove Bookmark"
                  aria-label="Remove Bookmark"
                  className="p-1.5 rounded-md transition-colors"
                  style={{ color: 'var(--k1-text-muted)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <h4 className="text-sm font-bold mb-2" style={{ color: 'var(--k1-text-primary)' }}>
                {route.name}
              </h4>

              <div
                className="space-y-1.5 text-xs p-2.5 rounded-xl border"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-text-secondary)',
                }}
              >
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <MapPin className="w-3 h-3 shrink-0" style={{ color: 'var(--k1-emerald)' }} />
                  <span className="truncate">{route.origin.name}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <Navigation className="w-3 h-3 shrink-0" style={{ color: 'var(--k1-primary)' }} />
                  <span className="truncate">{route.destination.name}</span>
                </div>
              </div>

              {route.note && (
                <p className="text-[11px] mt-2 italic" style={{ color: 'var(--k1-text-muted)' }}>
                  &ldquo;{route.note}&rdquo;
                </p>
              )}
            </div>

            <div
              className="mt-4 pt-3 border-t flex items-center justify-end"
              style={{ borderColor: 'var(--k1-border)' }}
            >
              <button
                type="button"
                onClick={() => onPlanRoute(route.origin, route.destination)}
                className="px-4 py-2 rounded-xl text-white text-xs font-extrabold transition-all flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--k1-primary)' }}
              >
                <span>Plan &amp; Compare</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Journey History (localStorage, no sign-in required) */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" style={{ color: 'var(--k1-primary)' }} />
            <h3 className="text-base sm:text-lg font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
              Recent Journeys
            </h3>
          </div>
          <span className="text-[11px]" style={{ color: 'var(--k1-text-muted)' }}>
            Stored locally on this device
          </span>
        </div>

        {recentTrips.length === 0 ? (
          <div
            className="p-5 rounded-2xl border text-xs"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            Recent trips you search in the Route Planner will appear here automatically for quick 1-tap reuse.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {recentTrips.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl border k1-glass-panel flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: 'var(--k1-bg-surface)',
                  borderColor: 'var(--k1-border)',
                  boxShadow: 'var(--k1-shadow-card)',
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--k1-bg-elevated)', color: 'var(--k1-text-secondary)' }}
                    >
                      Recent Trip
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecent(item.id)}
                      aria-label="Remove recent journey"
                      className="p-1 rounded-md cursor-pointer"
                      style={{ color: 'var(--k1-text-muted)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-xs font-bold truncate" style={{ color: 'var(--k1-text-primary)' }}>
                    {item.origin.name} → {item.destination.name}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--k1-text-muted)' }}>
                    Searched {new Date(item.searchedAt).toLocaleDateString()}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onPlanRoute(item.origin, item.destination)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: 'var(--k1-primary)' }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Repeat Journey</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
