import { PlacePoint } from '../types';

const RECENT_KEY = 'kolkata_one_recent_journeys_v1';

export interface RecentJourneyItem {
  id: string;
  origin: PlacePoint;
  destination: PlacePoint;
  searchedAt: string;
}

export function getRecentJourneys(): RecentJourneyItem[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordRecentJourney(origin: PlacePoint, destination: PlacePoint): RecentJourneyItem[] {
  const existing = getRecentJourneys().filter(
    (item) =>
      !(
        item.origin.name === origin.name &&
        item.destination.name === destination.name
      )
  );
  const next: RecentJourneyItem[] = [
    {
      id: `${Date.now()}`,
      origin,
      destination,
      searchedAt: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 8);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function removeRecentJourney(id: string): RecentJourneyItem[] {
  const next = getRecentJourneys().filter((x) => x.id !== id);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
