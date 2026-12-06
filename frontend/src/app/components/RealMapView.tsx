
import React, { useEffect, useRef, useState } from "react";

import {
  GoogleMap,
  MarkerF,
  CircleF,
  InfoWindowF,
  useJsApiLoader,
} from "@react-google-maps/api";

import { SOSAlert } from "../data/mockData";
import { Badge } from "./Badge";

interface RealMapViewProps {
  alerts: SOSAlert[];
  activeAlertId: string | null;
  rescuerLocation: {
    latitude: number;
    longitude: number;
  } | null;
  onMarkerClick: (id: string) => void;
}

const TAMIL_NADU_CENTER = {
  lat: 11.1271,
  lng: 78.6569,
};

const mapContainerStyle = {
  width: "100%",
  height: "100%",
};

const isValidLocation = (lat: number, lng: number) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat >= 8 &&
  lat <= 14 &&
  lng >= 76 &&
  lng <= 81.5;

// ============================================
// AUTOMATIC SOS FOCUS
// ============================================

function MapFocus({
  alerts,
  activeAlertId,
  map,
  userInteractingRef,
}: {
  alerts: SOSAlert[];
  activeAlertId: string | null;
  map: google.maps.Map | null;
  userInteractingRef: React.MutableRefObject<boolean>;
}) {
  const lastFocusedAlertRef = useRef<string | null>(null);

  useEffect(() => {
    if (!map || !activeAlertId) return;

    // Stop automatic focus after manual map navigation
    if (userInteractingRef.current) return;

    // Avoid repeatedly focusing the same alert
    if (lastFocusedAlertRef.current === activeAlertId) return;

    const alert = alerts.find(
      (item) => item.id === activeAlertId
    );

    if (!alert) return;

    if (
      !isValidLocation(
        alert.location.lat,
        alert.location.lng
      )
    ) {
      return;
    }

    lastFocusedAlertRef.current = activeAlertId;

    map.panTo({
      lat: alert.location.lat,
      lng: alert.location.lng,
    });

    map.setZoom(17);

  }, [map, alerts, activeAlertId, userInteractingRef]);

  return null;
}

// ============================================
// REAL MAP VIEW
// ============================================

export function RealMapView({
  alerts,
  activeAlertId,
  rescuerLocation,
  onMarkerClick,
}: RealMapViewProps) {
  const [map, setMap] =
    useState<google.maps.Map | null>(null);

  const [selectedAlert, setSelectedAlert] =
    useState<SOSAlert | null>(null);

  const [addresses, setAddresses] =
    useState<Record<string, string>>({});

  const [loadingAddress, setLoadingAddress] =
    useState(false);

  const [showRescuerInfo, setShowRescuerInfo] =
    useState(false);

  const [manualNavigation, setManualNavigation] =
    useState(false);

  // Remembers whether the user manually moved the map
  const userInteractingRef = useRef(false);

  // Prevent duplicate address requests for the same alert
  const addressRequestsRef = useRef<Set<string>>(new Set());

  const apiKey =
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();

  const { isLoaded, loadError } = useJsApiLoader({
    id: "ars-google-maps",
    googleMapsApiKey: apiKey || "",
  });

  // ============================================
  // VALID LOCATIONS
  // ============================================

  const validAlerts = alerts.filter((alert) =>
    isValidLocation(
      alert.location.lat,
      alert.location.lng
    )
  );

  const validRescuerLocation =
    rescuerLocation &&
    isValidLocation(
      rescuerLocation.latitude,
      rescuerLocation.longitude
    )
      ? {
          lat: rescuerLocation.latitude,
          lng: rescuerLocation.longitude,
        }
      : null;

  // ============================================
  // MANUAL MAP NAVIGATION
  // ============================================

  const handleMapInteraction = () => {
    userInteractingRef.current = true;
    setManualNavigation(true);
  };

  // ============================================
  // MY LOCATION BUTTON
  // ============================================

  const goToMyLocation = () => {
    if (!map || !validRescuerLocation) return;

    // Keep manual mode enabled so future GPS updates
    // do not automatically move the map again.
    userInteractingRef.current = true;
    setManualNavigation(true);

    map.panTo(validRescuerLocation);
    map.setZoom(19);
  };

  // ============================================
  // NAVIGATION TO VICTIM
  // ============================================

  const getNavigationUrl = (alert: SOSAlert) => {
    const destination =
      `${alert.location.lat},${alert.location.lng}`;

    const origin = validRescuerLocation
      ? `&origin=${validRescuerLocation.lat},${validRescuerLocation.lng}`
      : "";

    return (
      `https://www.google.com/maps/dir/?api=1` +
      `&destination=${destination}` +
      origin +
      `&travelmode=driving`
    );
  };

  // ============================================
  // API KEY CHECK
  // ============================================

  if (!apiKey) {
    return (
      <MapMessage>
        Google Maps API key missing. Check frontend/.env.local.
      </MapMessage>
    );
  }

  if (loadError) {
    return (
      <MapMessage>
        Google Maps failed to load. Check API key, billing and API permissions.
      </MapMessage>
    );
  }

  if (!isLoaded || !window.google?.maps) {
    return (
      <MapMessage>
        Loading Google Hybrid Satellite Map...
      </MapMessage>
    );
  }

  // ============================================
  // GOOGLE MAP OPTIONS
  // ============================================

  const mapOptions: google.maps.MapOptions = {
    clickableIcons: false,
    fullscreenControl: true,
    gestureHandling: "greedy",

    mapTypeControl: true,
    mapTypeId: google.maps.MapTypeId.HYBRID,

    streetViewControl: false,
    zoomControl: true,

    minZoom: 5,
    maxZoom: 21,

    mapTypeControlOptions: {
      style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR,
      position: google.maps.ControlPosition.TOP_RIGHT,
      mapTypeIds: [
        google.maps.MapTypeId.ROADMAP,
        google.maps.MapTypeId.SATELLITE,
        google.maps.MapTypeId.HYBRID,
      ],
    },
  };

  // ============================================
  // SOS MARKER ICONS
  // ============================================

  const getMarkerIcon = (
    priority: string,
    status: string
  ): google.maps.Symbol => {
    const color =
      status === "Resolved"
        ? "#64748b"
        : priority === "High"
        ? "#ef4444"
        : priority === "Medium"
        ? "#f59e0b"
        : "#22c55e";

    return {
      path: google.maps.SymbolPath.CIRCLE,
      fillColor: color,
      fillOpacity: 0.95,
      strokeColor: "#ffffff",
      strokeWeight: 2,
      scale: 10,
    };
  };

  // ============================================
  // RESCUER GPS ICON
  // ============================================

  const rescuerMarkerIcon: google.maps.Symbol = {
    path: google.maps.SymbolPath.CIRCLE,
    fillColor: "#4285F4",
    fillOpacity: 1,
    strokeColor: "#FFFFFF",
    strokeWeight: 3,
    scale: 11,
  };

  const rescuerAccuracyOptions: google.maps.CircleOptions = {
    strokeColor: "#4285F4",
    strokeOpacity: 0.25,
    strokeWeight: 1,
    fillColor: "#4285F4",
    fillOpacity: 0.20,
    clickable: false,
    zIndex: 998,
  };

  const rescuerOuterGlowOptions: google.maps.CircleOptions = {
    strokeOpacity: 0,
    fillColor: "#4285F4",
    fillOpacity: 0.10,
    clickable: false,
    zIndex: 997,
  };

  // ============================================
  // OPENSTREETMAP ADDRESS LOOKUP
  // ============================================

  const handleMarkerClick = async (alert: SOSAlert) => {
    setSelectedAlert(alert);
    onMarkerClick(alert.id);

    // Explicitly move to selected SOS location
    if (map) {
      map.panTo({
        lat: alert.location.lat,
        lng: alert.location.lng,
      });

      map.setZoom(17);
    }

    // Use cached address if already fetched
    if (addresses[alert.id]) return;

    // Prevent duplicate requests
    if (addressRequestsRef.current.has(alert.id)) return;

    addressRequestsRef.current.add(alert.id);
    setLoadingAddress(true);

    try {
      const url = new URL(
        "https://nominatim.openstreetmap.org/reverse"
      );

      url.searchParams.set("format", "jsonv2");
      url.searchParams.set(
        "lat",
        String(alert.location.lat)
      );
      url.searchParams.set(
        "lon",
        String(alert.location.lng)
      );
      url.searchParams.set("zoom", "18");
      url.searchParams.set("addressdetails", "1");
      url.searchParams.set("accept-language", "en");

      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      if (response.status === 429) {
        throw new Error(
          "Address lookup limit reached. Please try again later."
        );
      }

      if (response.status === 403) {
        throw new Error(
          "OpenStreetMap access denied. Please try again later."
        );
      }

      if (!response.ok) {
        throw new Error(
          `Address service error: ${response.status}`
        );
      }

      const data = await response.json();

      if (!data?.address) {
        throw new Error(
          "No mapped address found near this GPS location."
        );
      }

      const address = data.address;

      const streetNumber =
        address.house_number || "";

      const streetName =
        address.road ||
        address.pedestrian ||
        address.residential ||
        address.footway ||
        address.path ||
        "";

      const building =
        address.building || "";

      const neighbourhood =
        address.neighbourhood ||
        address.suburb ||
        address.quarter ||
        address.city_district ||
        "";

      const locality =
        address.city ||
        address.town ||
        address.village ||
        address.municipality ||
        address.hamlet ||
        "";

      const district =
        address.state_district ||
        address.county ||
        "";

      const state =
        address.state || "";

      const postalCode =
        address.postcode || "";

      const country =
        address.country || "India";

      const streetLine = [
        building,
        [streetNumber, streetName]
          .filter(Boolean)
          .join(" "),
      ]
        .filter(Boolean)
        .join(", ");

      const addressParts = [
        streetLine,
        neighbourhood,
        locality,
        district ? `${district} District` : "",
        state,
        postalCode ? `PIN: ${postalCode}` : "",
        country,
      ].filter(Boolean);

      const finalAddress =
        addressParts.length > 0
          ? addressParts.join(", ")
          : data.display_name ||
            "No readable address found for these coordinates.";

      console.log(
        "OPENSTREETMAP ADDRESS:",
        finalAddress
      );

      console.log(
        "VICTIM GPS:",
        alert.location.lat,
        alert.location.lng
      );

      setAddresses((previous) => ({
        ...previous,
        [alert.id]: finalAddress,
      }));

    } catch (error) {
      console.error(
        "ADDRESS LOOKUP ERROR:",
        error
      );

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Unable to fetch victim address.";

      setAddresses((previous) => ({
        ...previous,
        [alert.id]: errorMessage,
      }));

    } finally {
      addressRequestsRef.current.delete(alert.id);
      setLoadingAddress(false);
    }
  };

  // ============================================
  // MAIN MAP
  // ============================================

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-700 shadow-inner relative z-0">

      <GoogleMap
        mapContainerStyle={mapContainerStyle}

        // IMPORTANT:
        // Keep center constant. Never bind it to live GPS.
        center={TAMIL_NADU_CENTER}

        zoom={validRescuerLocation ? 19 : 7}
        options={mapOptions}

        // Manual drag pauses automatic movement
        onDragStart={handleMapInteraction}

        // Manual zoom also pauses automatic movement
        onZoomChanged={handleMapInteraction}

        onLoad={(loadedMap) => {
          setMap(loadedMap);

          loadedMap.setMapTypeId(
            google.maps.MapTypeId.HYBRID
          );

          // Initial GPS focus only once when map loads
          if (validRescuerLocation) {
            loadedMap.panTo(validRescuerLocation);
            loadedMap.setZoom(19);
          }
        }}

        onUnmount={() => setMap(null)}
      >

        <MapFocus
          alerts={validAlerts}
          activeAlertId={activeAlertId}
          map={map}
          userInteractingRef={userInteractingRef}
        />

        {/* RESCUER LIVE GPS LOCATION */}

        {validRescuerLocation && (
          <>
            <CircleF
              center={validRescuerLocation}
              radius={65}
              options={rescuerOuterGlowOptions}
            />

            <CircleF
              center={validRescuerLocation}
              radius={35}
              options={rescuerAccuracyOptions}
            />

            <MarkerF
              position={validRescuerLocation}
              title="Your Live Location - Rescuer"
              icon={rescuerMarkerIcon}
              zIndex={1000}
              onClick={() => setShowRescuerInfo(true)}
            />
          </>
        )}

        {/* RESCUER LOCATION INFORMATION */}

        {showRescuerInfo && validRescuerLocation && (
          <InfoWindowF
            position={validRescuerLocation}
            onCloseClick={() => setShowRescuerInfo(false)}
          >
            <div className="p-2 text-slate-900 min-w-[150px]">

              <strong className="text-sm">
                Your Live Location
              </strong>

              <p className="text-xs mt-2">
                GPS: {validRescuerLocation.lat.toFixed(6)},{" "}
                {validRescuerLocation.lng.toFixed(6)}
              </p>

              <p className="text-xs mt-1 text-blue-600 font-semibold">
                Rescuer Position
              </p>

            </div>
          </InfoWindowF>
        )}

        {/* SOS MARKERS */}

        {validAlerts.map((alert) => (
          <MarkerF
            key={alert.id}
            position={{
              lat: alert.location.lat,
              lng: alert.location.lng,
            }}
            title={alert.id}
            icon={getMarkerIcon(
              alert.priority,
              alert.status
            )}
            onClick={() => handleMarkerClick(alert)}
          />
        ))}

        {/* SELECTED SOS DETAILS */}

        {selectedAlert && (
          <InfoWindowF
            position={{
              lat: selectedAlert.location.lat,
              lng: selectedAlert.location.lng,
            }}
            onCloseClick={() => setSelectedAlert(null)}
          >
            <div className="min-w-[220px] p-1 text-slate-900">

              <div className="flex justify-between items-center gap-2 mb-2">

                <strong>{selectedAlert.id}</strong>

                <Badge
                  variant={
                    selectedAlert.priority === "High"
                      ? "high"
                      : selectedAlert.priority === "Medium"
                      ? "medium"
                      : "low"
                  }
                  className="text-[10px] py-0"
                >
                  {selectedAlert.priority}
                </Badge>

              </div>

              <p className="text-xs mb-2">
                {selectedAlert.message}
              </p>

              <p className="text-xs mb-2">
                Battery: {selectedAlert.battery}%
              </p>

              <p className="text-xs font-semibold">
                Victim Address
              </p>

              <p className="text-xs mt-1">
                {loadingAddress
                  ? "Fetching victim address..."
                  : addresses[selectedAlert.id] ||
                    "Address not available"}
              </p>

              <p className="text-xs mt-2">
                Victim GPS:{" "}
                {selectedAlert.location.lat.toFixed(6)},{" "}
                {selectedAlert.location.lng.toFixed(6)}
              </p>

              {validRescuerLocation && (
                <p className="text-xs mt-2 text-blue-700 font-semibold">
                  Your GPS location is available
                </p>
              )}

              <a
                href={getNavigationUrl(selectedAlert)}
                target="_blank"
                rel="noopener noreferrer"
                className="block mt-3 rounded bg-blue-600 px-3 py-2 text-center text-xs font-bold text-white"
              >
                Navigate to Victim
              </a>

            </div>
          </InfoWindowF>
        )}

      </GoogleMap>

      {/* MY LOCATION BUTTON */}

      <button
        type="button"
        onClick={goToMyLocation}
        disabled={!validRescuerLocation}
        className="absolute top-4 left-4 z-20 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        📍 My Location
      </button>

      {/* MANUAL NAVIGATION STATUS */}

      {manualNavigation && (
        <div className="absolute top-16 left-4 z-20 rounded-md bg-slate-950/90 px-3 py-2 text-xs text-white shadow-lg">
          Manual map navigation
        </div>
      )}

      {/* OPENSTREETMAP ATTRIBUTION */}

      <div className="absolute bottom-1 right-2 z-10 rounded bg-white/90 px-2 py-1 text-[10px] text-slate-700">
        Address data ©{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline"
        >
          OpenStreetMap contributors
        </a>
      </div>

      {/* MAP LEGEND */}

      <div className="absolute bottom-5 left-4 z-10 rounded-lg border border-slate-600 bg-slate-950/90 p-3 text-xs text-white shadow-lg">

        <p className="font-bold mb-2">
          Map Legend
        </p>

        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full bg-blue-500 border border-white"></span>
          Your Live Location
        </div>

        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full bg-red-500 border border-white"></span>
          High Priority SOS
        </div>

        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full bg-amber-500 border border-white"></span>
          Medium Priority SOS
        </div>

        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-green-500 border border-white"></span>
          Low Priority SOS
        </div>

      </div>

    </div>
  );
}

// ============================================
// MAP LOADING / ERROR MESSAGE
// ============================================

function MapMessage({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#060913] px-6 text-center text-sm text-slate-300">
      {children}
    </div>
  );
}
