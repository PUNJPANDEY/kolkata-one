import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { DashboardPage } from './pages/DashboardPage';
import { JourneyPlannerPage } from './pages/JourneyPlannerPage';
import { ExploreLocationsPage } from './pages/ExploreLocationsPage';
import { MyJourneysPage } from './pages/MyJourneysPage';
import { MobilityInsightsPage } from './pages/MobilityInsightsPage';
import { AboutPage } from './pages/AboutPage';
import { SettingsPage } from './pages/SettingsPage';
import { fetchLocations, FALLBACK_LOCATIONS } from './services/api';
import { hubToPlacePoint } from './services/locationService';
import { LocationItem, PlacePoint } from './types';
import { KolkataSceneBackdrop } from './components/KolkataSceneBackdrop';
import { Footer } from './components/Footer';
import { UpdateBannerModal } from './components/UpdateBannerModal';
import { InAppUpdateNoticeModal } from './components/InAppUpdateNoticeModal';
import { WhatsNewModal } from './components/WhatsNewModal';
import { ReleaseAnnouncementModal } from './components/ReleaseAnnouncementModal';
import {
  AuthoritativeReleaseInfo,
  AvailableUpdateInfo,
  checkForAppUpdate,
  dismissUpdateForVersion,
  fetchAuthoritativeReleaseInfo,
  getInstalledAppInfo,
  isUpdateDismissedForVersion,
} from './services/updateService';
import {
  ACK_VERSION_KEY,
  CURRENT_APP_VERSION,
  getReleaseNoteForVersion,
  ReleaseNoteEntry,
} from './services/releaseNotes';
import { isNewerVersion } from './services/semver';

export function evaluateWhatsNewPrompt(installedVersion: string): ReleaseNoteEntry | null {
  try {
    const ack = localStorage.getItem(ACK_VERSION_KEY);
    const hasPriorAppState = Boolean(
      localStorage.getItem('kolkata_one_v2_saved_routes') ||
        localStorage.getItem('kolkata_one_simple_mode') ||
        localStorage.getItem('kolkata_one_theme')
    );

    if (!ack) {
      if (hasPriorAppState && isNewerVersion(installedVersion, '1.0.0')) {
        return getReleaseNoteForVersion(installedVersion);
      }
      // Fresh installation — silently record baseline version and do not interrupt onboarding
      localStorage.setItem(ACK_VERSION_KEY, installedVersion);
      return null;
    }

    if (isNewerVersion(installedVersion, ack)) {
      return getReleaseNoteForVersion(installedVersion);
    }
    return null;
  } catch {
    return null;
  }
}

const DEFAULT_ORIGIN: PlacePoint = hubToPlacePoint(FALLBACK_LOCATIONS[0]);
const DEFAULT_DEST: PlacePoint = hubToPlacePoint(
  FALLBACK_LOCATIONS.find((l) => l.id === 'sector_v_metro') || FALLBACK_LOCATIONS[1]
);

export function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [locations, setLocations] = useState<LocationItem[]>(FALLBACK_LOCATIONS);
  const [plannerOrigin, setPlannerOrigin] = useState<PlacePoint>(DEFAULT_ORIGIN);
  const [plannerDestination, setPlannerDestination] = useState<PlacePoint>(DEFAULT_DEST);

  const [installedVersion, setInstalledVersion] = useState<string>(CURRENT_APP_VERSION);
  const [isNativeAndroid, setIsNativeAndroid] = useState<boolean>(false);
  const [availableUpdate, setAvailableUpdate] = useState<AvailableUpdateInfo | null>(null);
  const [noticeUpdate, setNoticeUpdate] = useState<AvailableUpdateInfo | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState<boolean>(false);
  const [checkingUpdate, setCheckingUpdate] = useState<boolean>(false);
  const [updateStatusMsg, setUpdateStatusMsg] = useState<string | null>(null);
  const [whatsNewNote, setWhatsNewNote] = useState<ReleaseNoteEntry | null>(null);
  const [releaseAnnouncement, setReleaseAnnouncement] = useState<AuthoritativeReleaseInfo | null>(null);
  const [pwaUpdatedBanner, setPwaUpdatedBanner] = useState<boolean>(false);
  const [isNavigatingJourney, setIsNavigatingJourney] = useState<boolean>(false);

  useEffect(() => {
    async function load() {
      const data = await fetchLocations();
      if (data && data.length > 0) {
        setLocations(data);
      }
    }
    load();
  }, []);

  useEffect(() => {
    let active = true;

    const runPassiveUpdateCheck = async () => {
      const { update } = await checkForAppUpdate({ force: false });
      if (!active || !update?.hasUpdate) return;
      if (!isUpdateDismissedForVersion(update.latestVersion)) {
        setNoticeUpdate(update);
      }
    };

    (async () => {
      const info = await getInstalledAppInfo();
      if (!active) return;
      setInstalledVersion(info.versionName);
      setIsNativeAndroid(info.isNativeAndroid);
      const pendingNote = evaluateWhatsNewPrompt(info.versionName);
      if (pendingNote) setWhatsNewNote(pendingNote);

      await runPassiveUpdateCheck();
    })();

    const onPwaUpdate = () => setPwaUpdatedBanner(true);
    window.addEventListener('k1-pwa-updated', onPwaUpdate);

    const onResumeCheck = () => {
      if (document.visibilityState === 'visible') {
        runPassiveUpdateCheck().catch(() => undefined);
      }
    };
    document.addEventListener('visibilitychange', onResumeCheck);
    window.addEventListener('focus', onResumeCheck);

    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('update') === '1') {
      fetchAuthoritativeReleaseInfo().then((rel) => {
        if (active) setReleaseAnnouncement(rel);
      });
    }

    return () => {
      active = false;
      window.removeEventListener('k1-pwa-updated', onPwaUpdate);
      document.removeEventListener('visibilitychange', onResumeCheck);
      window.removeEventListener('focus', onResumeCheck);
    };
  }, []);

  const handleManualUpdateCheck = async () => {
    setCheckingUpdate(true);
    setUpdateStatusMsg(null);
    try {
      const { update, error } = await checkForAppUpdate({ force: true });
      if (error) {
        setUpdateStatusMsg(error);
      } else if (update?.hasUpdate) {
        setAvailableUpdate(update);
        setUpdateDismissed(false);
        setUpdateStatusMsg(`Kolkata One v${update.latestVersion} is available.`);
      } else {
        setUpdateStatusMsg(
          `You are on the latest release (v${installedVersion}).`
        );
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleAcknowledgeWhatsNew = () => {
    try {
      localStorage.setItem(ACK_VERSION_KEY, installedVersion);
    } catch {
      // Ignore storage failures
    }
    setWhatsNewNote(null);
  };

  const handleQuickRoute = (orig: PlacePoint, dest: PlacePoint) => {
    setPlannerOrigin(orig);
    setPlannerDestination(dest);
    setActiveTab('planner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickRouteById = (origId: string, destId: string) => {
    const orig = locations.find((l) => l.id === origId) || FALLBACK_LOCATIONS[0];
    const dest = locations.find((l) => l.id === destId) || FALLBACK_LOCATIONS[1];
    handleQuickRoute(hubToPlacePoint(orig), hubToPlacePoint(dest));
  };

  const showPlanner = activeTab === 'home' || activeTab === 'planner';

  return (
    <div className="min-h-dvh flex flex-col k1-paper-canvas relative">
      {/* Paper Fibre Grain Overlay */}
      <div className="k1-paper-grain" aria-hidden="true" />

      {/* Full-Screen Layered Animated Kolkata Heritage Scene Backdrop */}
      <KolkataSceneBackdrop />

      {/* Responsive Header & Mobile Drawer */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onToggleMobileMenu={() => setMobileSidebarOpen((p) => !p)}
        updateAvailableBadge={Boolean(availableUpdate?.hasUpdate && !updateDismissed)}
      />

      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
      />

      {/* Main Content */}
      <main className="flex-1 relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-16">
        {showPlanner && (
          <JourneyPlannerPage
            key={`${plannerOrigin.id}_${plannerDestination.id}`}
            allLocations={locations}
            initialOrigin={plannerOrigin}
            initialDestination={plannerDestination}
            showHero={activeTab === 'home'}
            onNavigationActiveChange={setIsNavigatingJourney}
          />
        )}

        {activeTab === 'transport' && (
          <DashboardPage
            onQuickRoute={handleQuickRouteById}
            onOpenPlanner={() => setActiveTab('planner')}
            allLocations={locations}
          />
        )}

        {activeTab === 'explore' && (
          <ExploreLocationsPage
            locations={locations}
            onSelectRoute={handleQuickRoute}
          />
        )}

        {activeTab === 'saved' && (
          <MyJourneysPage
            locations={locations}
            onPlanRoute={handleQuickRoute}
          />
        )}

        {activeTab === 'insights' && (
          <div className="space-y-10">
            <MobilityInsightsPage />
            <AboutPage />
          </div>
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            installedVersionLabel={installedVersion}
            checkingUpdate={checkingUpdate}
            updateStatusMessage={updateStatusMsg}
            onManualUpdateCheck={handleManualUpdateCheck}
            onOpenWhatsNew={() => setWhatsNewNote(getReleaseNoteForVersion(installedVersion))}
            onOpenReleaseAnnouncement={() => {
              fetchAuthoritativeReleaseInfo().then((rel) => setReleaseAnnouncement(rel));
            }}
          />
        )}
      </main>

      <Footer
        onNavigate={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {pwaUpdatedBanner && (
        <div
          className="fixed bottom-4 left-4 right-4 sm:right-auto z-[1070] rounded-2xl border px-4 py-2.5 text-xs flex flex-wrap items-center justify-between sm:justify-start gap-3 k1-overlay-surface k1-animate-modal"
          style={{
            backgroundColor: 'var(--k1-bg-overlay)',
            borderColor: 'var(--k1-emerald)',
            color: 'var(--k1-text-primary)',
            bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))',
          }}
        >
          <span className="font-bold">
            {isNavigatingJourney
              ? 'New web update ready — safe to reload once your journey ends.'
              : 'New web update ready.'}
          </span>
          {!isNavigatingJourney && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1 rounded-lg text-white font-extrabold cursor-pointer"
              style={{ backgroundColor: 'var(--k1-emerald)' }}
            >
              Reload
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              fetchAuthoritativeReleaseInfo().then((rel) => setReleaseAnnouncement(rel));
            }}
            className="font-bold underline cursor-pointer"
            style={{ color: 'var(--k1-primary)' }}
          >
            Release Info
          </button>
          <button
            type="button"
            onClick={() => setPwaUpdatedBanner(false)}
            className="font-bold cursor-pointer"
            style={{ color: 'var(--k1-text-muted)' }}
          >
            Dismiss
          </button>
        </div>
      )}

      {noticeUpdate?.hasUpdate && !isNavigatingJourney && !availableUpdate?.hasUpdate && !whatsNewNote && (
        <InAppUpdateNoticeModal
          update={noticeUpdate}
          onCheckForUpdates={() => {
            setNoticeUpdate(null);
            setActiveTab('settings');
            handleManualUpdateCheck();
          }}
          onMaybeLater={() => {
            dismissUpdateForVersion(noticeUpdate.latestVersion);
            setNoticeUpdate(null);
          }}
        />
      )}

      {availableUpdate?.hasUpdate && !updateDismissed && (
        <UpdateBannerModal
          update={availableUpdate}
          isNativeAndroid={isNativeAndroid}
          onDismissForSession={() => setUpdateDismissed(true)}
        />
      )}

      {whatsNewNote && (
        <WhatsNewModal
          note={whatsNewNote}
          onAcknowledge={handleAcknowledgeWhatsNew}
        />
      )}

      {releaseAnnouncement && (
        <ReleaseAnnouncementModal
          release={releaseAnnouncement}
          isNativeAndroid={isNativeAndroid}
          onClose={() => setReleaseAnnouncement(null)}
        />
      )}
    </div>
  );
}

export default App;
