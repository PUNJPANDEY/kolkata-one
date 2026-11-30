import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowUpDown,
  Search,
  Filter,
  ShieldCheck,
  RotateCcw,
  Navigation,
  SlidersHorizontal,
  Info,
  Star,
  Coins,
  Clock,
  Ban,
  Map as MapIcon,
  Radio,
  IndianRupee,
  Route,
  ChevronDown,
  ChevronUp,
  Bookmark,
  MessageSquareWarning,
  CheckCircle2,
} from 'lucide-react';
import {
  Coordinates,
  JourneyOption,
  LocationItem,
  ModeFeasibilityItem,
  PlacePoint,
  PlanJourneyResponse,
  TransitMode,
} from '../types';
import { LocationSearchInput } from '../components/LocationSearchInput';
import { JourneyCard } from '../components/JourneyCard';
import { RecommendationBanner } from '../components/RecommendationBanner';
import { FareComparisonPanel } from '../components/FareComparisonPanel';
import { MapComponent } from '../components/MapComponent';
import { MapErrorBoundary } from '../components/MapErrorBoundary';
import { JourneyDetailsModal } from '../components/JourneyDetailsModal';
import { SurroundingStopsCard } from '../components/SurroundingStopsCard';
import { FloatingNavigationHUD } from '../components/FloatingNavigationHUD';
import { StatusBulletin } from '../components/StatusBulletin';
import { KolkataHeroSkyline } from '../components/KolkataHeroSkyline';
import { ReportIssueModal } from '../components/ReportIssueModal';
import { isWithinKolkataBounds, reverseGeocodePoint } from '../services/locationService';
import { planDynamicJourney } from '../services/routingService';
import { getRecentJourneys, recordRecentJourney, RecentJourneyItem } from '../services/savedJourneysService';
import { tr } from '../services/i18n';
import { ALL_TRANSIT_MODES } from '../services/transportModes';
import { ModeIcon } from '../components/ModeIcon';
import { SimpleJourneyResults } from '../components/SimpleJourneyResults';
import { useKolkataTheme } from '../context/themeCore';

interface JourneyPlannerPageProps {
  allLocations: LocationItem[];
  initialOrigin: PlacePoint;
  initialDestination: PlacePoint;
  showHero?: boolean;
  onNavigationActiveChange?: (active: boolean) => void;
}

type PlannerSubTab = 'plan' | 'status' | 'fares' | 'map';

export const JourneyPlannerPage: React.FC<JourneyPlannerPageProps> = ({
  allLocations,
  initialOrigin,
  initialDestination,
  showHero = true,
  onNavigationActiveChange,
}) => {
  const { simpleMode, isMidnight, language } = useKolkataTheme();
  const [originPlace, setOriginPlace] = useState<PlacePoint | null>(initialOrigin);
  const [destPlace, setDestPlace] = useState<PlacePoint | null>(initialDestination);
  const [preference, setPreference] = useState<string>('Best Overall');
  const [selectedModes, setSelectedModes] = useState<TransitMode[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<PlannerSubTab>('plan');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);
  const [showMatrixSection, setShowMatrixSection] = useState<boolean>(false);
  const [showAllOptions, setShowAllOptions] = useState<boolean>(false);
  const [recentJourneys, setRecentJourneys] = useState<RecentJourneyItem[]>(() => getRecentJourneys());
  const [bookmarkFeedback, setBookmarkFeedback] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(false);
  const [planResult, setPlanResult] = useState<PlanJourneyResponse | null>(null);
  const [selectedJourney, setSelectedJourney] = useState<JourneyOption | null>(null);
  const [activeModalJourney, setActiveModalJourney] = useState<JourneyOption | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pickTarget, setPickTarget] = useState<'origin' | 'destination' | null>(null);
  const [navigatingJourney, setNavigatingJourney] = useState<JourneyOption | null>(null);
  const [activeNavPosition, setActiveNavPosition] = useState<Coordinates | null>(null);

  useEffect(() => {
    onNavigationActiveChange?.(Boolean(navigatingJourney));
  }, [navigatingJourney, onNavigationActiveChange]);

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
      setShowAllOptions(false);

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
          const nextRecent = recordRecentJourney(orig, dest);
          setRecentJourneys(nextRecent);
        }
      } catch (err: unknown) {
        setPlanResult(null);
        setSelectedJourney(null);
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to compute route between these Kolkata locations.';
        setErrorMsg(msg);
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
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Unable to compute route.');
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

  // Pull up to 1 prominent infeasible card (e.g. Tram) so the 4-card reference row stays rich & honest
  const unavailableHighlight: ModeFeasibilityItem | undefined =
    planResult?.mode_feasibility?.find((m) => !m.feasible && m.mode === 'tram') ||
    planResult?.mode_feasibility?.find((m) => !m.feasible);

  const allOptions = planResult?.options || [];
  const collapsedSlotCount =
    unavailableHighlight && allOptions.length >= 3 ? 3 : 4;

  // Preserve rank #1 while ensuring each distinct transit mode (especially Shared Auto) isn't crowded out by duplicate bus numbers
  const collapsedOptions = (() => {
    if (allOptions.length <= collapsedSlotCount) return allOptions;
    const picked: JourneyOption[] = [allOptions[0]];
    const pickedIds = new Set<string>([allOptions[0].route_id]);
    const leadModesSeen = new Set<string>([allOptions[0].primary_modes[0] || 'bus']);

    // v1.2.0: Guarantee a valid direct shared-auto option is never crowded out by top-N truncation
    const directAuto = allOptions.find((o) => o.is_direct_auto && !pickedIds.has(o.route_id));
    if (directAuto && picked.length < collapsedSlotCount) {
      picked.push(directAuto);
      pickedIds.add(directAuto.route_id);
      leadModesSeen.add('auto');
    }

    // Prioritize surfacing the best option for distinct modes (e.g. auto, metro, ferry, bus) before repeating the same mode
    for (const opt of allOptions.slice(1)) {
      if (picked.length >= collapsedSlotCount) break;
      if (pickedIds.has(opt.route_id)) continue;
      const modeKey = opt.primary_modes.includes('auto')
        ? 'auto'
        : opt.primary_modes[0] || 'bus';
      if (!leadModesSeen.has(modeKey)) {
        picked.push(opt);
        pickedIds.add(opt.route_id);
        leadModesSeen.add(modeKey);
      }
    }
    for (const opt of allOptions.slice(1)) {
      if (picked.length >= collapsedSlotCount) break;
      if (!pickedIds.has(opt.route_id)) {
        picked.push(opt);
        pickedIds.add(opt.route_id);
      }
    }
    return picked;
  })();

  const visibleOptions = showAllOptions ? allOptions : collapsedOptions;

  const handleSaveCurrentRoute = () => {
    if (!originPlace || !destPlace) return;
    try {
      const key = 'kolkata_one_v2_saved_routes';
      const raw = localStorage.getItem(key);
      const list = raw ? JSON.parse(raw) : [];
      const newEntry = {
        id: `saved_${Date.now()}`,
        name: `${originPlace.name.split(',')[0]} → ${destPlace.name.split(',')[0]}`,
        origin: originPlace,
        destination: destPlace,
        note: selectedJourney ? `Preferred: ${selectedJourney.title}` : 'Saved from Planner',
        preferredMode: selectedJourney?.primary_modes?.[0] || 'Multimodal',
      };
      const filtered = Array.isArray(list)
        ? list.filter(
            (x: { origin?: PlacePoint; destination?: PlacePoint }) =>
              !(
                x?.origin?.name === originPlace.name &&
                x?.destination?.name === destPlace.name
              )
          )
        : [];
      localStorage.setItem(key, JSON.stringify([newEntry, ...filtered].slice(0, 20)));
      setBookmarkFeedback('Saved to Bookmarks');
      setTimeout(() => setBookmarkFeedback(null), 2600);
    } catch {
      setBookmarkFeedback('Could not save locally');
    }
  };

  // Compute honest route trade-off labels only when distinct routes offer different advantages
  const computeTradeOffTags = (opts: JourneyOption[]): Record<string, string | null> => {
    const tags: Record<string, string | null> = {};
    if (opts.length <= 1) return tags;
    const minDur = Math.min(...opts.map((o) => o.total_duration_minutes));
    const maxDur = Math.max(...opts.map((o) => o.total_duration_minutes));
    const paidOpts = opts.filter(
      (o) =>
        o.fare_details?.fare_type !== 'unavailable' &&
        o.fare_confidence !== 'UNAVAILABLE' &&
        typeof o.total_fare_inr === 'number' &&
        o.total_fare_inr > 0
    );
    const minPaidFare =
      paidOpts.length > 0 ? Math.min(...paidOpts.map((o) => o.total_fare_inr as number)) : 0;
    const minTrans = Math.min(...opts.map((o) => o.total_transfers));
    const maxTrans = Math.max(...opts.map((o) => o.total_transfers));

    opts.forEach((o) => {
      const badges: string[] = [];
      const isPureWalk = o.primary_modes.length > 0 && o.primary_modes.every((m) => m === 'walking');
      const isUnavail = o.fare_details?.fare_type === 'unavailable' || o.fare_confidence === 'UNAVAILABLE' || o.total_fare_inr == null;
      if (!isUnavail && paidOpts.length >= 2 && typeof o.total_fare_inr === 'number' && o.total_fare_inr > 0 && o.total_fare_inr === minPaidFare) {
        badges.push('Cheapest Transit');
      } else if (!isUnavail && isPureWalk && o.total_fare_inr === 0 && maxDur > minDur) {
        badges.push('Zero Fare');
      }
      if (maxDur > minDur && o.total_duration_minutes === minDur) {
        badges.push('Fastest');
      }
      if (maxTrans > minTrans && o.total_transfers === minTrans) {
        badges.push('Fewest Transfers');
      }
      if (badges.length === 0 && o.total_transfers === 0 && o.total_walking_meters <= 350) {
        badges.push('Most Convenient');
      }
      tags[o.route_id] = badges[0] || null;
    });
    return tags;
  };

  const tradeOffTags = computeTradeOffTags(visibleOptions);

  const handleSubTabSelect = (tab: PlannerSubTab) => {
    setActiveSubTab(tab);
    if (tab === 'map') {
      const el = document.getElementById('kolkata-interactive-map');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className={`space-y-6 k1-animate-page transition-[padding] duration-200 ${
        navigatingJourney ? 'pb-[26rem] sm:pb-[22rem]' : 'pb-28 sm:pb-24'
      }`}
    >
      {/* Illustrated Kolkata Hero Composition */}
      {showHero && (
        <section className="relative pt-2 sm:pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-6 space-y-3 z-10">
              {simpleMode ? (
                <>
                  <h1
                    className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold leading-[1.15] tracking-tight"
                    style={{ color: 'var(--k1-text-primary)' }}
                  >
                    Find Your Way Around Kolkata
                  </h1>
                  <p
                    className="text-base sm:text-lg font-medium max-w-xl leading-relaxed"
                    style={{ color: 'var(--k1-text-secondary)' }}
                  >
                    Tell us where you are starting and where you want to go. We will show the easiest buses, metro trains, ferries, or taxis in plain words.
                  </p>
                </>
              ) : (
                <>
                  <h1
                    className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold leading-[1.12] tracking-tight"
                    style={{ color: 'var(--k1-text-primary)' }}
                  >
                    Your Kolkata Journey
                    <span className="block mt-1">
                      Simpler, Smarter,{' '}
                      <span className="relative inline-block" style={{ color: 'var(--k1-primary)' }}>
                        Connected
                        <svg
                          viewBox="0 0 180 12"
                          fill="none"
                          aria-hidden="true"
                          className="w-full h-2.5 -mt-1"
                        >
                          <path
                            d="M3 8 C48 2, 128 2, 177 7"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            opacity="0.72"
                          />
                        </svg>
                      </span>
                    </span>
                  </h1>

                  <p
                    className="text-sm sm:text-base font-medium max-w-xl"
                    style={{ color: 'var(--k1-text-secondary)' }}
                  >
                    Metro, Bus, Tram, Ferry, Taxi — All Kolkata Transport, One Honest Platform
                  </p>
                </>
              )}
            </div>

            <div className="lg:col-span-6">
              <KolkataHeroSkyline />
            </div>
          </div>
        </section>
      )}

      {/* Floating Reference-Aligned Planner Bar (elevated z-30 so open autocomplete dropdowns never collide with results below) */}
      <section
        className="relative z-30 rounded-[24px] p-4 sm:p-5 border k1-glass-panel transition-colors"
        style={{
          backgroundColor: 'var(--k1-bg-glass)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-pill)',
        }}
      >
        {/* Top Sub-Tab Strip (Hidden in Simple Mode so first-time users only see Start & Destination) */}
        {!simpleMode && (
          <div
            className="flex flex-wrap items-center justify-between gap-2 pb-3.5 mb-4 border-b"
            style={{ borderColor: 'var(--k1-border)' }}
          >
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {[
                { id: 'plan' as PlannerSubTab, label: 'Plan a Route', Icon: Route },
                { id: 'status' as PlannerSubTab, label: 'Live Status', Icon: Radio },
                { id: 'fares' as PlannerSubTab, label: 'Fare Info', Icon: IndianRupee },
                { id: 'map' as PlannerSubTab, label: 'Route Map', Icon: MapIcon },
              ].map(({ id, label, Icon }) => {
                const active = activeSubTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSubTabSelect(id)}
                    className="px-3.5 py-2 rounded-full text-xs sm:text-[13px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--k1-primary)',
                            color: '#FFFFFF',
                          }
                        : {
                            color: 'var(--k1-text-secondary)',
                            backgroundColor: 'transparent',
                          }
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              className="text-xs font-bold px-3 py-1.5 rounded-full border flex items-center gap-1.5 transition-colors"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-primary)',
              }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
              <span>JIS &amp; Mode Filters</span>
              {showAdvancedFilters ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}

        {/* Starting Point <-> Where do you want to go? + Search CTA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-end">
          <div className="lg:col-span-5 space-y-1">
            <LocationSearchInput
              label={simpleMode ? 'Starting Point' : 'From?'}
              placeholder={
                simpleMode
                  ? 'Type where you begin, like Howrah Station...'
                  : 'Howrah Station, Shyambazar, or any street...'
              }
              value={originPlace}
              onChange={setOriginPlace}
              variant="origin"
              isPickingOnMap={pickTarget === 'origin'}
              onToggleMapPick={() =>
                setPickTarget((prev) => (prev === 'origin' ? null : 'origin'))
              }
            />
            {simpleMode && (
              <p className="text-xs px-1" style={{ color: 'var(--k1-text-muted)' }}>
                Enter the place where your journey begins.
              </p>
            )}
          </div>

          <div className={`lg:col-span-1 flex justify-center ${simpleMode ? 'lg:pb-5' : 'lg:pb-1'}`}>
            <button
              type="button"
              onClick={handleSwap}
              title={simpleMode ? 'Swap Start and Destination' : 'Swap Origin and Destination'}
              aria-label={simpleMode ? 'Swap Start and Destination' : 'Swap Origin and Destination'}
              className="p-2.5 rounded-xl border transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              style={{
                backgroundColor: 'var(--k1-ink)',
                borderColor: 'var(--k1-ink)',
                color: 'var(--k1-bg-surface)',
              }}
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-4 space-y-1">
            <LocationSearchInput
              label={simpleMode ? 'Destination' : 'To?'}
              placeholder={
                simpleMode
                  ? 'Where do you want to go? (e.g. Victoria Memorial)'
                  : 'Salt Lake Sector V, Garia, Victoria Memorial...'
              }
              value={destPlace}
              onChange={setDestPlace}
              variant="destination"
              isPickingOnMap={pickTarget === 'destination'}
              onToggleMapPick={() =>
                setPickTarget((prev) => (prev === 'destination' ? null : 'destination'))
              }
            />
            {simpleMode && (
              <p className="text-xs px-1" style={{ color: 'var(--k1-text-muted)' }}>
                Where do you want to go?
              </p>
            )}
          </div>

          <div className={`lg:col-span-2 ${simpleMode ? 'lg:pb-5' : ''}`}>
            <button
              type="button"
              onClick={() => executePlan(originPlace, destPlace, preference, selectedModes)}
              disabled={loading}
              data-testid="search-route-btn"
              className={`w-full px-4 rounded-xl font-extrabold text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer ${
                simpleMode ? 'py-4 text-sm sm:text-base min-h-[52px]' : 'py-3.5 text-xs sm:text-sm min-h-[48px]'
              }`}
              style={{
                backgroundColor: 'var(--k1-primary)',
                boxShadow: '0 8px 20px -6px rgba(200, 35, 44, 0.45)',
              }}
            >
              {loading ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin" />
                  <span>{simpleMode ? 'Checking...' : 'Routing...'}</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>{simpleMode ? 'Find My Route' : tr(language, 'searchRoute')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sub-tab Contextual Callout when Live Status or Fare Info clicked */}
        {activeSubTab === 'status' && (
          <div
            className="mt-4 p-3.5 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--k1-bg-elevated)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            <div>
              <strong style={{ color: 'var(--k1-text-primary)' }}>Corridor Advisories: </strong>
              Kolkata Metro Green &amp; Blue lines run on official frequency tables. Verified
              city buses run on mapped OSM alignments; Trams remain restricted to core heritage
              central tracks, and unverified shared-auto guesses are disabled.
            </div>
            <button
              type="button"
              onClick={() => setActiveSubTab('plan')}
              className="font-bold underline shrink-0"
              style={{ color: 'var(--k1-primary)' }}
            >
              Back to Planner
            </button>
          </div>
        )}

        {activeSubTab === 'fares' && (
          <div
            className="mt-4 p-3.5 rounded-2xl border text-xs grid grid-cols-1 sm:grid-cols-3 gap-2"
            style={{
              backgroundColor: 'var(--k1-bg-elevated)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-secondary)',
            }}
          >
            <div>
              <span className="font-bold block" style={{ color: 'var(--k1-emerald)' }}>
                Official Slabs (₹)
              </span>
              Metro (₹5–₹30), WBTIDC Ferry (₹6), Suburban EMU, CTC Tram.
            </div>
            <div>
              <span className="font-bold block" style={{ color: 'var(--k1-amber)' }}>
                Estimated Ranges (₹)
              </span>
              Verified WBTC / private bus stage slabs &amp; Metered Yellow Taxi (2529-WT).
            </div>
            <div>
              <span className="font-bold block" style={{ color: 'var(--k1-primary)' }}>
                Unavailable / Can’t Go
              </span>
              Live municipal GPS arrival &amp; ride-hailing surge are explicitly marked unavailable.
            </div>
          </div>
        )}

        {/* Quick Kolkata Routes */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold uppercase tracking-wider" style={{ color: 'var(--k1-text-muted)' }}>
            {simpleMode ? 'Popular Trips:' : 'Try Corridors:'}
          </span>
          {[
            {
              label: 'Howrah → Sector V',
              orig: initialOrigin,
              dest: initialDestination,
            },
            {
              label: 'Shyambazar → Victoria Memorial',
              orig: {
                id: 'ex_shyambazar',
                name: 'Shyambazar, Kolkata',
                subtitle: 'North Kolkata Five-Point Crossing',
                coordinates: { lat: 22.6012, lng: 88.3736 },
                zone: 'North Kolkata',
                source: 'geocoded' as const,
              },
              dest: {
                id: 'ex_victoria',
                name: 'Victoria Memorial, Kolkata',
                subtitle: 'Maidan & Queen’s Way',
                coordinates: { lat: 22.5448, lng: 88.3426 },
                zone: 'Central Kolkata',
                source: 'geocoded' as const,
              },
            },
            {
              label: simpleMode ? 'Behala → Garia' : 'Behala → Garia (Feasibility Check)',
              orig: {
                id: 'ex_behala',
                name: 'Behala Chowrasta, Kolkata',
                subtitle: 'Diamond Harbour Road, South-West Kolkata',
                coordinates: { lat: 22.4958, lng: 88.3186 },
                zone: 'South-West Kolkata',
                source: 'geocoded' as const,
              },
              dest: {
                id: 'ex_garia',
                name: 'Garia More, Kolkata',
                subtitle: 'South Kolkata Terminal Corridor',
                coordinates: { lat: 22.4655, lng: 88.3932 },
                zone: 'South Kolkata',
                source: 'geocoded' as const,
              },
            },
          ].map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => applySamplePair(ex.orig, ex.dest)}
              className="px-2.5 py-1 rounded-full border font-semibold transition-colors hover:opacity-90"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-secondary)',
              }}
            >
              {ex.label}
            </button>
          ))}
        </div>

        {/* Recent Journeys Strip (1-tap reuse) + Quick Bookmark / Report Actions */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {recentJourneys.length > 0 && (
              <>
                <span className="font-bold uppercase tracking-wider shrink-0" style={{ color: 'var(--k1-text-muted)' }}>
                  Recent:
                </span>
                {recentJourneys.slice(0, 3).map((rj) => (
                  <button
                    key={rj.id}
                    type="button"
                    onClick={() => applySamplePair(rj.origin, rj.destination)}
                    className="px-2.5 py-0.5 rounded-full border font-semibold truncate max-w-[210px] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--k1-bg-surface)',
                      borderColor: 'var(--k1-border)',
                      color: 'var(--k1-text-primary)',
                    }}
                    title={`${rj.origin.name} → ${rj.destination.name}`}
                  >
                    {rj.origin.name.split(',')[0]} → {rj.destination.name.split(',')[0]}
                  </button>
                ))}
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSaveCurrentRoute}
              disabled={!originPlace || !destPlace}
              data-testid="save-route-btn"
              className="px-2.5 py-1 rounded-full border font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
              style={{
                backgroundColor: bookmarkFeedback ? 'var(--k1-emerald-soft)' : 'var(--k1-bg-elevated)',
                borderColor: bookmarkFeedback ? 'var(--k1-emerald)' : 'var(--k1-border)',
                color: bookmarkFeedback ? 'var(--k1-emerald)' : 'var(--k1-text-primary)',
              }}
            >
              {bookmarkFeedback ? <CheckCircle2 className="w-3 h-3" /> : <Bookmark className="w-3 h-3" style={{ color: 'var(--k1-primary)' }} />}
              <span>{bookmarkFeedback || tr(language, 'saveRoute')}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              data-testid="planner-report-btn"
              className="px-2.5 py-1 rounded-full border font-bold inline-flex items-center gap-1 cursor-pointer"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-secondary)',
              }}
            >
              <MessageSquareWarning className="w-3 h-3" style={{ color: 'var(--k1-primary)' }} />
              <span>{tr(language, 'reportIssue')}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Mode & JIS Weighting Filters */}
        {showAdvancedFilters && (
          <div
            className="mt-4 pt-4 border-t space-y-3"
            style={{ borderColor: 'var(--k1-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5"
                style={{ color: 'var(--k1-text-secondary)' }}
              >
                <Filter className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
                <span>Filter Transit Modes</span>
                {selectedModes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedModes([]);
                      if (originPlace && destPlace) {
                        executePlan(originPlace, destPlace, preference, []);
                      }
                    }}
                    className="ml-1 text-[10px] underline normal-case"
                    style={{ color: 'var(--k1-primary)' }}
                  >
                    Clear filter
                  </button>
                )}
              </div>
              <span className="text-[11px] flex items-center gap-1" style={{ color: 'var(--k1-text-muted)' }}>
                <Info className="w-3.5 h-3.5" />
                Honest Official vs. Estimated separation
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ALL_TRANSIT_MODES.map((m) => {
                const active = selectedModes.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModeFilter(m.id)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap flex items-center gap-1.5 transition-all"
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
                            color: 'var(--k1-text-primary)',
                          }
                    }
                  >
                    <ModeIcon mode={m.id} className="w-3.5 h-3.5" />
                    <span>{m.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            className="mt-3 text-xs font-semibold px-3.5 py-2.5 rounded-xl border"
            style={{
              backgroundColor: 'var(--k1-primary-soft)',
              borderColor: 'var(--k1-border-strong)',
              color: 'var(--k1-primary)',
            }}
          >
            {errorMsg}
          </div>
        )}
      </section>

      {/* Main Content: Simple Mode Plain-Language View OR Full Editorial View */}
      {simpleMode ? (
        <section className="relative z-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className="text-xl sm:text-2xl font-extrabold tracking-tight"
                style={{ color: 'var(--k1-text-primary)' }}
              >
                Your Ways to Travel
              </h2>
              <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--k1-text-secondary)' }}>
                Pick the option that suits you best. You can also see the path on the map below.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'Best Overall', label: 'Recommended', Icon: Star },
                { id: 'Cheapest', label: 'Cheapest', Icon: Coins },
                { id: 'Fastest', label: 'Fastest', Icon: Clock },
              ].map(({ id, label, Icon }) => {
                const active = preference === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handlePreferenceChange(id)}
                    className="px-4 py-2 rounded-full text-xs sm:text-sm font-bold border flex items-center gap-1.5 transition-all cursor-pointer min-h-[40px]"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--k1-primary)',
                            borderColor: 'var(--k1-primary)',
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'var(--k1-bg-surface)',
                            borderColor: 'var(--k1-border)',
                            color: 'var(--k1-text-primary)',
                          }
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="h-52 rounded-3xl border"
                  style={{
                    backgroundColor: 'var(--k1-bg-surface)',
                    borderColor: 'var(--k1-border)',
                  }}
                />
              ))}
            </div>
          ) : (
            <SimpleJourneyResults
              options={planResult?.options || []}
              feasibility={planResult?.mode_feasibility || []}
              selectedJourney={selectedJourney}
              onSelectJourney={(opt) => setSelectedJourney(opt)}
              onShowOnMap={(opt) => {
                setSelectedJourney(opt);
                document
                  .getElementById('kolkata-interactive-map')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              onStartGuide={(opt) => {
                setSelectedJourney(opt);
                setNavigatingJourney(opt);
              }}
            />
          )}
        </section>
      ) : (
        <>
          <section className="relative z-10 space-y-4">
              {/* Header + JIS Priority Pills */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    className="text-xl sm:text-2xl font-extrabold tracking-tight"
                    style={{ color: 'var(--k1-text-primary)' }}
                  >
                    Available Travel Options
                  </h2>
                  <div
                    className="h-0.5 w-16 rounded-full mt-1"
                    style={{ backgroundColor: 'var(--k1-primary)' }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'Best Overall', label: 'Recommended', Icon: Star },
                    { id: 'Cheapest', label: 'Lowest Fare', Icon: Coins },
                    { id: 'Fastest', label: 'Shortest Time', Icon: Clock },
                  ].map(({ id, label, Icon }) => {
                    const active = preference === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handlePreferenceChange(id)}
                        className="px-3.5 py-2 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--k1-bg-surface)',
                                borderColor: 'var(--k1-border-strong)',
                                color: 'var(--k1-primary)',
                                boxShadow: 'var(--k1-shadow-card)',
                              }
                            : {
                                backgroundColor: 'var(--k1-bg-surface)',
                                borderColor: 'var(--k1-border)',
                                color: 'var(--k1-text-secondary)',
                              }
                        }
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Loading Skeleton with Subtle Official Kolkata One Branding */}
              {loading && (
                <div className="space-y-4">
                  <div
                    className="flex items-center gap-3 px-4 py-3 rounded-2xl border"
                    style={{
                      backgroundColor: 'var(--k1-bg-surface)',
                      borderColor: 'var(--k1-border)',
                    }}
                  >
                    <img
                      src="/assets/kolkata-one-logo.png"
                      alt="Kolkata One"
                      className="h-9 w-auto object-contain select-none animate-pulse"
                      style={
                        isMidnight
                          ? {
                              filter:
                                'drop-shadow(0 0 1.2px rgba(251, 247, 238, 0.92)) drop-shadow(0 0 6px rgba(251, 247, 238, 0.3))',
                            }
                          : undefined
                      }
                    />
                    <div className="text-xs font-semibold" style={{ color: 'var(--k1-text-secondary)' }}>
                      Evaluating Kolkata corridors &amp; transparent fares…
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 animate-pulse">
                    {[0, 1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className="h-44 rounded-2xl border"
                        style={{
                          backgroundColor: 'var(--k1-bg-surface)',
                          borderColor: 'var(--k1-border)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* v1.2.0 Structured Shared-Auto Coverage Diagnostics */}
              {!loading && planResult?.diagnostics && planResult.diagnostics.length > 0 && (
                <div
                  data-testid="coverage-diagnostics-banner"
                  className="mb-3 rounded-2xl border px-4 py-3 text-xs space-y-1"
                  style={{
                    backgroundColor: 'var(--k1-bg-elevated)',
                    borderColor: 'var(--k1-border-strong)',
                    color: 'var(--k1-text-secondary)',
                  }}
                >
                  <div className="font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
                    Shared-Auto Coverage Notice
                  </div>
                  {planResult.diagnostics.map((diag, idx) => (
                    <p key={`${diag.code}-${idx}`} className="leading-snug">
                      {diag.message}
                    </p>
                  ))}
                </div>
              )}

              {/* 4-Card Travel Options Grid */}
              {!loading && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
                  {visibleOptions.map((opt) => (
                    <JourneyCard
                      key={opt.route_id}
                      journey={opt}
                      isSelected={selectedJourney?.route_id === opt.route_id}
                      tradeOffTag={tradeOffTags[opt.route_id]}
                      onSelect={() => setSelectedJourney(opt)}
                      onViewDetails={() => setActiveModalJourney(opt)}
                      onStartNavigation={() => {
                        setSelectedJourney(opt);
                        setNavigatingJourney(opt);
                      }}
                    />
                  ))}

                  {/* Reference-aligned Unavailable Mode Card (e.g. Tram / unavailable corridor) */}
                  {unavailableHighlight && (
                    <div
                      onClick={() => setShowMatrixSection(true)}
                      className="rounded-2xl p-4 border flex flex-col justify-between cursor-pointer transition-colors"
                      style={{
                        backgroundColor: 'var(--k1-bg-elevated)',
                        borderColor: 'var(--k1-border)',
                      }}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: 'var(--k1-bg-surface)',
                            borderColor: 'var(--k1-border)',
                          }}
                        >
                          <ModeIcon mode={unavailableHighlight.mode} className="w-5 h-5" />
                        </div>
                        <div>
                          <h4
                            className="text-sm font-extrabold"
                            style={{ color: 'var(--k1-text-primary)' }}
                          >
                            {unavailableHighlight.label}
                          </h4>
                          <span
                            className="text-[11px] font-bold"
                            style={{ color: 'var(--k1-primary)' }}
                          >
                            Can’t go using this route
                          </span>
                        </div>
                      </div>

                      <div
                        className="my-3 p-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--k1-bg-surface)',
                          borderColor: 'var(--k1-border)',
                          color: 'var(--k1-text-secondary)',
                        }}
                      >
                        <Ban className="w-4 h-4 shrink-0" style={{ color: 'var(--k1-text-muted)' }} />
                        <span>This route is currently unavailable.</span>
                      </div>

                      <p className="text-[11px] leading-snug" style={{ color: 'var(--k1-text-muted)' }}>
                        {unavailableHighlight.reason}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {!loading && allOptions.length > collapsedOptions.length && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    data-testid="toggle-all-options-btn"
                    onClick={() => setShowAllOptions((prev) => !prev)}
                    className="px-4 py-2 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--k1-bg-surface)',
                      borderColor: 'var(--k1-border-strong)',
                      color: 'var(--k1-primary)',
                    }}
                  >
                    {showAllOptions ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>Show fewer options</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>Show all {allOptions.length} transit options</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Reference Bottom Status Strip */}
              <StatusBulletin />
          </section>

          {/* Recommended Summary Banner */}
          {!loading && planResult && planResult.options.length > 0 && (
            <RecommendationBanner
              recommendedOption={planResult.options[0]}
              preference={planResult.preference_applied}
              onStartNavigation={() => {
                setSelectedJourney(planResult.options[0]);
                setNavigatingJourney(planResult.options[0]);
              }}
            />
          )}
        </>
      )}

      {/* Prominent Interactive Kolkata Map Section (Clean, Unobstructed & Isolated Stacking) */}
      <section
        id="kolkata-interactive-map"
        className="relative z-10 isolate rounded-3xl p-4 sm:p-5 border space-y-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full animate-pulse"
                style={{ backgroundColor: 'var(--k1-emerald)' }}
              />
              <h3 className="text-base sm:text-lg font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
                {simpleMode ? 'See My Route on the Map' : 'Interactive Kolkata Transit Map'}
              </h3>
            </div>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--k1-text-muted)' }}>
              {simpleMode
                ? 'Drag the map to move around, or use + and - to zoom in and out.'
                : 'Theme-reactive live geography • Click any route card above to trace its corridor'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {selectedJourney && !navigatingJourney && (
              <button
                type="button"
                onClick={() => setNavigatingJourney(selectedJourney)}
                className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold text-white flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--k1-primary)' }}
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{simpleMode ? 'Start Step-by-Step Guide' : 'Navigate Selected'}</span>
              </button>
            )}
          </div>
        </div>

        <MapErrorBoundary>
          <MapComponent
            origin={mapOriginItem}
            destination={mapDestItem}
            allLocations={allLocations}
            selectedJourney={selectedJourney}
            activeNavPosition={activeNavPosition}
            pickTarget={pickTarget}
            onMapPick={handleMapPick}
            height={simpleMode ? '440px' : '500px'}
          />
        </MapErrorBoundary>

        {!simpleMode && planResult && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <SurroundingStopsCard location={planResult.origin} type="Origin" />
            <SurroundingStopsCard location={planResult.destination} type="Destination" />
          </div>
        )}
      </section>

      {/* Full 8-Mode Feasibility & Honest Fare Matrix (Shown in Normal Mode; simplified cards replace it in Simple Mode) */}
      {!simpleMode && !loading && planResult?.mode_feasibility && planResult.mode_feasibility.length > 0 && (
        <section className="space-y-3">
          {showMatrixSection && (
            <div
              className="text-xs font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5"
              style={{
                backgroundColor: 'var(--k1-emerald-soft)',
                color: 'var(--k1-emerald)',
              }}
            >
              <ShieldCheck className="w-4 h-4" />
              Showing complete 8-mode feasibility breakdown for this Kolkata route
            </div>
          )}
          <FareComparisonPanel
            feasibility={planResult.mode_feasibility}
            onFilterMode={(m) => toggleModeFilter(m as TransitMode)}
          />
        </section>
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
          allLocations={allLocations}
          onStopNavigation={() => setNavigatingJourney(null)}
          onActivePositionChange={setActiveNavPosition}
        />
      )}

      {showReportModal && (
        <ReportIssueModal
          defaultLocationOrRoute={
            originPlace && destPlace ? `${originPlace.name} → ${destPlace.name}` : ''
          }
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
};
