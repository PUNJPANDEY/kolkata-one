export type ReportCategory =
  | 'location_road_match'
  | 'wrong_fare'
  | 'missing_route'
  | 'wrong_stop_details'
  | 'relocated_or_closed_stop'
  | 'other';

export interface CommunityReport {
  id: string;
  category: ReportCategory;
  corridorOrLocation: string;
  details: string;
  createdAt: string;
  status: 'Community Reported';
}

const REPORTS_KEY = 'kolkata_one_community_reports_v1';
const GITHUB_ISSUES_NEW = 'https://github.com/PUNJPANDEY/kolkata-one/issues/new';

export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  location_road_match: 'Incorrect location or road matching',
  wrong_fare: 'Wrong or outdated fare information',
  missing_route: 'Missing bus, auto, or transit route',
  wrong_stop_details: 'Incorrect stop or station details',
  relocated_or_closed_stop: 'Relocated or unavailable stop/station',
  other: 'Other route-planning problem',
};

export function getCommunityReports(): CommunityReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function submitLocalCommunityReport(
  category: ReportCategory,
  corridorOrLocation: string,
  details: string
): CommunityReport {
  const entry: CommunityReport = {
    id: `rep_${Date.now()}`,
    category,
    corridorOrLocation: corridorOrLocation.trim(),
    details: details.trim(),
    createdAt: new Date().toISOString(),
    status: 'Community Reported',
  };
  const next = [entry, ...getCommunityReports()].slice(0, 25);
  try {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return entry;
}

export function buildGitHubIssueDraftUrl(report: CommunityReport): string {
  const title = `[Route Feedback] ${REPORT_CATEGORY_LABELS[report.category]}: ${report.corridorOrLocation || 'Kolkata One'}`;
  const body = [
    `### Category`,
    REPORT_CATEGORY_LABELS[report.category],
    ``,
    `### Location / Corridor`,
    report.corridorOrLocation || 'Not specified',
    ``,
    `### Observed Issue`,
    report.details,
    ``,
    `_Submitted via Kolkata One Feedback (${report.createdAt})_`,
  ].join('\n');
  return `${GITHUB_ISSUES_NEW}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}
