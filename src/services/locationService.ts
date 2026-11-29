import type { RealLocation } from '../types';
import { fetchNearestCellTower } from './cellTowerService';

type LocationCallback = (location: RealLocation) => void;
type ErrorCallback = (error: string) => void;

class LocationService {
  private watchId: number | null = null;
  private lastGeocodeTime: number = 0;
  private cachedAddress: string = '';
  private lastCoords: { lat: number; lng: number } | null = null;

  private defaultFallbackLocation: RealLocation = {
    lat: 18.5204,
    lng: 73.8567,
    accuracy: 25,
    speed: 0,
    heading: null,
    timestamp: Date.now(),
    address: 'Shivaji Nagar, Pune, Maharashtra, India',
    isRealGps: false,
    cellTower: {
      cellId: 49204,
      locationAreaCode: 14220,
      mobileCountryCode: 404,
      mobileNetworkCode: 861,
      carrierName: 'Jio 5G / Airtel 4G (National TRAI BTS Node)',
      towerName: 'BTS-PUN-CENTRAL-7281',
      towerLat: 18.5232,
      towerLng: 73.8595,
      distanceMeters: 280,
      azimuthDegrees: 122,
      coverageRadiusMeters: 650,
      timestamp: new Date().toISOString(),
      status: 'ACTIVE_LOCK_BEFORE_SHUTDOWN',
      note: 'Preserved under BSA 2023 Sec 63(4) for police search perimeter.',
    },
  };

  /**
   * Reverse geocodes latitude & longitude into a human-readable street address using OpenStreetMap Nominatim
   */
  async reverseGeocode(lat: number, lng: number): Promise<string> {
    const now = Date.now();
    // Cache lookup if within 50 meters and under 15 seconds old
    if (
      this.lastCoords &&
      Math.abs(this.lastCoords.lat - lat) < 0.0005 &&
      Math.abs(this.lastCoords.lng - lng) < 0.0005 &&
      now - this.lastGeocodeTime < 15000 &&
      this.cachedAddress
    ) {
      return this.cachedAddress;
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en-IN,en;q=0.9,hi;q=0.8',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        const addr = data.address || {};
        const road = addr.road || addr.street || addr.suburb || addr.neighbourhood || '';
        const city = addr.city || addr.town || addr.district || addr.state_district || '';
        const state = addr.state || '';
        const formatted = [road, city, state].filter(Boolean).join(', ') || data.display_name;

        this.lastGeocodeTime = now;
        this.lastCoords = { lat, lng };
        this.cachedAddress = formatted;
        return formatted;
      }
    } catch (e) {
      console.warn('Reverse geocode error:', e);
    }

    return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
  }

  /**
   * Acquires the current single GPS fix
   */
  async getCurrentLocation(): Promise<RealLocation> {
    if (!('geolocation' in navigator)) {
      return this.defaultFallbackLocation;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude, accuracy, speed, heading } = position.coords;
          const address = await this.reverseGeocode(latitude, longitude);
          const cellTower = await fetchNearestCellTower(latitude, longitude);

          resolve({
            lat: latitude,
            lng: longitude,
            accuracy: Math.round(accuracy),
            speed: speed ? Math.round(speed * 3.6) : null, // Convert m/s to km/h
            heading,
            timestamp: position.timestamp,
            address,
            isRealGps: true,
            cellTower,
          });
        },
        (error) => {
          console.warn('Geolocation error:', error.message);
          resolve(this.defaultFallbackLocation);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  }

  /**
   * Continuously watches GPS coordinates in real-time
   */
  startWatchingLocation(onLocation: LocationCallback, onError?: ErrorCallback): boolean {
    if (!('geolocation' in navigator)) {
      if (onError) onError('Geolocation not supported in this browser');
      onLocation(this.defaultFallbackLocation);
      return false;
    }

    this.stopWatching();

    this.watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude, accuracy, speed, heading } = pos.coords;
        const address = await this.reverseGeocode(latitude, longitude);
        const cellTower = await fetchNearestCellTower(latitude, longitude);

        onLocation({
          lat: latitude,
          lng: longitude,
          accuracy: Math.round(accuracy),
          speed: speed ? Math.round(speed * 3.6) : null,
          heading,
          timestamp: pos.timestamp,
          address,
          isRealGps: true,
          cellTower,
        });
      },
      (err) => {
        console.warn('watchPosition error:', err.message);
        if (onError) onError(err.message);
        onLocation(this.defaultFallbackLocation);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 3000,
      }
    );

    return true;
  }

  stopWatching() {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }
}

export const locationService = new LocationService();
