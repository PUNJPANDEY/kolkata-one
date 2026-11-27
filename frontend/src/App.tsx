import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { DashboardPage } from './pages/DashboardPage';
import { JourneyPlannerPage } from './pages/JourneyPlannerPage';
import { ExploreLocationsPage } from './pages/ExploreLocationsPage';
import { MyJourneysPage } from './pages/MyJourneysPage';
import { MobilityInsightsPage } from './pages/MobilityInsightsPage';
import { AboutPage } from './pages/AboutPage';
import { fetchLocations, FALLBACK_LOCATIONS } from './services/api';
import { hubToPlacePoint } from './services/locationService';
import { LocationItem, PlacePoint } from './types';
import { KolkataSceneBackdrop } from './components/KolkataSceneBackdrop';
import { Footer } from './components/Footer';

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

  useEffect(() => {
    async function load() {
      const data = await fetchLocations();
      if (data && data.length > 0) {
        setLocations(data);
      }
    }
    load();
  }, []);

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
      </main>

      <Footer
        onNavigate={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}

export default App;
