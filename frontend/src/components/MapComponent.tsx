import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Coordinates, JourneyOption, LocationItem } from '../types';
import { getModeConfig } from '../services/transportModes';

interface MapComponentProps {
  origin?: LocationItem | null;
  destination?: LocationItem | null;
  allLocations?: LocationItem[];
  selectedJourney?: JourneyOption | null;
  activeNavPosition?: Coordinates | null;
  pickTarget?: 'origin' | 'destination' | null;
  onMapPick?: (coords: Coordinates) => void;
  height?: string;
  onSelectLocation?: (loc: LocationItem) => void;
}

export const MapComponent: React.FC<MapComponentProps> = ({
  origin,
  destination,
  allLocations = [],
  selectedJourney,
  activeNavPosition,
  pickTarget = null,
  onMapPick,
  height = '460px',
  onSelectLocation,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const navMarkerRef = useRef<L.CircleMarker | null>(null);
  const pickCallbackRef = useRef(onMapPick);
  const pickTargetRef = useRef(pickTarget);

  useEffect(() => {
    pickCallbackRef.current = onMapPick;
    pickTargetRef.current = pickTarget;
  }, [onMapPick, pickTarget]);

  // Initialize Leaflet Map once with CartoDB Dark Matter tiles
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [22.576, 88.388],
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a> | KOLKATA ONE',
        maxZoom: 19,
      }).addTo(map);

      map.on('click', (e: L.LeafletMouseEvent) => {
        if (pickTargetRef.current && pickCallbackRef.current) {
          pickCallbackRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
        }
      });

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        navMarkerRef.current = null;
      }
    };
  }, []);

  // Draw Hubs, Origin/Destination Pins, and Animated Polylines
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layers = layerGroupRef.current;
    if (!map || !layers) return;

    layers.clearLayers();
    const bounds = L.latLngBounds([]);

    // 1. Background network hubs
    allLocations.forEach((loc) => {
      const isOrigin = origin?.id === loc.id;
      const isDest = destination?.id === loc.id;
      if (isOrigin || isDest) return;

      let markerColor = '#64748B';
      if (loc.category === 'metro_station') markerColor = '#06D6C8';
      else if (loc.category === 'ferry_ghat') markerColor = '#38BDF8';
      else if (loc.category === 'railway_terminal') markerColor = '#93C5FD';
      else if (loc.category === 'tech_park') markerColor = '#F59E0B';

      const marker = L.circleMarker([loc.coordinates.lat, loc.coordinates.lng], {
        radius: 5,
        fillColor: markerColor,
        color: '#070D19',
        weight: 1.5,
        opacity: 0.9,
        fillOpacity: 0.85,
      });

      marker.bindPopup(`
        <div style="font-family: inherit; font-size: 12px; min-width: 170px;">
          <div style="font-weight: 700; color: #F1F5F9;">${loc.name}</div>
          <div style="font-size: 10px; color: #06D6C8; text-transform: uppercase; margin: 2px 0 6px;">
            ${loc.zone} • ${loc.category.replace('_', ' ')}
          </div>
          <div style="font-size: 11px; color: #94A3B8;">${loc.description.slice(0, 90)}...</div>
        </div>
      `);

      if (onSelectLocation) {
        marker.on('click', () => onSelectLocation(loc));
      }
      layers.addLayer(marker);
      bounds.extend([loc.coordinates.lat, loc.coordinates.lng]);
    });

    // 2. Origin & Destination pins
    if (origin) {
      const origMarker = L.circleMarker([origin.coordinates.lat, origin.coordinates.lng], {
        radius: 10,
        fillColor: '#06D6C8',
        color: '#070D19',
        weight: 3,
        opacity: 1,
        fillOpacity: 1,
      });
      origMarker.bindPopup(`<b>Origin:</b> ${origin.name}`);
      layers.addLayer(origMarker);
      bounds.extend([origin.coordinates.lat, origin.coordinates.lng]);
    }

    if (destination) {
      const destMarker = L.circleMarker(
        [destination.coordinates.lat, destination.coordinates.lng],
        {
          radius: 10,
          fillColor: '#E14D43',
          color: '#070D19',
          weight: 3,
          opacity: 1,
          fillOpacity: 1,
        }
      );
      destMarker.bindPopup(`<b>Destination:</b> ${destination.name}`);
      layers.addLayer(destMarker);
      bounds.extend([destination.coordinates.lat, destination.coordinates.lng]);
    }

    // 3. Route Polylines with subtle draw animation
    if (selectedJourney && selectedJourney.legs.length > 0) {
      const routeBounds = L.latLngBounds([]);

      selectedJourney.legs.forEach((leg, index) => {
        const modeCfg = getModeConfig(leg.mode);
        const pathCoords: [number, number][] =
          leg.geometry && leg.geometry.length >= 2
            ? leg.geometry
            : [
                [leg.from_coordinates.lat, leg.from_coordinates.lng],
                [leg.to_coordinates.lat, leg.to_coordinates.lng],
              ];

        pathCoords.forEach((pt) => routeBounds.extend(pt));

        const dashArray =
          leg.mode === 'walking' ? '5, 6' : leg.mode === 'ferry' ? '7, 6' : undefined;

        const polyline = L.polyline(pathCoords, {
          color: modeCfg.color,
          weight: leg.mode === 'walking' ? 4 : 6,
          opacity: 0.92,
          dashArray,
          className: dashArray ? undefined : 'k1-route-line',
        });

        polyline.bindPopup(`
          <div style="font-family: inherit; font-size: 12px;">
            <div style="font-weight: 700; color: #F1F5F9;">Leg ${index + 1}: ${leg.line_name}</div>
            <div style="color: #94A3B8; font-size: 11px;">${leg.from_stop} → ${leg.to_stop}</div>
            <div style="margin-top: 4px; font-weight: 700; color: #F59E0B;">
              ${leg.duration_minutes} min • ₹${leg.fare_inr} • ${leg.status_label}
            </div>
          </div>
        `);
        layers.addLayer(polyline);

        const transferNode = L.circleMarker(pathCoords[0], {
          radius: 6,
          fillColor: '#070D19',
          color: modeCfg.color,
          weight: 3,
          fillOpacity: 1,
        });
        transferNode.bindPopup(`<b>${leg.from_stop}</b><br/><span style="font-size:11px;">${leg.line_name}</span>`);
        layers.addLayer(transferNode);
      });

      if (routeBounds.isValid()) {
        map.fitBounds(routeBounds, { padding: [45, 45], maxZoom: 15 });
      }
    } else if (origin && destination) {
      const pairBounds = L.latLngBounds([
        [origin.coordinates.lat, origin.coordinates.lng],
        [destination.coordinates.lat, destination.coordinates.lng],
      ]);
      map.fitBounds(pairBounds, { padding: [55, 55], maxZoom: 14 });
    } else if (origin) {
      map.setView([origin.coordinates.lat, origin.coordinates.lng], 14);
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [35, 35] });
    }
  }, [origin, destination, allLocations, selectedJourney, onSelectLocation]);

  // Live Navigation Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!activeNavPosition) {
      if (navMarkerRef.current) {
        navMarkerRef.current.remove();
        navMarkerRef.current = null;
      }
      return;
    }

    if (!navMarkerRef.current) {
      navMarkerRef.current = L.circleMarker([activeNavPosition.lat, activeNavPosition.lng], {
        radius: 9,
        fillColor: '#06D6C8',
        color: '#FFFFFF',
        weight: 3.5,
        fillOpacity: 1,
        pane: 'markerPane',
      }).addTo(map);
      navMarkerRef.current.bindTooltip('You are here', { direction: 'top' });
    } else {
      navMarkerRef.current.setLatLng([activeNavPosition.lat, activeNavPosition.lng]);
    }
  }, [activeNavPosition]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-800 shadow-xl bg-[#0D1627]">
      <div
        ref={mapContainerRef}
        style={{ height }}
        className={`z-0 ${pickTarget ? 'cursor-crosshair' : ''}`}
      />

      {/* Map Pick Instruction Banner */}
      {pickTarget && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[450] bg-[#070D19]/95 text-white px-4 py-2 rounded-full text-xs font-bold shadow-lg border border-[#06D6C8]/60 flex items-center gap-2 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-[#06D6C8] animate-ping" />
          <span>
            Tap anywhere on map to set {pickTarget === 'origin' ? 'Origin' : 'Destination'}
          </span>
        </div>
      )}

      {/* Legend Bar */}
      <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-[400] bg-[#070D19]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/80 shadow-md text-[11px] flex flex-wrap items-center gap-2.5 text-[#F1F5F9]">
        <span className="flex items-center gap-1 font-semibold">
          <span className="w-2.5 h-2.5 rounded-full bg-[#06D6C8]" /> Metro
        </span>
        <span className="flex items-center gap-1 font-semibold">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> Bus
        </span>
        <span className="flex items-center gap-1 font-semibold">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FBBF24]" /> Taxi
        </span>
        <span className="flex items-center gap-1 font-semibold">
          <span className="w-2.5 h-2.5 rounded-full bg-[#A78BFA]" /> Auto
        </span>
        <span className="flex items-center gap-1 font-semibold">
          <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" /> Ferry
        </span>
        <span className="flex items-center gap-1 font-semibold">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E14D43]" /> Tram
        </span>
      </div>
    </div>
  );
};
