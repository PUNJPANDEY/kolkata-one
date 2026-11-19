import React, { useState, useEffect } from 'react';
import { 
  Bookmark, 
  Trash2, 
  ArrowRight, 
  Clock, 
  IndianRupee, 
  Train, 
  Navigation,
  PlusCircle,
  MapPin
} from 'lucide-react';
import { LocationItem } from '../types';

interface MyJourneysPageProps {
  onPlanRoute: (origId: string, destId: string) => void;
  locations: LocationItem[];
}

interface SavedRoute {
  id: string;
  name: string;
  originId: string;
  destinationId: string;
  note: string;
  preferredMode: string;
}

export const MyJourneysPage: React.FC<MyJourneysPageProps> = ({
  onPlanRoute,
  locations
}) => {
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>(() => {
    const local = localStorage.getItem('kolkata_one_saved_routes');
    if (local) {
      try { return JSON.parse(local); } catch (e) { }
    }
    return [
      {
        id: '1',
        name: 'Daily Office Commute (Howrah to Sector V)',
        originId: 'howrah_station',
        destinationId: 'sector_v_metro',
        note: 'Prefer direct Green Line underwater metro to avoid Howrah Bridge rush.',
        preferredMode: 'Metro'
      },
      {
        id: '2',
        name: 'Weekend River Crossing to Writers’ Building',
        originId: 'howrah_ghat',
        destinationId: 'mahakaran_metro',
        note: 'Ferry across Hooghly river into Fairlie Ghat + short morning walk.',
        preferredMode: 'Ferry'
      },
      {
        id: '3',
        name: 'College Boi Para Books & Coffee Hub',
        originId: 'esplanade_hub',
        destinationId: 'college_street',
        note: 'Heritage electric tram route 24 or quick walk.',
        preferredMode: 'Tram'
      }
    ];
  });

  const [newOrig, setNewOrig] = useState('howrah_station');
  const [newDest, setNewDest] = useState('sector_v_metro');
  const [newName, setNewName] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    localStorage.setItem('kolkata_one_saved_routes', JSON.stringify(savedRoutes));
  }, [savedRoutes]);

  const handleAdd = () => {
    if (!newName.trim()) return;
    const item: SavedRoute = {
      id: Date.now().toString(),
      name: newName.trim(),
      originId: newOrig,
      destinationId: newDest,
      note: 'Custom commuter bookmark',
      preferredMode: 'Multimodal'
    };
    setSavedRoutes([item, ...savedRoutes]);
    setNewName('');
    setIsAdding(false);
  };

  const handleDelete = (id: string) => {
    setSavedRoutes(savedRoutes.filter(r => r.id !== id));
  };

  const getLocationName = (id: string) => {
    const loc = locations.find(l => l.id === id);
    return loc ? loc.name : id.replace('_', ' ');
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold mb-2">
            <Bookmark className="w-3.5 h-3.5 text-teal-600" />
            <span>COMMUTER BOOKMARKS</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#102A43]">
            My Saved Kolkata Journeys
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Fast access to your regular daily routes and offline-accessible commute bookmarks.
          </p>
        </div>

        <button
          onClick={() => setIsAdding(!isAdding)}
          className="px-4 py-2.5 rounded-xl bg-[#102A43] hover:bg-[#173B57] text-white text-xs font-bold transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4 text-teal-400" />
          <span>{isAdding ? 'Cancel' : 'Bookmark New Route'}</span>
        </button>
      </div>

      {/* Add New Route Inline Drawer */}
      {isAdding && (
        <div className="bg-white rounded-2xl p-5 border border-teal-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-[#102A43]">Save a Custom Route</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Route Label</label>
              <input
                type="text"
                placeholder="e.g. Daily Tech Park Route"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Origin</label>
              <select
                value={newOrig}
                onChange={(e) => setNewOrig(e.target.value)}
                className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                {locations.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Destination</label>
              <select
                value={newDest}
                onChange={(e) => setNewDest(e.target.value)}
                className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              >
                {locations.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            onClick={handleAdd}
            className="px-5 py-2 rounded-xl bg-[#16B8A6] hover:bg-[#0D9488] text-white text-xs font-bold"
          >
            Save Route to Bookmarks
          </button>
        </div>
      )}

      {/* Routes List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {savedRoutes.map((route) => (
          <div
            key={route.id}
            className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-50 text-[#16B8A6] border border-teal-200">
                  {route.preferredMode}
                </span>
                <button
                  onClick={() => handleDelete(route.id)}
                  title="Remove Bookmark"
                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <h4 className="text-sm font-bold text-[#102A43] mb-2">
                {route.name}
              </h4>

              <div className="space-y-1 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <MapPin className="w-3 h-3 text-teal-600 shrink-0" />
                  <span className="truncate">{getLocationName(route.originId)}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <Navigation className="w-3 h-3 text-rose-600 shrink-0" />
                  <span className="truncate">{getLocationName(route.destinationId)}</span>
                </div>
              </div>

              {route.note && (
                <p className="text-[11px] text-slate-500 mt-2 italic">
                  "{route.note}"
                </p>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
              <button
                onClick={() => onPlanRoute(route.originId, route.destinationId)}
                className="px-4 py-2 rounded-xl bg-[#16B8A6] hover:bg-[#0D9488] text-white text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <span>Plan Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};
