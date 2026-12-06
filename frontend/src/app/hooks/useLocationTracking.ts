
import { useEffect, useRef, useState } from "react";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const LOCATION_UPDATE_INTERVAL = 5000;

type RescuerLocation = {
  latitude: number;
  longitude: number;
  accuracy: number;
};

export function useLocationTracking(
  rescuerId: string | null | undefined,
  rescuerName: string | null | undefined,
  enabled: boolean = true
) {
  const [currentLocation, setCurrentLocation] =
    useState<RescuerLocation | null>(null);

  const watchIdRef = useRef<number | null>(null);

  const intervalIdRef =
    useRef<ReturnType<typeof setInterval> | null>(null);

  const currentLocationRef =
    useRef<RescuerLocation | null>(null);

  useEffect(() => {
    if (!enabled || !rescuerId) {
      console.log("Location tracking disabled or no rescuerId");
      return;
    }

    if (!navigator.geolocation) {
      console.error("Geolocation API not supported");
      return;
    }

    console.log(`Starting high-accuracy GPS for ${rescuerId}`);

    // ============================================
    // HIGH ACCURACY LIVE GPS TRACKING
    // ============================================

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const {
          latitude,
          longitude,
          accuracy,
        } = position.coords;

        const location: RescuerLocation = {
          latitude,
          longitude,
          accuracy,
        };

        currentLocationRef.current = location;
        setCurrentLocation(location);

        console.log("LIVE GPS LOCATION:", {
          latitude,
          longitude,
          accuracy: `${Math.round(accuracy)} metres`,
        });

        if (accuracy <= 20) {
          console.log("Excellent GPS accuracy");
        } else if (accuracy <= 50) {
          console.log("Good GPS accuracy");
        } else {
          console.warn(
            `GPS accuracy is approximately ${Math.round(accuracy)} metres. Waiting for a better GPS fix.`
          );
        }
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            console.error(
              "Location permission denied. Allow location access in browser settings."
            );
            break;

          case error.POSITION_UNAVAILABLE:
            console.error("GPS location unavailable");
            break;

          case error.TIMEOUT:
            console.error("GPS request timed out");
            break;

          default:
            console.error("Geolocation error:", error.message);
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 20000,
      }
    );

    // ============================================
    // SEND LATEST LOCATION TO BACKEND
    // ============================================

    intervalIdRef.current = setInterval(async () => {
      const location = currentLocationRef.current;

      if (!location) {
        console.log("Waiting for initial GPS location...");
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/rescuer-location`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              rescuerId,
              rescuerName: rescuerName || "Unknown Rescuer",
              latitude: location.latitude,
              longitude: location.longitude,
              accuracy: location.accuracy,
              status: "ONLINE",
              timestamp: new Date().toISOString(),
            }),
          }
        );

        if (!response.ok) {
          const errorText = await response.text();

          console.error(
            "Location update failed:",
            response.status,
            errorText
          );

          return;
        }

        console.log("LOCATION SENT SUCCESSFULLY:", {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: `${Math.round(location.accuracy)} metres`,
        });
      } catch (error) {
        console.error("Error sending location:", error);
      }
    }, LOCATION_UPDATE_INTERVAL);

    // ============================================
    // CLEANUP
    // ============================================

    return () => {
      console.log("Stopping GPS location tracking");

      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(
          watchIdRef.current
        );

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
