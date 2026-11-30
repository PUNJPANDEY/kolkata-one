import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Navigation,
  X,
  LocateFixed,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Landmark,
  Repeat,
} from 'lucide-react';
import { Coordinates, JourneyOption, LocationItem } from '../types';
import {
  buildProgressSnapshot,
  extractRouteRelevantLandmarks,
  flattenJourneyNavigation,
  formatDistance,
  interpolatePositionAtDistance,
  NavigationProgressSnapshot,
  projectPositionOnRoute,
} from '../services/routeProgress';
import { ModeIcon } from './ModeIcon';
import { useKolkataTheme } from '../context/themeCore';

interface FloatingNavigationHUDProps {
  journey: JourneyOption;
  destinationName: string;
  allLocations?: LocationItem[];
  onStopNavigation: () => void;
  onActivePositionChange?: (coords: Coordinates | null) => void;
}

function getFriendlyTransportLabel(mode: string): string {
  switch (mode.toLowerCase()) {
    case 'metro':
      return 'Metro Train';
    case 'bus':
      return 'City Bus';
    case 'taxi':
      return 'Yellow Taxi / Cab';
    case 'auto':
      return 'Shared Auto / Toto';
    case 'ferry':
      return 'River Ferry';
    case 'train':
      return 'Local Train';
    case 'tram':
      return 'Heritage Tram';
    case 'walking':
      return 'Walk';
    default:
      return mode;
  }
}

/**
 * Compact Kolkata Journey Companion HUD:
 * Defaults honestly to manual step-by-step following of planned route segments
 * (never fabricating fake auto-progress or simulated live GPS). Updates dynamically
 * when the user advances steps or explicitly enables Live GPS with permission.
 */
export const FloatingNavigationHUD: React.FC<FloatingNavigationHUDProps> = ({
  journey,
  destinationName,
  allLocations = [],
  onStopNavigation,
  onActivePositionChange,
}) => {
  const { simpleMode } = useKolkataTheme();
  const nav = useMemo(() => flattenJourneyNavigation(journey), [journey]);
  const routeLandmarks = useMemo(
    () => extractRouteRelevantLandmarks(nav, allLocations),
    [nav, allLocations]
  );

  // Ordered discrete planned checkpoints (legs + spaced intermediate stops/turns) so Next Step advances smoothly
  const stepStops = useMemo(() => {
    const minSpacing = Math.max(300, nav.totalDistanceM / 10);
    const chosen: number[] = [0];
    nav.checkpoints.forEach((cp) => {
      const d = Math.round(cp.cumulativeDistanceM);
      if (d - chosen[chosen.length - 1] >= minSpacing && nav.totalDistanceM - d >= 180) {
        chosen.push(d);
      }
    });
    const endD = Math.round(nav.totalDistanceM);
    if (endD > chosen[chosen.length - 1]) chosen.push(endD);
    return chosen;
  }, [nav]);

  const [trackingMode, setTrackingMode] = useState<'manual' | 'gps'>('manual');
  const [manualTraveledM, setManualTraveledM] = useState<number>(0);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsSnapshot, setGpsSnapshot] = useState<NavigationProgressSnapshot | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(false);

  useEffect(() => {
    if (trackingMode !== 'gps') return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError(null);
        const snap = projectPositionOnRoute(
          { lat: pos.coords.latitude, lng: pos.coords.longitude },
          nav,
          journey,
          routeLandmarks
        );
        setGpsSnapshot(snap);
      },
      (err) => {
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied — following planned steps manually.'
            : 'GPS signal unavailable — showing planned route details.'
        );
        setTrackingMode('manual');
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [trackingMode, nav, journey, routeLandmarks]);

  const snapshot: NavigationProgressSnapshot = useMemo(() => {
    if (trackingMode === 'gps' && gpsSnapshot) {
      return gpsSnapshot;
    }
    const pos = interpolatePositionAtDistance(nav, manualTraveledM);
    return buildProgressSnapshot(nav, journey, manualTraveledM, pos, 0, routeLandmarks);
  }, [trackingMode, gpsSnapshot, nav, journey, manualTraveledM, routeLandmarks]);

  useEffect(() => {
    onActivePositionChange?.(snapshot.snappedPosition);
    return () => onActivePositionChange?.(null);
  }, [snapshot.snappedPosition, onActivePositionChange]);

  const isOffCorridor = trackingMode === 'gps' && snapshot.offRouteDistanceM > 2000;
  const activeStepIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < stepStops.length; i++) {
      if (manualTraveledM >= stepStops[i] - 20) idx = i;
    }
    return idx;
  }, [manualTraveledM, stepStops]);

  const canStepPrev = trackingMode === 'manual' && activeStepIndex > 0;
  const canStepNext = trackingMode === 'manual' && activeStepIndex < stepStops.length - 1;

  const transportLabel = simpleMode
    ? getFriendlyTransportLabel(snapshot.currentMode)
    : `${snapshot.currentMode.toUpperCase()} • ${snapshot.currentLineName}`;

  const hudContent = (
    <div
      role="region"
      aria-label="Kolkata Journey Companion HUD"
      data-testid="journey-companion-hud"
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[440px] max-h-[min(calc(100dvh-5.5rem),540px)] flex flex-col z-[900] rounded-2xl k1-overlay-surface border overflow-hidden transition-all k1-animate-modal"
      style={{
        backgroundColor: 'var(--k1-bg-overlay)',
        borderColor: 'var(--k1-border-strong)',
        color: 'var(--k1-text-primary)',
        marginBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* Route Progress Bar */}
      <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: 'var(--k1-bg-muted)' }}>
        <div
          className="h-full transition-all duration-400"
          style={{
            width: `${snapshot.progressPercent.toFixed(1)}%`,
            backgroundColor: snapshot.hasArrived ? 'var(--k1-emerald)' : 'var(--k1-primary)',
          }}
        />
      </div>

      {/* Header Row */}
      <div
        className="px-4 py-2.5 flex items-center justify-between gap-2 border-b shrink-0"
        style={{ borderColor: 'var(--k1-border)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              snapshot.hasArrived ? '' : trackingMode === 'gps' ? 'animate-ping' : ''
            }`}
            style={{
              backgroundColor: snapshot.hasArrived
                ? 'var(--k1-emerald)'
                : trackingMode === 'gps'
                  ? 'var(--k1-emerald)'
                  : 'var(--k1-primary)',
            }}
          />
          <span
            className="text-[11px] font-extrabold uppercase tracking-wider truncate"
            style={{ color: 'var(--k1-primary)' }}
          >
            {snapshot.hasArrived
              ? 'Destination Reached'
              : trackingMode === 'gps'
                ? 'Live GPS Active'
                : simpleMode
                  ? 'Journey Companion'
                  : 'Kolkata Journey Companion'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand companion' : 'Collapse companion'}
            className="p-1.5 rounded-lg transition-colors cursor-pointer"
            style={{ color: 'var(--k1-text-secondary)' }}
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onStopNavigation}
            aria-label="End navigation"
            title="End Navigation"
            data-testid="hud-close-btn"
            className="p-1.5 rounded-lg transition-colors cursor-pointer"
            style={{ color: 'var(--k1-primary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable HUD Body */}
      <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto overscroll-contain">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div
              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
              style={{
                backgroundColor: 'var(--k1-bg-surface)',
                borderColor: 'var(--k1-border)',
              }}
            >
              {snapshot.hasArrived ? (
                <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--k1-emerald)' }} />
              ) : (
                <ModeIcon mode={snapshot.currentMode} className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1 text-xs">
              <div className="flex items-baseline gap-1.5 min-w-0">
                <span className="font-bold shrink-0" style={{ color: 'var(--k1-text-muted)' }}>
                  Destination:
                </span>
                <span className="font-extrabold truncate" style={{ color: 'var(--k1-text-primary)' }}>
                  {destinationName}
                </span>
              </div>

              <div className="flex items-baseline gap-1.5 min-w-0">
                <span className="font-bold shrink-0" style={{ color: 'var(--k1-text-muted)' }}>
                  Transport:
                </span>
                <span className="font-bold truncate" style={{ color: 'var(--k1-blue)' }}>
                  {transportLabel}
                </span>
              </div>

              <div className="flex items-baseline gap-1.5 min-w-0">
                <span className="font-bold shrink-0" style={{ color: 'var(--k1-text-muted)' }}>
                  {snapshot.hasArrived ? 'Arrived:' : 'Next Stop:'}
                </span>
                <span className="font-bold truncate" style={{ color: 'var(--k1-text-primary)' }}>
                  {snapshot.nextStopLabel}
                </span>
              </div>

              {snapshot.nearbyLandmarkName && !snapshot.hasArrived && (
                <div
                  data-testid="hud-landmark-hint"
                  className="text-[11px] flex items-center gap-1 truncate"
                  style={{ color: 'var(--k1-emerald)' }}
                >
                  <Landmark className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {simpleMode
                      ? `Pass near: ${snapshot.nearbyLandmarkName}`
                      : `Landmark ahead: ${snapshot.nearbyLandmarkName}`}
                  </span>
                </div>
              )}

              {snapshot.nextInterchange && !snapshot.hasArrived && (
                <div
                  data-testid="hud-next-interchange"
                  className="text-[11px] flex items-center gap-1 font-semibold truncate"
                  style={{ color: 'var(--k1-amber)' }}
                >
                  <Repeat className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {simpleMode
                      ? `Next change at ${snapshot.nextInterchange.stopName} → ${getFriendlyTransportLabel(snapshot.nextInterchange.nextMode)}`
                      : `Interchange: ${snapshot.nextInterchange.stopName} → ${snapshot.nextInterchange.nextMode.toUpperCase()} (${formatDistance(snapshot.nextInterchange.distanceAwayM)})`}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div
            className="text-right shrink-0 px-3 py-2 rounded-xl border"
            style={{
              backgroundColor: 'var(--k1-bg-surface)',
              borderColor: 'var(--k1-border)',
            }}
          >
            <div
              data-testid="hud-remaining-distance"
              className="text-base sm:text-lg font-black tabular-nums leading-none"
              style={{ color: 'var(--k1-primary)' }}
            >
              {formatDistance(snapshot.remainingDistanceM)}
            </div>
            <div
              className="text-[10px] font-bold mt-1 tabular-nums"
              style={{ color: 'var(--k1-amber)' }}
            >
              {snapshot.hasArrived ? 'Reached' : `~${snapshot.remainingMinutes} min left`}
            </div>
            <div className="text-[9px] mt-0.5 tabular-nums" style={{ color: 'var(--k1-text-muted)' }}>
              {Math.round(snapshot.progressPercent)}% {trackingMode === 'gps' ? 'GPS' : 'planned'}
            </div>
          </div>
        </div>

        {/* Honest Location Status / Fallback Alerts */}
        {gpsError && (
          <div
            className="text-[11px] rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 border"
            style={{
              backgroundColor: 'var(--k1-amber-soft)',
              borderColor: 'var(--k1-amber)',
              color: 'var(--k1-text-primary)',
            }}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--k1-amber)' }} />
            <span>{gpsError}</span>
          </div>
        )}
        {isOffCorridor && !gpsError && (
          <div
            className="text-[11px] rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 border"
            style={{
              backgroundColor: 'var(--k1-amber-soft)',
              borderColor: 'var(--k1-amber)',
              color: 'var(--k1-text-primary)',
            }}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--k1-amber)' }} />
            <span>
              You appear {formatDistance(snapshot.offRouteDistanceM)} from this corridor. Switch to Manual Step to review the route.
            </span>
          </div>
        )}

        {!collapsed && (
          <div className="pt-2.5 border-t space-y-2.5" style={{ borderColor: 'var(--k1-border)' }}>
            {/* Compact Multi-Stage Flow Strip */}
            {journey.legs.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-[10px] font-bold">
                {journey.legs.map((lg, i) => {
                  const isActive = i === snapshot.currentLegIndex;
                  const stageName =
                    lg.mode === 'walking'
                      ? 'Walk'
                      : lg.mode === 'auto'
                      ? 'Auto'
                      : lg.mode === 'metro'
                      ? lg.route_number || 'Metro'
                      : lg.mode === 'bus'
                      ? lg.route_number ? `Bus ${lg.route_number}` : 'Bus'
                      : lg.mode;
                  return (
                    <React.Fragment key={lg.leg_id || i}>
                      <span
                        className="px-2 py-0.5 rounded-full border whitespace-nowrap"
                        style={
                          isActive
                            ? {
                                backgroundColor: 'var(--k1-primary)',
                                borderColor: 'var(--k1-primary)',
                                color: '#FFFFFF',
                              }
                            : {
                                backgroundColor: 'var(--k1-bg-surface)',
                                borderColor: 'var(--k1-border)',
                                color: 'var(--k1-text-secondary)',
                              }
                        }
                      >
                        {stageName}
                      </span>
                      {i < journey.legs.length - 1 && (
                        <span style={{ color: 'var(--k1-text-muted)' }}>→</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Current Guidance Line */}
            <div
              className="text-xs px-3 py-2 rounded-xl border leading-snug flex items-start gap-2"
              style={{
                backgroundColor: 'var(--k1-bg-surface)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-primary)',
              }}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--k1-primary)' }} />
              <span>{snapshot.nextInstruction}</span>
            </div>

            {/* Advanced Mode Interactive Segment Strip */}
            {!simpleMode && journey.legs.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {journey.legs.map((leg, i) => {
                  const isActiveLeg = i === snapshot.currentLegIndex;
                  return (
                    <button
                      key={leg.leg_id || i}
                      type="button"
                      onClick={() => {
                        setTrackingMode('manual');
                        setManualTraveledM(nav.legStartDistancesM[i] ?? 0);
                      }}
                      className="px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      style={{
                        backgroundColor: isActiveLeg ? 'var(--k1-primary)' : 'var(--k1-bg-surface)',
                        borderColor: isActiveLeg ? 'var(--k1-primary)' : 'var(--k1-border)',
                        color: isActiveLeg ? '#FFFFFF' : 'var(--k1-text-secondary)',
                      }}
                    >
                      <ModeIcon mode={leg.mode} className="w-3 h-3" />
                      <span>
                        {i + 1}. {leg.from_stop.split('(')[0].trim()}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Mode Switcher: Honest Manual Step Follow vs Opt-in Live GPS */}
            <div className="flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-2 text-[11px] pt-0.5">
              <div
                className="flex items-center gap-1 p-1 rounded-lg border"
                style={{
                  backgroundColor: 'var(--k1-bg-surface)',
                  borderColor: 'var(--k1-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setGpsError(null);
                    setTrackingMode('manual');
                  }}
                  className="px-2 py-1 rounded-md font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  style={{
                    backgroundColor: trackingMode === 'manual' ? 'var(--k1-primary)' : 'transparent',
                    color: trackingMode === 'manual' ? '#FFFFFF' : 'var(--k1-text-secondary)',
                  }}
                >
                  <Navigation className="w-3 h-3" />
                  <span>{simpleMode ? 'Manual Guide' : 'Step Guide'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator === 'undefined' || !navigator.geolocation) {
                      setGpsError('GPS is not supported by this browser.');
                      return;
                    }
                    setGpsError(null);
                    setTrackingMode('gps');
                  }}
                  className="px-2 py-1 rounded-md font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  style={{
                    backgroundColor: trackingMode === 'gps' ? 'var(--k1-emerald)' : 'transparent',
                    color: trackingMode === 'gps' ? '#FFFFFF' : 'var(--k1-text-secondary)',
                  }}
                >
                  <LocateFixed className="w-3 h-3" />
                  <span>{simpleMode ? 'Use My GPS' : 'Live GPS'}</span>
                </button>
              </div>

              {trackingMode === 'manual' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!canStepPrev}
                    onClick={() => setManualTraveledM(stepStops[Math.max(0, activeStepIndex - 1)])}
                    aria-label="Previous step"
                    className="px-2 py-1 rounded-lg border font-bold flex items-center gap-0.5 disabled:opacity-40 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--k1-bg-surface)',
                      borderColor: 'var(--k1-border)',
                      color: 'var(--k1-text-primary)',
                    }}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>{simpleMode ? 'Back' : 'Prev'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canStepNext}
                    onClick={() =>
                      setManualTraveledM(
                        stepStops[Math.min(stepStops.length - 1, activeStepIndex + 1)]
                      )
                    }
                    aria-label="Next step"
                    data-testid="hud-next-step-btn"
                    className="px-2.5 py-1 rounded-lg font-bold text-white flex items-center gap-0.5 disabled:opacity-40 cursor-pointer"
                    style={{ backgroundColor: 'var(--k1-primary)' }}
                  >
                    <span>Next Step</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  {manualTraveledM > 0 && (
                    <button
                      type="button"
                      onClick={() => setManualTraveledM(0)}
                      title="Reset to start"
                      aria-label="Reset to start"
                      className="p-1.5 rounded-lg border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--k1-bg-surface)',
                        borderColor: 'var(--k1-border)',
                        color: 'var(--k1-text-primary)',
                      }}
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return hudContent;
  return createPortal(hudContent, document.body);
};
