
import { useEffect, useRef, useState } from 'react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const LOCATION_UPDATE_INTERVAL = 5000;

type RescuerLocation = {
  latitude: number;
  longitude: number;
};

export function useLocationTracking(
  rescuerId: string | null | undefined,
  rescuerName: string | null | undefined,
  enabled: boolean = true
) {
  const [currentLocation, setCurrentLocation] =
    useState<RescuerLocation | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const intervalIdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentLocationRef = useRef<RescuerLocation | null>(null);

  useEffect(() => {
    if (!enabled || !rescuerId) {
      console.log('🔴 Location tracking disabled or no rescuerId');
      return;
    }

    if (!navigator.geolocation) {
      console.error('❌ Geolocation API not supported');
      return;
    }

    console.log(
      `✅ Starting location tracking for ${rescuerId}`
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        const location = { latitude, longitude };

        currentLocationRef.current = location;
        setCurrentLocation(location);

        console.log(`📍 Live GPS: ${latitude}, ${longitude}`);
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            console.error('❌ Location permission denied');
            break;
          case error.POSITION_UNAVAILABLE:
            console.error('❌ Location unavailable');
            break;
          case error.TIMEOUT:
            console.error('❌ Location request timed out');
            break;
          default:
            console.error('❌ Geolocation error:', error.message);
        }
      },
      {
        enableHighAccuracy: false,
        maximumAge: 0,
        timeout: 10000,
      }
    );

    intervalIdRef.current = setInterval(async () => {
      const location = currentLocationRef.current;

      if (!location) {
        console.log('⏳ Waiting for initial GPS location...');
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/rescuer-location`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              rescuerId,
              rescuerName: rescuerName || 'Unknown Rescuer',
              latitude: location.latitude,
              longitude: location.longitude,
              status: 'ONLINE',
              timestamp: new Date().toISOString(),
            }),
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          console.error('❌ Location update failed:', errorData);
          return;
        }

        console.log(
          `✅ Location sent: ${location.latitude}, ${location.longitude}`
        );
      } catch (error) {
        console.error('❌ Error sending location:', error);
      }
    }, LOCATION_UPDATE_INTERVAL);

    return () => {
      console.log('🛑 Stopping location tracking');

      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      if (intervalIdRef.current !== null) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }

      currentLocationRef.current = null;
    };
  }, [rescuerId, rescuerName, enabled]);

  return currentLocation;
}
