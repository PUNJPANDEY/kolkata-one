import { TransitMode } from '../types';

export interface TransportModeConfig {
  id: TransitMode;
  label: string;
  shortLabel: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  liveDataStatus: 'VERIFIED_SCHEDULE' | 'ROAD_ESTIMATED' | 'UNAVAILABLE_LIVE';
  statusNote: string;
}

export const TRANSPORT_MODES: Record<TransitMode, TransportModeConfig> = {
  metro: {
    id: 'metro',
    label: 'Metro Rail',
    shortLabel: 'Metro',
    color: '#06D6C8',
    bgClass: 'bg-cyan-500/15',
    textClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/30',
    liveDataStatus: 'VERIFIED_SCHEDULE',
    statusNote: 'Official KMRC/Metro distance-slab tariff; live train GPS feed unavailable',
  },
  bus: {
    id: 'bus',
    label: 'City Bus (WBTC)',
    shortLabel: 'Bus',
    color: '#F59E0B',
    bgClass: 'bg-amber-500/15',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-500/30',
    liveDataStatus: 'ROAD_ESTIMATED',
    statusNote: 'Estimated stage fare & surface travel time; live bus GPS unavailable',
  },
  taxi: {
    id: 'taxi',
    label: 'Yellow Taxi / Cab',
    shortLabel: 'Taxi',
    color: '#FBBF24',
    bgClass: 'bg-yellow-500/15',
    textClass: 'text-yellow-300',
    borderClass: 'border-yellow-500/30',
    liveDataStatus: 'ROAD_ESTIMATED',
    statusNote: 'OSRM road geometry & WB metered formula; live cab availability unavailable',
  },
  auto: {
    id: 'auto',
    label: 'Autorickshaw / Toto',
    shortLabel: 'Auto',
    color: '#A78BFA',
    bgClass: 'bg-violet-500/15',
    textClass: 'text-violet-300',
    borderClass: 'border-violet-500/30',
    liveDataStatus: 'ROAD_ESTIMATED',
    statusNote: 'Shared corridor feeder & tariff estimate; live queue unavailable',
  },
  tram: {
    id: 'tram',
    label: 'Heritage Tram',
    shortLabel: 'Tram',
    color: '#E14D43',
    bgClass: 'bg-rose-500/15',
    textClass: 'text-rose-300',
    borderClass: 'border-rose-500/30',
    liveDataStatus: 'VERIFIED_SCHEDULE',
    statusNote: 'Esplanade–College St corridor tariff; live tram location unavailable',
  },
  train: {
    id: 'train',
    label: 'Suburban Rail (EMU)',
    shortLabel: 'Rail',
    color: '#93C5FD',
    bgClass: 'bg-sky-500/15',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-500/30',
    liveDataStatus: 'VERIFIED_SCHEDULE',
    statusNote: 'Official ER/SER EMU fare slab; live rake delay unavailable',
  },
  ferry: {
    id: 'ferry',
    label: 'Hooghly River Ferry',
    shortLabel: 'Ferry',
    color: '#38BDF8',
    bgClass: 'bg-blue-500/15',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-500/30',
    liveDataStatus: 'VERIFIED_SCHEDULE',
    statusNote: 'Official WBTIDC jetty coordinates & crossing intervals',
  },
  walking: {
    id: 'walking',
    label: 'Walking',
    shortLabel: 'Walk',
    color: '#94A3B8',
    bgClass: 'bg-slate-500/15',
    textClass: 'text-slate-300',
    borderClass: 'border-slate-500/30',
    liveDataStatus: 'ROAD_ESTIMATED',
    statusNote: 'OSRM pedestrian network & ~4.5 km/h walk speed estimate',
  },
};

export const ALL_TRANSIT_MODES: TransportModeConfig[] = Object.values(TRANSPORT_MODES);

export function getModeConfig(mode: string): TransportModeConfig {
  const key = mode.toLowerCase() as TransitMode;
  return TRANSPORT_MODES[key] || TRANSPORT_MODES.bus;
}
