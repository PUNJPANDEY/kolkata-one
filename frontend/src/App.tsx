import React, { useState, useEffect } from 'react';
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
import { LocationItem } from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('landing');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [locations, setLocations] = useState<LocationItem[]>(FALLBACK_LOCATIONS);
  const [plannerOrigin, setPlannerOrigin] = useState<string>('howrah_station');
  const [plannerDestination, setPlannerDestination] = useState<string>('sector_v_metro');

  // Load locations on mount
  useEffect(() => {
    async function load() {
      try {
        const data = await fetchLocations();
        if (data && data.length > 0) {
          setLocations(data);
        }
      } catch (err) {
        console.warn('Using fallback locations in App:', err);
      }
    }
    load();
  }, []);

  // Cross-page navigation handlers
  const handleQuickRoute = (origId: string, destId: string) => {
    setPlannerOrigin(origId);
    setPlannerDestination(destId);
    setActiveTab('planner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'landing': return 'Overview & Vision';
      case 'dashboard': return 'Urban Mobility Dashboard';
      case 'planner': return 'Smart Journey Planner';
      case 'explore': return 'Transit Network Explorer';
      case 'saved': return 'My Saved Commutes';
      case 'insights': return 'Mobility Gap Intelligence';
      case 'about': return 'About Team AKYA';
      default: return 'KOLKATA ONE';
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] flex text-[#172B4D]">
      {/* Responsive Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-72 min-w-0">
        {/* Top Navbar */}
        <Navbar
          onToggleSidebar={() => setMobileSidebarOpen(prev => !prev)}
          activeTabTitle={getTabTitle()}
          onOpenPlanner={() => setActiveTab('planner')}
        />

        {/* Page Content View */}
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
              onQuickRoute={handleQuickRoute}
              onOpenPlanner={() => setActiveTab('planner')}
              allLocations={locations}
            />
          )}

          {activeTab === 'planner' && (
            <JourneyPlannerPage
              key={`${plannerOrigin}_${plannerDestination}`}
              allLocations={locations}
              initialOriginId={plannerOrigin}
              initialDestinationId={plannerDestination}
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
            <MobilityInsightsPage />
          )}

          {activeTab === 'about' && (
            <AboutPage />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
