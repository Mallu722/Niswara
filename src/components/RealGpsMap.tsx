import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, MapPin, Navigation2, RefreshCw } from 'lucide-react';
import type { RealLocation } from '../types';

interface RealGpsMapProps {
  location: RealLocation;
  isEmergency: boolean;
  onRefreshLocation?: () => void;
}

export const RealGpsMap: React.FC<RealGpsMapProps> = ({
  location,
  isEmergency,
  onRefreshLocation,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const towerMarkerRef = useRef<L.Marker | null>(null);
  const towerCircleRef = useRef<L.Circle | null>(null);
  const towerLineRef = useRef<L.Polyline | null>(null);

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [location.lat, location.lng],
        zoom: 16,
        zoomControl: false,
        attributionControl: false,
      });

      // 100% Free OpenStreetMap standard tile layer (Zero API keys required, never blocked)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        subdomains: ['a', 'b', 'c'],
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update marker position & pulsing circle whenever location or emergency state changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const latLng: L.LatLngExpression = [location.lat, location.lng];

    // Smooth pan to location
    map.setView(latLng, map.getZoom() || 16, { animate: true });

    // Custom pulsing SVG Pin icon
    const markerHtml = `
      <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
        <div style="
          position: absolute;
          width: ${isEmergency ? '36px' : '24px'};
          height: ${isEmergency ? '36px' : '24px'};
          border-radius: 50%;
          background: ${isEmergency ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.35)'};
          animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
        "></div>
        <div style="
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: ${isEmergency ? '#EF4444' : '#10B981'};
          border: 3px solid #FFFFFF;
          box-shadow: 0 4px 10px rgba(0,0,0,0.5);
          position: relative;
          z-index: 10;
        "></div>
      </div>
    `;

    const customIcon = L.divIcon({
      html: markerHtml,
      className: 'niswara-gps-pin',
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });

    if (markerRef.current) {
      markerRef.current.setLatLng(latLng);
      markerRef.current.setIcon(customIcon);
    } else {
      markerRef.current = L.marker(latLng, { icon: customIcon }).addTo(map);
    }

    // Accuracy Circle
    const accuracyRadius = Math.max(15, location.accuracy || 20);
    if (accuracyCircleRef.current) {
      accuracyCircleRef.current.setLatLng(latLng);
      accuracyCircleRef.current.setRadius(accuracyRadius);
      accuracyCircleRef.current.setStyle({
        color: isEmergency ? '#EF4444' : '#10B981',
        fillColor: isEmergency ? '#EF4444' : '#10B981',
        fillOpacity: isEmergency ? 0.2 : 0.1,
      });
    } else {
      accuracyCircleRef.current = L.circle(latLng, {
        radius: accuracyRadius,
        color: isEmergency ? '#EF4444' : '#10B981',
        fillColor: isEmergency ? '#EF4444' : '#10B981',
        fillOpacity: isEmergency ? 0.2 : 0.1,
        weight: 1.5,
      }).addTo(map);
    }

    // Nearest Active Cell Tower (Anti-Phone Switch-Off Marker)
    if (location.cellTower) {
      const towerLatLng: L.LatLngExpression = [location.cellTower.towerLat, location.cellTower.towerLng];
      const towerHtml = `
        <div style="position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer;" title="Nearest Cellular Base Station (CID: ${location.cellTower.cellId})">
          <div style="width: 28px; height: 28px; border-radius: 50%; background: #581C87; border: 2px solid #C084FC; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.6);">
            <span style="font-size: 14px;">🗼</span>
          </div>
          <div style="background: rgba(15, 23, 42, 0.95); border: 1px solid #C084FC; color: #E9D5FF; font-size: 8px; font-weight: 700; padding: 1px 4px; border-radius: 4px; white-space: nowrap; margin-top: 1px;">
            BTS Tower ${location.cellTower.distanceMeters}m
          </div>
        </div>
      `;

      const towerIcon = L.divIcon({
        html: towerHtml,
        className: 'niswara-tower-pin',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      if (towerMarkerRef.current) {
        towerMarkerRef.current.setLatLng(towerLatLng);
        towerMarkerRef.current.setIcon(towerIcon);
      } else {
        towerMarkerRef.current = L.marker(towerLatLng, { icon: towerIcon }).addTo(map);
      }

      // Coverage sector circle (650m radius)
      if (towerCircleRef.current) {
        towerCircleRef.current.setLatLng(towerLatLng);
      } else {
        towerCircleRef.current = L.circle(towerLatLng, {
          radius: location.cellTower.coverageRadiusMeters || 650,
          color: '#A855F7',
          fillColor: '#9333EA',
          fillOpacity: 0.08,
          weight: 1.2,
          dashArray: '4, 4',
        }).addTo(map);
      }

      // Dashed line from victim to tower
      if (towerLineRef.current) {
        towerLineRef.current.setLatLngs([latLng, towerLatLng]);
      } else {
        towerLineRef.current = L.polyline([latLng, towerLatLng], {
          color: '#C084FC',
          weight: 1.5,
          dashArray: '3, 6',
          opacity: 0.6,
        }).addTo(map);
      }
    }
  }, [location, isEmergency]);

  return (
    <div className="relative w-full h-[230px] rounded-xl overflow-hidden border border-slate-800 bg-[#070B14]">
      {/* Real Map Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Real Coordinates & Geocoded Address Bar */}
      <div className="absolute top-2 left-2 right-2 z-10 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-1.5 max-w-[85%]">
          <div className="bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-200 font-medium flex items-center gap-1.5 shadow-lg pointer-events-auto truncate">
            <MapPin className={`w-3.5 h-3.5 shrink-0 ${isEmergency ? 'text-red-400' : 'text-emerald-400'}`} />
            <span className="truncate">{location.address || `${location.lat.toFixed(4)}°, ${location.lng.toFixed(4)}°`}</span>
          </div>

          {location.cellTower && (
            <div className="hidden sm:flex items-center gap-1 bg-purple-950/90 backdrop-blur-md border border-purple-500/50 text-purple-200 text-[10px] px-2 py-1 rounded-lg shadow-lg pointer-events-auto font-mono">
              <span>🗼 BTS: {location.cellTower.cellId}</span>
            </div>
          )}
        </div>

        {onRefreshLocation && (
          <button
            onClick={onRefreshLocation}
            className="p-1.5 bg-slate-950/90 backdrop-blur-md border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-lg shadow-lg pointer-events-auto transition"
            title="Refresh GPS Position"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Bottom Telemetry Bar */}
      <div className="absolute bottom-2 left-2 right-2 z-10 flex items-center justify-between pointer-events-none text-[10px]">
        <div className="bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-lg px-2 py-0.5 text-slate-300 font-mono flex items-center gap-1.5 shadow-lg pointer-events-auto">
          <Crosshair className="w-3 h-3 text-amber-400" />
          <span>
            {location.lat.toFixed(5)}° N, {location.lng.toFixed(5)}° E
          </span>
          <span className="text-slate-500">• ±{location.accuracy}m</span>
        </div>

        <div className="bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-lg px-2 py-0.5 text-emerald-400 font-medium flex items-center gap-1 shadow-lg pointer-events-auto">
          <Navigation2 className="w-3 h-3 text-emerald-400" />
          <span>{location.speed !== null ? `${location.speed} km/h` : '0 km/h'}</span>
          <span className="text-slate-500 text-[9px] uppercase">
            ({location.isRealGps ? 'Live Device GPS' : 'Baseline'})
          </span>
        </div>
      </div>
    </div>
  );
};
