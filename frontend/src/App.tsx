import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { JourneyPlannerPage } from './pages/JourneyPlannerPage';
import { ExploreLocationsPage } from './pages/ExploreLocationsPage';
import { MyJourneysPage } from './pages/MyJourneysPage';
import { MobilityInsightsPage } from './pages/MobilityInsightsPage';
import { AboutPage } from './pages/AboutPage';
import { fetchLocations, FALLBACK_LOCATIONS } from './services/api';
import { hubToPlacePoint } from './services/locationService';
import { LocationItem, PlacePoint } from './types';

const DEFAULT_ORIGIN: PlacePoint = hubToPlacePoint(FALLBACK_LOCATIONS[0]);
const DEFAULT_DEST: PlacePoint = hubToPlacePoint(
  FALLBACK_LOCATIONS.find((l) => l.id === 'sector_v_metro') || FALLBACK_LOCATIONS[1]
);

export function App() {
  const [activeTab, setActiveTab] = useState<string>('landing');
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

  const getTabTitle = () => {
    switch (activeTab) {
      case 'landing':
        return 'Overview & Vision';
      case 'dashboard':
        return 'Urban Mobility Hub';
      case 'planner':
        return 'Dynamic Journey Planner & HUD';
      case 'explore':
        return 'Transit & Location Explorer';
      case 'saved':
        return 'Saved Routes & Commutes';
      case 'insights':
        return 'Mobility Gap Intelligence';
      case 'about':
        return 'Architecture & Team AKYA';
      default:
        return 'KOLKATA ONE';
    }
  };

  return (
    <div className="min-h-dvh bg-[#070D19] flex text-[#F1F5F9]">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
      />

      <div className="flex-1 flex flex-col lg:pl-72 min-w-0">
        <Navbar
          onToggleSidebar={() => setMobileSidebarOpen((prev) => !prev)}
          activeTabTitle={getTabTitle()}
          onOpenPlanner={() => setActiveTab('planner')}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'landing' && (
            <LandingPage
              onPlanJourney={() => setActiveTab('planner')}
              onExploreMobility={() => setActiveTab('insights')}
              onExploreLocations={() => setActiveTab('explore')}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardPage
              onQuickRoute={handleQuickRouteById}
              onOpenPlanner={() => setActiveTab('planner')}
              allLocations={locations}
            />
          )}

          {activeTab === 'planner' && (
            <JourneyPlannerPage
              key={`${plannerOrigin.id}_${plannerDestination.id}`}
              allLocations={locations}
              initialOrigin={plannerOrigin}
              initialDestination={plannerDestination}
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

          {activeTab === 'insights' && <MobilityInsightsPage />}

          {activeTab === 'about' && <AboutPage />}
        </main>
      </div>
    </div>
  );
}

export default App;
