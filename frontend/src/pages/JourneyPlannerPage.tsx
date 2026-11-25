import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowUpDown,
  Sparkles,
  Filter,
  ShieldCheck,
  RotateCcw,
  Navigation,
  SlidersHorizontal,
  Info,
} from 'lucide-react';
import {
  Coordinates,
  JourneyOption,
  LocationItem,
  PlacePoint,
  PlanJourneyResponse,
  TransitMode,
} from '../types';
import { LocationSearchInput } from '../components/LocationSearchInput';
import { JourneyCard } from '../components/JourneyCard';
import { RecommendationBanner } from '../components/RecommendationBanner';
import { FareComparisonPanel } from '../components/FareComparisonPanel';
import { MapComponent } from '../components/MapComponent';
import { JourneyDetailsModal } from '../components/JourneyDetailsModal';
import { SurroundingStopsCard } from '../components/SurroundingStopsCard';
import { FloatingNavigationHUD } from '../components/FloatingNavigationHUD';
import { isWithinKolkataBounds, reverseGeocodePoint } from '../services/locationService';
import { planDynamicJourney } from '../services/routingService';
import { ALL_TRANSIT_MODES } from '../services/transportModes';
import { ModeIcon } from '../components/ModeIcon';

interface JourneyPlannerPageProps {
  allLocations: LocationItem[];
  initialOrigin: PlacePoint;
  initialDestination: PlacePoint;
}

export const JourneyPlannerPage: React.FC<JourneyPlannerPageProps> = ({
  allLocations,
  initialOrigin,
  initialDestination,
}) => {
  const [originPlace, setOriginPlace] = useState<PlacePoint | null>(initialOrigin);
  const [destPlace, setDestPlace] = useState<PlacePoint | null>(initialDestination);
  const [preference, setPreference] = useState<string>('Best Overall');
  const [departureTime, setDepartureTime] = useState<string>('09:00');
  const [selectedModes, setSelectedModes] = useState<TransitMode[]>([]);
  const [showModeLegend, setShowModeLegend] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [planResult, setPlanResult] = useState<PlanJourneyResponse | null>(null);
  const [selectedJourney, setSelectedJourney] = useState<JourneyOption | null>(null);
  const [activeModalJourney, setActiveModalJourney] = useState<JourneyOption | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pickTarget, setPickTarget] = useState<'origin' | 'destination' | null>(null);
  const [navigatingJourney, setNavigatingJourney] = useState<JourneyOption | null>(null);
  const [activeNavPosition, setActiveNavPosition] = useState<Coordinates | null>(null);

  const preferencesList = [
    { id: 'Best Overall', label: 'Best Overall', desc: 'Balanced time, fare & shifts' },
    { id: 'Fastest', label: 'Fastest', desc: '50% Time weight • Speed first' },
    { id: 'Cheapest', label: 'Cheapest', desc: '50% Fare weight • Lowest ₹' },
    { id: 'Fewest Transfers', label: 'Fewest Transfers', desc: 'Minimal mode switches' },
    { id: 'Least Walking', label: 'Least Walking', desc: 'Minimal walk distance' },
  ];

  const executePlan = useCallback(
    async (
      orig: PlacePoint | null,
      dest: PlacePoint | null,
      pref: string,
      modes: TransitMode[]
    ) => {
      if (!orig || !dest) {
        setErrorMsg('Please select or search both a Starting Location and Destination in Kolkata.');
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      setNavigatingJourney(null);
      setPlanResult(null);
      setSelectedJourney(null);

      try {
        const result = await planDynamicJourney(
          orig,
          dest,
          pref,
          modes.length > 0 ? modes : undefined
        );
        setPlanResult(result);
        if (result.options && result.options.length > 0) {
          setSelectedJourney(result.options[0]);
        }
      } catch (err: any) {
        setPlanResult(null);
        setSelectedJourney(null);
        setErrorMsg(err?.message || 'Unable to compute route between these Kolkata locations.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    planDynamicJourney(initialOrigin, initialDestination, 'Best Overall')
      .then((result) => {
        if (!active) return;
        setPlanResult(result);
        setSelectedJourney(result.options?.[0] || null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err?.message || 'Unable to compute route.');
      });
    return () => {
      active = false;
    };
  }, [initialOrigin, initialDestination]);

  const handleSwap = () => {
    const nextOrig = destPlace;
    const nextDest = originPlace;
    setOriginPlace(nextOrig);
    setDestPlace(nextDest);
    if (nextOrig && nextDest) {
      executePlan(nextOrig, nextDest, preference, selectedModes);
    }
  };

  const handlePreferenceChange = (newPref: string) => {
    setPreference(newPref);
    if (originPlace && destPlace) {
      executePlan(originPlace, destPlace, newPref, selectedModes);
    }
  };

  const toggleModeFilter = (mode: TransitMode) => {
    const nextModes = selectedModes.includes(mode)
      ? selectedModes.filter((m) => m !== mode)
      : [...selectedModes, mode];
    setSelectedModes(nextModes);
    if (originPlace && destPlace) {
      executePlan(originPlace, destPlace, preference, nextModes);
    }
  };

  const handleMapPick = async (coords: Coordinates) => {
    const target = pickTarget;
    if (!target) return;
    setPickTarget(null);
    if (!isWithinKolkataBounds(coords)) {
      setErrorMsg(
        'Selected map point is outside Kolkata One’s Kolkata & Howrah service area. Please tap inside Kolkata.'
      );
      return;
    }
    const picked = await reverseGeocodePoint(coords, 'map_pick');
    if (target === 'origin') {
      setOriginPlace(picked);
      if (destPlace) executePlan(picked, destPlace, preference, selectedModes);
    } else {
      setDestPlace(picked);
      if (originPlace) executePlan(originPlace, picked, preference, selectedModes);
    }
  };

  const applySamplePair = (orig: PlacePoint, dest: PlacePoint) => {
    setOriginPlace(orig);
    setDestPlace(dest);
    executePlan(orig, dest, preference, selectedModes);
  };

  const makeFallbackMapItem = (p: PlacePoint | null): LocationItem | null =>
    p
      ? {
          id: p.id,
          name: p.name,
          category: 'custom_point',
          coordinates: p.coordinates,
          zone: p.zone,
          description: p.subtitle || p.name,
          available_modes: [],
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
          data_status: p.source === 'verified_hub' ? 'VERIFIED' : 'ESTIMATED',
        }
      : null;

  const mapOriginItem = planResult?.origin || makeFallbackMapItem(originPlace);
  const mapDestItem = planResult?.destination || makeFallbackMapItem(destPlace);

  return (
    <div className="space-y-6 pb-28 sm:pb-24 k1-animate-page">
      {/* Control Panel */}
      <div className="bg-[#0D1627] rounded-3xl p-4 sm:p-6 border border-slate-800 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#06D6C8]" />
              <h2 className="text-lg sm:text-xl font-bold text-[#F1F5F9]">
                Kolkata Dynamic Journey & Fare Planner
              </h2>
            </div>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Enter any Kolkata neighbourhood, street, landmark, or coordinates — compare official fares and mode feasibility.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-[#94A3B8]">Departure:</span>
            <input
              type="time"
              value={departureTime}
              onChange={(e) => setDepartureTime(e.target.value)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-700 bg-[#131F35] text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#06D6C8]/30"
            />
          </div>
        </div>

        {/* Origin & Destination */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-start">
          <div className="lg:col-span-5">
            <LocationSearchInput
              label="Starting Location (Kolkata)"
              placeholder="e.g. Shyambazar, Behala, Howrah Station, or 22.57, 88.36"
              value={originPlace}
              onChange={setOriginPlace}
              variant="origin"
              isPickingOnMap={pickTarget === 'origin'}
              onToggleMapPick={() =>
                setPickTarget((prev) => (prev === 'origin' ? null : 'origin'))
              }
            />
          </div>

          <div className="lg:col-span-1 flex justify-center lg:pt-7">
            <button
              type="button"
              onClick={handleSwap}
              title="Swap Origin and Destination"
              aria-label="Swap Origin and Destination"
              className="p-2.5 rounded-xl bg-[#131F35] border border-slate-700 hover:border-[#06D6C8] hover:text-[#06D6C8] text-[#94A3B8] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-5">
            <LocationSearchInput
              label="Final Destination (Kolkata)"
              placeholder="e.g. Techno India University, Garia, Victoria Memorial..."
              value={destPlace}
              onChange={setDestPlace}
              variant="destination"
              isPickingOnMap={pickTarget === 'destination'}
              onToggleMapPick={() =>
                setPickTarget((prev) => (prev === 'destination' ? null : 'destination'))
              }
            />
          </div>
        </div>

        {/* Quick Kolkata Examples */}
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-[#64748B] uppercase tracking-wider">
            Kolkata Test Routes:
          </span>
          <button
            type="button"
            onClick={() =>
              applySamplePair(
                {
                  id: 'ex_shyambazar',
                  name: 'Shyambazar, Kolkata',
                  subtitle: 'North Kolkata Five-Point Crossing',
                  coordinates: { lat: 22.6012, lng: 88.3736 },
                  zone: 'North Kolkata',
                  source: 'geocoded',
                },
                {
                  id: 'ex_victoria',
                  name: 'Victoria Memorial, Kolkata',
                  subtitle: 'Maidan & Queen’s Way',
                  coordinates: { lat: 22.5448, lng: 88.3426 },
                  zone: 'Central Kolkata',
                  source: 'geocoded',
                }
              )
            }
            className="px-2.5 py-1 rounded-lg bg-[#131F35] hover:border-[#06D6C8] border border-slate-700 text-[#94A3B8] hover:text-[#06D6C8] font-semibold transition-colors"
          >
            Shyambazar → Victoria Memorial
          </button>
          <button
            type="button"
            onClick={() =>
              applySamplePair(
                {
                  id: 'ex_behala',
                  name: 'Behala Chowrasta, Kolkata',
                  subtitle: 'Diamond Harbour Road, South-West Kolkata',
                  coordinates: { lat: 22.4958, lng: 88.3186 },
                  zone: 'South-West Kolkata',
                  source: 'geocoded',
                },
                {
                  id: 'ex_garia',
                  name: 'Garia More, Kolkata',
                  subtitle: 'South Kolkata Terminal Corridor',
                  coordinates: { lat: 22.4655, lng: 88.3932 },
                  zone: 'South Kolkata',
                  source: 'geocoded',
                }
              )
            }
            className="px-2.5 py-1 rounded-lg bg-[#131F35] hover:border-[#F59E0B] border border-slate-700 text-[#94A3B8] hover:text-[#F59E0B] font-semibold transition-colors"
          >
            Behala → Garia (Cab/Bus Feasibility Test)
          </button>
          <button
            type="button"
            onClick={() =>
              applySamplePair(
                {
                  id: 'ex_newtown',
                  name: 'New Town Bus Stand, Kolkata',
                  subtitle: 'Action Area I, New Town',
                  coordinates: { lat: 22.5819, lng: 88.4593 },
                  zone: 'New Town',
                  source: 'geocoded',
                },
                {
                  id: 'howrah_station',
                  name: 'Howrah Railway Station',
                  subtitle: 'Howrah • Verified Transit Hub',
                  coordinates: { lat: 22.583, lng: 88.3426 },
                  zone: 'Howrah',
                  source: 'verified_hub',
                }
              )
            }
            className="px-2.5 py-1 rounded-lg bg-[#131F35] hover:border-[#06D6C8] border border-slate-700 text-[#94A3B8] hover:text-[#06D6C8] font-semibold transition-colors"
          >
            New Town → Howrah Station
          </button>
        </div>

        {/* Transport Mode Filter */}
        <div className="pt-2 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#06D6C8]" />
              <span>Filter Transport Modes</span>
              {selectedModes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModes([]);
                    if (originPlace && destPlace) {
                      executePlan(originPlace, destPlace, preference, []);
                    }
                  }}
                  className="ml-1 text-[10px] text-[#06D6C8] underline normal-case"
                >
                  Clear filter
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowModeLegend((v) => !v)}
              className="text-[11px] font-semibold text-[#94A3B8] hover:text-[#06D6C8] flex items-center gap-1"
            >
              <Info className="w-3.5 h-3.5" />
              <span>Pricing Sources</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {ALL_TRANSIT_MODES.map((m) => {
              const active = selectedModes.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleModeFilter(m.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap flex items-center gap-1.5 transition-all ${
                    active
                      ? 'bg-[#06D6C8] text-[#070D19] border-[#06D6C8]'
                      : 'bg-[#131F35] hover:border-slate-500 text-[#F1F5F9] border-slate-700'
                  }`}
                >
                  <ModeIcon mode={m.id} className="w-3.5 h-3.5" />
                  <span>{m.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {showModeLegend && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 p-3 rounded-2xl bg-[#070D19] border border-slate-800 text-[11px]">
              {ALL_TRANSIT_MODES.map((m) => (
                <div key={m.id} className="flex items-start gap-2">
                  <ModeIcon mode={m.id} className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[#F1F5F9]">{m.label}</span>
                    <span className="block text-[10px] text-[#94A3B8] leading-tight">
                      {m.statusNote}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* JIS Preference Tabs */}
        <div>
          <div className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#06D6C8]" />
            <span>Journey Intelligence Preference (JIS Weighting)</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {preferencesList.map((pref) => {
              const active = preference === pref.id;
              return (
                <button
                  key={pref.id}
                  type="button"
                  onClick={() => handlePreferenceChange(pref.id)}
                  className={`px-3 py-2.5 rounded-xl text-left border transition-all ${
                    active
                      ? 'bg-[#06D6C8] text-[#070D19] border-[#06D6C8] shadow-md shadow-[#06D6C8]/15'
                      : 'bg-[#131F35] hover:border-slate-600 text-[#F1F5F9] border-slate-800'
                  }`}
                >
                  <div className="font-bold text-xs truncate flex items-center justify-between">
                    <span>{pref.label}</span>
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-[#070D19]" />}
                  </div>
                  <div
                    className={`text-[10px] truncate mt-0.5 ${
                      active ? 'text-[#070D19]/80 font-medium' : 'text-[#94A3B8]'
                    }`}
                  >
                    {pref.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit / Validation Row */}
        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {errorMsg ? (
            <div className="text-xs font-semibold text-rose-200 bg-[#E14D43]/15 px-3.5 py-2.5 rounded-xl border border-[#E14D43]/40 flex-1">
              {errorMsg}
            </div>
          ) : (
            <div className="text-xs text-[#94A3B8] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>
                Official Metro/Ferry/Rail slabs + OSRM road geometry + mode feasibility active
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => executePlan(originPlace, destPlace, preference, selectedModes)}
            disabled={loading}
            className="px-6 py-3 rounded-xl bg-[#06D6C8] hover:bg-[#00B8AC] disabled:opacity-60 text-[#070D19] font-extrabold text-xs sm:text-sm shadow-md shadow-[#06D6C8]/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 min-h-[44px] shrink-0"
          >
            {loading ? (
              <>
                <RotateCcw className="w-4 h-4 animate-spin" />
                <span>Evaluating Routes & Fares...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>FIND ROUTES</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
          <div className="lg:col-span-5 space-y-3">
            <div className="h-44 rounded-2xl bg-[#0D1627] border border-slate-800" />
            <div className="h-44 rounded-2xl bg-[#0D1627] border border-slate-800" />
          </div>
          <div className="lg:col-span-7 h-[440px] rounded-2xl bg-[#0D1627] border border-slate-800" />
        </div>
      )}

      {/* Results & Comparison */}
      {!loading && (
        <div className="space-y-6">
          {planResult && planResult.options.length > 0 && (
            <RecommendationBanner
              recommendedOption={planResult.options[0]}
              preference={planResult.preference_applied}
              onStartNavigation={() => {
                setSelectedJourney(planResult.options[0]);
                setNavigatingJourney(planResult.options[0]);
              }}
            />
          )}

          {/* Full 8-Mode Feasibility & Fare Comparison Matrix */}
          {planResult?.mode_feasibility && planResult.mode_feasibility.length > 0 && (
            <FareComparisonPanel
              feasibility={planResult.mode_feasibility}
              onFilterMode={(m) => toggleModeFilter(m as TransitMode)}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {planResult && planResult.options.length > 0 && (
              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#F1F5F9]">
                      Ranked Routes ({planResult.options.length})
                    </h3>
                    <p className="text-[11px] text-[#94A3B8]">
                      Select to inspect polyline or launch live HUD
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-[#06D6C8] bg-[#06D6C8]/15 px-2.5 py-1 rounded-md border border-[#06D6C8]/30 shrink-0">
                    {preference}
                  </span>
                </div>

                <div className="space-y-3">
                  {planResult.options.map((opt) => (
                    <JourneyCard
                      key={opt.route_id}
                      journey={opt}
                      isSelected={selectedJourney?.route_id === opt.route_id}
                      onSelect={() => setSelectedJourney(opt)}
                      onViewDetails={() => setActiveModalJourney(opt)}
                      onStartNavigation={() => {
                        setSelectedJourney(opt);
                        setNavigatingJourney(opt);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div
              className={`${
                planResult && planResult.options.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
              } space-y-4`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                  <h3 className="text-sm font-bold text-[#F1F5F9]">
                    Interactive Kolkata Mobility Map
                  </h3>
                </div>

                {selectedJourney && !navigatingJourney && (
                  <button
                    type="button"
                    onClick={() => setNavigatingJourney(selectedJourney)}
                    className="px-3 py-1.5 rounded-lg bg-[#06D6C8] hover:bg-[#00B8AC] text-[#070D19] text-[11px] font-extrabold flex items-center gap-1.5"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Navigate Selected</span>
                  </button>
                )}
              </div>

              <MapComponent
                origin={mapOriginItem}
                destination={mapDestItem}
                allLocations={allLocations}
                selectedJourney={selectedJourney}
                activeNavPosition={activeNavPosition}
                pickTarget={pickTarget}
                onMapPick={handleMapPick}
                height="440px"
              />

              {planResult && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SurroundingStopsCard location={planResult.origin} type="Origin" />
                  <SurroundingStopsCard location={planResult.destination} type="Destination" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeModalJourney && (
        <JourneyDetailsModal
          journey={activeModalJourney}
          onClose={() => setActiveModalJourney(null)}
          onStartNavigation={() => {
            setSelectedJourney(activeModalJourney);
            setNavigatingJourney(activeModalJourney);
          }}
          originFeeders={planResult?.nearby_origin_feeder}
          destinationFeeders={planResult?.nearby_destination_feeder}
        />
      )}

      {navigatingJourney && (
        <FloatingNavigationHUD
          key={navigatingJourney.route_id}
          journey={navigatingJourney}
          destinationName={destPlace?.name || planResult?.destination?.name || 'Destination'}
          onStopNavigation={() => setNavigatingJourney(null)}
          onActivePositionChange={setActiveNavPosition}
        />
      )}
    </div>
  );
};
