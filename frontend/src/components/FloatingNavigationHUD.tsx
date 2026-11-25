import React, { useState, useEffect, useMemo } from 'react';
import {
  Navigation,
  X,
  Play,
  Pause,
  LocateFixed,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { Coordinates, JourneyOption } from '../types';
import {
  buildProgressSnapshot,
  flattenJourneyNavigation,
  formatDistance,
  interpolatePositionAtDistance,
  NavigationProgressSnapshot,
  projectPositionOnRoute,
} from '../services/routeProgress';
import { ModeIcon } from './ModeIcon';

interface FloatingNavigationHUDProps {
  journey: JourneyOption;
  destinationName: string;
  onStopNavigation: () => void;
  onActivePositionChange?: (coords: Coordinates | null) => void;
}

export const FloatingNavigationHUD: React.FC<FloatingNavigationHUDProps> = ({
  journey,
  destinationName,
  onStopNavigation,
  onActivePositionChange,
}) => {
  const nav = useMemo(() => flattenJourneyNavigation(journey), [journey]);

  const [trackingMode, setTrackingMode] = useState<'gps' | 'preview'>('preview');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simTraveledM, setSimTraveledM] = useState<number>(0);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsSnapshot, setGpsSnapshot] = useState<NavigationProgressSnapshot | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(false);

  useEffect(() => {
    if (trackingMode !== 'preview' || !isPlaying) return;

    const interval = setInterval(() => {
      setSimTraveledM((prev) => {
        const step = Math.max(25, nav.totalDistanceM * 0.022);
        const next = prev + step;
        if (next >= nav.totalDistanceM) {
          setIsPlaying(false);
          return nav.totalDistanceM;
        }
        return next;
      });
    }, 800);

    return () => clearInterval(interval);
  }, [trackingMode, isPlaying, nav.totalDistanceM]);

  useEffect(() => {
    if (trackingMode !== 'gps') return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError(null);
        const snap = projectPositionOnRoute(
          { lat: pos.coords.latitude, lng: pos.coords.longitude },
          nav,
          journey
        );
        setGpsSnapshot(snap);
      },
      (err) => {
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied — switch to Preview to follow route.'
            : 'GPS signal unavailable — switch to Preview.'
        );
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [trackingMode, nav, journey]);

  const snapshot: NavigationProgressSnapshot = useMemo(() => {
    if (trackingMode === 'gps' && gpsSnapshot) {
      return gpsSnapshot;
    }
    const pos = interpolatePositionAtDistance(nav, simTraveledM);
    return buildProgressSnapshot(nav, journey, simTraveledM, pos, 0);
  }, [trackingMode, gpsSnapshot, nav, journey, simTraveledM]);

  useEffect(() => {
    onActivePositionChange?.(snapshot.snappedPosition);
    return () => onActivePositionChange?.(null);
  }, [snapshot.snappedPosition, onActivePositionChange]);

  const isOffCorridor = trackingMode === 'gps' && snapshot.offRouteDistanceM > 2000;

  return (
    <div
      role="region"
      aria-label="Active Navigation HUD"
      className="fixed bottom-4 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[440px] z-[900] rounded-2xl bg-[#070D19]/95 backdrop-blur-xl text-[#F1F5F9] shadow-2xl border border-[#06D6C8]/45 overflow-hidden transition-all k1-animate-modal"
    >
      {/* Progress Bar */}
      <div className="h-1.5 w-full bg-slate-800">
        <div
          className="h-full bg-gradient-to-r from-[#06D6C8] to-[#F59E0B] transition-all duration-500"
          style={{ width: `${snapshot.progressPercent.toFixed(1)}%` }}
        />
      </div>

      {/* Header Row */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-b border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              snapshot.hasArrived
                ? 'bg-emerald-400'
                : trackingMode === 'gps'
                  ? 'bg-emerald-400 animate-ping'
                  : 'bg-[#F59E0B] animate-pulse'
            }`}
          />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#06D6C8] truncate">
            {snapshot.hasArrived
              ? 'Arrived'
              : trackingMode === 'gps'
                ? 'Live GPS Navigation'
                : 'Simulated Route Preview'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand navigation HUD' : 'Collapse navigation HUD'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onStopNavigation}
            aria-label="Stop navigation"
            title="End Navigation"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-[#131F35] border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
              {snapshot.hasArrived ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <ModeIcon mode={snapshot.currentMode} className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] truncate">
                Leg {snapshot.currentLegIndex + 1}/{journey.legs.length} • {snapshot.currentLineName}
              </div>
              <div className="text-xs sm:text-sm font-bold text-white leading-snug mt-0.5 line-clamp-2">
                {snapshot.nextInstruction}
              </div>
              <div className="text-[11px] text-[#94A3B8] mt-1 flex items-center gap-1 truncate">
                <ArrowUpRight className="w-3.5 h-3.5 text-[#06D6C8] shrink-0" />
                <span className="truncate">To: {destinationName}</span>
              </div>
            </div>
          </div>

          <div className="text-right shrink-0 bg-[#131F35] px-3 py-2 rounded-xl border border-slate-700/80">
            <div
              data-testid="hud-remaining-distance"
              className="text-base sm:text-lg font-black text-[#06D6C8] tabular-nums leading-none"
            >
              {formatDistance(snapshot.remainingDistanceM)}
            </div>
            <div className="text-[10px] text-[#F59E0B] font-bold mt-1 tabular-nums">
              {snapshot.hasArrived ? 'Reached' : `${snapshot.remainingMinutes} min left`}
            </div>
          </div>
        </div>

        {gpsError && (
          <div className="text-[11px] text-amber-200 bg-[#F59E0B]/15 border border-[#F59E0B]/30 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
            <span>{gpsError}</span>
          </div>
        )}
        {isOffCorridor && !gpsError && (
          <div className="text-[11px] text-amber-200 bg-[#F59E0B]/15 border border-[#F59E0B]/30 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
            <span>
              GPS is {formatDistance(snapshot.offRouteDistanceM)} from corridor. Switch to Preview to step through route.
            </span>
          </div>
        )}

        {!collapsed && (
          <div className="pt-2 border-t border-slate-800 space-y-2.5">
            {trackingMode === 'preview' && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-[#94A3B8] w-9 tabular-nums">
                  {Math.round(snapshot.progressPercent)}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.round(nav.totalDistanceM)}
                  value={Math.round(simTraveledM)}
                  aria-label="Route progress scrubber"
                  onChange={(e) => {
                    setIsPlaying(false);
                    setSimTraveledM(Number(e.target.value));
                  }}
                  className="flex-1 accent-[#06D6C8] cursor-pointer h-1.5"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1 bg-[#131F35] p-1 rounded-lg border border-slate-700/80">
                <button
                  type="button"
                  onClick={() => {
                    setGpsError(null);
                    setTrackingMode('preview');
                  }}
                  className={`px-2 py-1 rounded-md font-bold flex items-center gap-1 transition-colors ${
                    trackingMode === 'preview'
                      ? 'bg-[#06D6C8] text-[#070D19]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Navigation className="w-3 h-3" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator === 'undefined' || !navigator.geolocation) {
                      setGpsError('Geolocation is unsupported in this browser.');
                      return;
                    }
                    setGpsError(null);
                    setTrackingMode('gps');
                  }}
                  className={`px-2 py-1 rounded-md font-bold flex items-center gap-1 transition-colors ${
                    trackingMode === 'gps'
                      ? 'bg-emerald-500 text-[#070D19]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <LocateFixed className="w-3 h-3" />
                  <span>Live GPS</span>
                </button>
              </div>

              {trackingMode === 'preview' && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (snapshot.hasArrived) setSimTraveledM(0);
                      setIsPlaying((p) => !p);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#131F35] hover:bg-slate-700 border border-slate-700 text-white font-semibold flex items-center gap-1"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3 h-3" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" /> {snapshot.hasArrived ? 'Replay' : 'Play'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSimTraveledM(0);
                      setIsPlaying(true);
                    }}
                    title="Restart route navigation"
                    aria-label="Restart route navigation"
                    className="p-1.5 rounded-lg bg-[#131F35] hover:bg-slate-700 border border-slate-700 text-slate-200"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
