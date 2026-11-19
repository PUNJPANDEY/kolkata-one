import React, { useState, useEffect } from 'react';
import { 
  ArrowUpDown, 
  Search, 
  MapPin, 
  Navigation, 
  Sparkles, 
  Clock, 
  Zap, 
  Filter, 
  Layers, 
  Compass, 
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { LocationItem, PlanJourneyResponse, JourneyOption } from '../types';
import { planJourneyApi } from '../services/api';
import { JourneyCard } from '../components/JourneyCard';
import { RecommendationBanner } from '../components/RecommendationBanner';
import { MapComponent } from '../components/MapComponent';
import { JourneyDetailsModal } from '../components/JourneyDetailsModal';
import { SurroundingStopsCard } from '../components/SurroundingStopsCard';

interface JourneyPlannerPageProps {
  allLocations: LocationItem[];
  initialOriginId?: string;
  initialDestinationId?: string;
}

export const JourneyPlannerPage: React.FC<JourneyPlannerPageProps> = ({
  allLocations,
  initialOriginId = 'howrah_station',
  initialDestinationId = 'sector_v_metro'
}) => {
  const [originId, setOriginId] = useState<string>(initialOriginId);
  const [destinationId, setDestinationId] = useState<string>(initialDestinationId);
  const [preference, setPreference] = useState<string>('Best Overall');
  const [departureTime, setDepartureTime] = useState<string>('09:00');
  const [loading, setLoading] = useState<boolean>(false);
  const [planResult, setPlanResult] = useState<PlanJourneyResponse | null>(null);
  const [selectedJourney, setSelectedJourney] = useState<JourneyOption | null>(null);
  const [activeModalJourney, setActiveModalJourney] = useState<JourneyOption | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const preferencesList = [
    { id: 'Best Overall', label: 'Best Overall', desc: 'Balanced JIS mix of time, cost & comfort' },
    { id: 'Fastest', label: 'Fastest', desc: '50% Time weight • Dedicated right-of-way' },
    { id: 'Cheapest', label: 'Cheapest', desc: '50% Fare weight • Budget commuter options' },
    { id: 'Fewest Transfers', label: 'Fewest Transfers', desc: '50% Transfers weight • Minimal vehicle shifts' },
    { id: 'Least Walking', label: 'Least Walking', desc: '50% Walk weight • Maximum pedestrian comfort' }
  ];

  // Run initial plan on mount or when initial props change
  useEffect(() => {
    handleSearchJourneys(originId, destinationId, preference);
  }, []);

  const handleSearchJourneys = async (orig: string, dest: string, pref: string) => {
    if (!orig || !dest) {
      setErrorMsg('Please select both Origin and Destination.');
      return;
    }
    if (orig === dest) {
      setErrorMsg('Origin and Destination cannot be identical. Please choose distinct locations.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const result = await planJourneyApi(orig, dest, pref);
      setPlanResult(result);
      if (result.options && result.options.length > 0) {
        setSelectedJourney(result.options[0]);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate journey alternatives.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    const prevOrig = originId;
    const prevDest = destinationId;
    setOriginId(prevDest);
    setDestinationId(prevOrig);
    handleSearchJourneys(prevDest, prevOrig, preference);
  };

  const handlePreferenceChange = (newPref: string) => {
    setPreference(newPref);
    handleSearchJourneys(originId, destinationId, newPref);
  };

  const originLocation = allLocations.find(l => l.id === originId) || planResult?.origin;
  const destinationLocation = allLocations.find(l => l.id === destinationId) || planResult?.destination;

  return (
    <div className="space-y-6 pb-12">
      
      {/* Search & Planner Control Bar */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#16B8A6]"></span>
              <h2 className="text-lg sm:text-xl font-bold text-[#102A43]">
                Multimodal Journey Planner
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Select origin and destination across Kolkata's network to generate and compare connected journeys.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500">Departure Time:</span>
            <input
              type="time"
              value={departureTime}
              onChange={(e) => setDepartureTime(e.target.value)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#16B8A6]/30"
            />
          </div>
        </div>

        {/* Origin / Destination Pickers + Swap */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-center">
          
          {/* Origin Picker */}
          <div className="lg:col-span-5 relative">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-teal-600" />
              Starting Location (Origin)
            </label>
            <select
              value={originId}
              onChange={(e) => setOriginId(e.target.value)}
              className="w-full text-xs sm:text-sm font-semibold px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-[#102A43] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#16B8A6]/40 transition-all"
            >
              {allLocations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.zone})
                </option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <div className="lg:col-span-1 flex justify-center py-1 lg:py-0 lg:pt-5">
            <button
              onClick={handleSwap}
              title="Swap Origin and Destination"
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-[#16B8A6] hover:text-white text-slate-600 transition-all shadow-2xs hover:rotate-180 duration-300"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>

          {/* Destination Picker */}
          <div className="lg:col-span-5 relative">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-rose-600" />
              Final Destination
            </label>
            <select
              value={destinationId}
              onChange={(e) => setDestinationId(e.target.value)}
              className="w-full text-xs sm:text-sm font-semibold px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-[#102A43] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#16B8A6]/40 transition-all"
            >
              {allLocations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.zone})
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Travel Preferences Tabs */}
        <div className="pt-2">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#16B8A6]" />
            Journey Intelligence Preference (JIS Weighting)
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {preferencesList.map((pref) => {
              const active = preference === pref.id;
              return (
                <button
                  key={pref.id}
                  onClick={() => handlePreferenceChange(pref.id)}
                  className={`px-3 py-2.5 rounded-xl text-left border transition-all ${
                    active
                      ? 'bg-[#102A43] text-white border-[#102A43] shadow-xs'
                      : 'bg-slate-50/80 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <div className="font-bold text-xs truncate flex items-center justify-between">
                    <span>{pref.label}</span>
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>}
                  </div>
                  <div className={`text-[10px] truncate mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {pref.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Button & Validation Alert */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          {errorMsg ? (
            <div className="text-xs font-semibold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200 w-full sm:w-auto">
              {errorMsg}
            </div>
          ) : (
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Multimodal graph routing active • 100% testable JIS formulas</span>
            </div>
          )}

          <button
            onClick={() => handleSearchJourneys(originId, destinationId, preference)}
            disabled={loading}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-[#16B8A6] to-[#0D9488] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#16B8A6]/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <RotateCcw className="w-4 h-4 animate-spin" />
                <span>Evaluating Transit Graph...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>FIND MY JOURNEY</span>
              </>
            )}
          </button>
        </div>

      </div>

      {/* Results Section */}
      {planResult && (
        <div className="space-y-6">
          
          {/* Top Recommendation Explanation Banner */}
          {planResult.options.length > 0 && (
            <RecommendationBanner
              recommendedOption={planResult.options[0]}
              preference={planResult.preference_applied}
            />
          )}

          {/* Interactive Map and Journey Alternatives Split View */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Column: Ranked Journey Alternatives */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#102A43]">
                    Ranked Journey Options ({planResult.options.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Click any option to inspect route trajectory on map
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md border border-teal-200">
                  Ranked by {preference}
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
                  />
                ))}
              </div>
            </div>

            {/* Right Column: Interactive Leaflet Map & Feeder Surroundings */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <h3 className="text-sm font-bold text-[#102A43]">
                    Interactive Kolkata Multimodal Map
                  </h3>
                </div>
                {selectedJourney && (
                  <span className="text-[11px] font-semibold text-slate-600 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                    Showing: <b className="text-slate-900">{selectedJourney.title}</b>
                  </span>
                )}
              </div>

              {/* Map */}
              <MapComponent
                origin={originLocation}
                destination={destinationLocation}
                allLocations={allLocations}
                selectedJourney={selectedJourney}
                height="450px"
              />

              {/* Origin and Destination Surrounding Feeder Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {originLocation && (
                  <SurroundingStopsCard
                    location={originLocation}
                    type="Origin"
                  />
                )}
                {destinationLocation && (
                  <SurroundingStopsCard
                    location={destinationLocation}
                    type="Destination"
                  />
                )}
              </div>

            </div>

          </div>

        </div>
      )}

      {/* Itinerary Details Modal */}
      {activeModalJourney && (
        <JourneyDetailsModal
          journey={activeModalJourney}
          onClose={() => setActiveModalJourney(null)}
          originFeeders={planResult?.nearby_origin_feeder}
          destinationFeeders={planResult?.nearby_destination_feeder}
        />
      )}

    </div>
  );
};
