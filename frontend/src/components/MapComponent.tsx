import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { LocationItem, JourneyOption } from '../types';

interface MapComponentProps {
  origin?: LocationItem | null;
  destination?: LocationItem | null;
  allLocations?: LocationItem[];
  selectedJourney?: JourneyOption | null;
  height?: string;
  onSelectLocation?: (loc: LocationItem) => void;
}

export const MapComponent: React.FC<MapComponentProps> = ({
  origin,
  destination,
  allLocations = [],
  selectedJourney,
  height = '480px',
  onSelectLocation
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Centered on central Kolkata (between Howrah and Salt Lake)
      const map = L.map(mapContainerRef.current, {
        center: [22.5760, 88.3880],
        zoom: 12,
        zoomControl: true
      });

      // OpenStreetMap Tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | KOLKATA ONE',
        maxZoom: 18,
      }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);
      layerGroupRef.current = layerGroup;
      mapInstanceRef.current = map;
    }

    return () => {
      // Map cleanup on unmount
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Markers, Route Polylines, and Bounds
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layers = layerGroupRef.current;
    if (!map || !layers) return;

    layers.clearLayers();
    const bounds = L.latLngBounds([]);

    // 1. Draw Network Stations (if provided and no active route, or lightly in background)
    allLocations.forEach((loc) => {
      const isOrigin = origin?.id === loc.id;
      const isDest = destination?.id === loc.id;

      let markerColor = '#64748B';
      let radius = 6;
      let strokeColor = '#FFFFFF';

      if (loc.category === 'metro_station') markerColor = '#16B8A6';
      else if (loc.category === 'ferry_ghat') markerColor = '#0284C7';
      else if (loc.category === 'railway_terminal') markerColor = '#102A43';
      else if (loc.category === 'tech_park') markerColor = '#FFAA45';

      if (isOrigin) {
        markerColor = '#16A36A';
        radius = 11;
        strokeColor = '#D9F5EE';
      } else if (isDest) {
        markerColor = '#E11D48';
        radius = 11;
        strokeColor = '#FFE4E6';
      }

      const circleMarker = L.circleMarker([loc.coordinates.lat, loc.coordinates.lng], {
        radius,
        fillColor: markerColor,
        color: strokeColor,
        weight: isOrigin || isDest ? 3 : 1.5,
        opacity: 1,
        fillOpacity: isOrigin || isDest ? 1 : 0.8
      });

      const popupHtml = `
        <div style="font-family: inherit; font-size: 13px; line-height: 1.4; min-width: 170px;">
          <div style="font-weight: 700; color: #102A43; margin-bottom: 2px;">${loc.name}</div>
          <div style="font-size: 11px; color: #64748B; text-transform: uppercase; font-weight: 600; margin-bottom: 6px;">
            ${loc.zone} • ${loc.category.replace('_', ' ')}
          </div>
          <div style="font-size: 12px; color: #334155; margin-bottom: 8px;">${loc.description.slice(0, 95)}...</div>
          <div style="display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 6px;">
            ${loc.available_modes.map(m => `<span style="background: #E2E8F0; color: #1E293B; font-size: 10px; padding: 2px 6px; border-radius: 4px; font-weight: 600;">${m}</span>`).join('')}
          </div>
          <div style="font-size: 11px; color: ${loc.accessibility.wheelchair_accessible ? '#16A36A' : '#64748B'};">
            ${loc.accessibility.wheelchair_accessible ? '♿ Wheelchair Accessible' : 'Standard Accessibility'}
          </div>
        </div>
      `;

      circleMarker.bindPopup(popupHtml);
      if (onSelectLocation) {
        circleMarker.on('click', () => onSelectLocation(loc));
      }
      layers.addLayer(circleMarker);
      bounds.extend([loc.coordinates.lat, loc.coordinates.lng]);
    });

    // 2. Draw Selected Journey Polylines and Intermediate Stops
    if (selectedJourney && selectedJourney.legs.length > 0) {
      const routeBounds = L.latLngBounds([]);

      selectedJourney.legs.forEach((leg, index) => {
        const fromCoord: [number, number] = [leg.from_coordinates.lat, leg.from_coordinates.lng];
        const toCoord: [number, number] = [leg.to_coordinates.lat, leg.to_coordinates.lng];

        routeBounds.extend(fromCoord);
        routeBounds.extend(toCoord);

        // Mode-based line styling
        let color = '#16B8A6'; // metro default
        let dashArray = undefined;
        let weight = 6;

        if (leg.mode === 'bus') {
          color = '#FFAA45';
          weight = 5;
        } else if (leg.mode === 'ferry') {
          color = '#0284C7';
          weight = 6;
          dashArray = '6, 6';
        } else if (leg.mode === 'train') {
          color = '#102A43';
          weight = 6;
        } else if (leg.mode === 'walking') {
          color = '#64748B';
          weight = 4;
          dashArray = '4, 6';
        } else if (leg.mode === 'auto') {
          color = '#9333EA';
          weight = 5;
        }

        // Draw polyline leg
        const polyline = L.polyline([fromCoord, toCoord], {
          color,
          weight,
          opacity: 0.88,
          dashArray
        });

        polyline.bindPopup(`
          <div style="font-family: inherit; font-size: 13px;">
            <div style="font-weight: 700; color: #102A43;">Leg ${index + 1}: ${leg.line_name}</div>
            <div style="color: #64748B; font-size: 11px;">${leg.from_stop} → ${leg.to_stop}</div>
            <div style="margin-top: 4px; font-weight: 600; color: #0F172A;">
              ⏱ ${leg.duration_minutes} min • ₹${leg.fare_inr} • ${leg.crowd_status} crowd
            </div>
            <div style="margin-top: 4px; font-size: 11px; color: #475569;">${leg.instructions}</div>
          </div>
        `);
        layers.addLayer(polyline);

        // Add waypoint marker for leg endpoint
        const waypointMarker = L.circleMarker(fromCoord, {
          radius: 8,
          fillColor: '#FFFFFF',
          color: color,
          weight: 4,
          opacity: 1,
          fillOpacity: 1
        });
        waypointMarker.bindPopup(`<b>${leg.from_stop}</b><br/><span style="font-size:11px;color:#64748B;">Board ${leg.line_name}</span>`);
        layers.addLayer(waypointMarker);
      });

      // Fit map view to the active route with smooth animation
      if (routeBounds.isValid()) {
        map.fitBounds(routeBounds, { padding: [50, 50], maxZoom: 14 });
      }
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [origin, destination, allLocations, selectedJourney, onSelectLocation]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-white">
      <div ref={mapContainerRef} style={{ height }} className="z-0" />
      
      {/* Legend Badge Bar */}
      <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-[400] bg-white/95 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-200/80 shadow-md text-xs flex flex-wrap items-center gap-3 text-slate-700">
        <span className="font-semibold text-slate-900 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Kolkata Multimodal:
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#16B8A6]"></span> Metro
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FFAA45]"></span> Bus
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]"></span> Ferry
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#102A43]"></span> Train
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#9333EA]"></span> Auto Feeder
        </span>
      </div>
    </div>
  );
};
