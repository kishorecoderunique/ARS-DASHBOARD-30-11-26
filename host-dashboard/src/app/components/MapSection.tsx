
import { FC, Fragment, useEffect, useState } from "react";

import {
  GoogleMap,
  InfoWindowF,
  MarkerF,
  useJsApiLoader,
} from "@react-google-maps/api";

import { SOSAlert, Rescuer } from "../data";

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

interface MapSectionProps {
  alerts: SOSAlert[];
  rescuers: Rescuer[];
  selectedAlert: SOSAlert | null;
  locateRequest: number;
  selectedRescuer: Rescuer | null;
  searchLocation: string;
}

interface MapSectionCanvasProps extends MapSectionProps {
  apiKey: string;
  onMapError: (message: string) => void;
}

type OpenInfoWindow =
  | { type: "sos" | "rescuer"; id: string }
  | null;

const mapContainerStyle = {
  width: "100%",
  height: "100%",
};

const tamilNaduCenter = {
  lat: 11.1271,
  lng: 78.6569,
};

const mapOptions: google.maps.MapOptions = {
  clickableIcons: false,
  fullscreenControl: false,
  gestureHandling: "greedy",

  mapTypeControl: true,
  mapTypeControlOptions: {
    mapTypeIds: ["roadmap", "hybrid"],
  },

  mapTypeId: "hybrid",

  streetViewControl: true,
  zoomControl: true,

  minZoom: 5,
  maxZoom: 21,
  tilt: 0,
};

const isValidLocation = (lat: number, lng: number) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat >= -90 &&
  lat <= 90 &&
  lng >= -180 &&
  lng <= 180 &&
  !(lat === 0 && lng === 0);

// ============================================
// SOS MARKER ICON
// ============================================

const getAlertMarkerIcon = (
  status: SOSAlert["status"]
): google.maps.Symbol => {
  const color =
    status === "RESOLVED" ? "#22c55e" : "#ef4444";

  return {
    anchor: new google.maps.Point(0, 0),
    fillColor: color,
    fillOpacity: 0.95,
    path: google.maps.SymbolPath.CIRCLE,
    scale: 11,
    strokeColor: "#ffffff",
    strokeWeight: 2,
  };
};

// ============================================
// RESCUER MARKER ICON
// ============================================

const getRescuerMarkerIcon = (
  status: Rescuer["status"]
): google.maps.Symbol => {
  const color =
    status === "BUSY"
      ? "#f59e0b"
      : status === "ONLINE"
      ? "#3b82f6"
      : "#94a3b8";

  return {
    path: google.maps.SymbolPath.CIRCLE,
    fillColor: color,
    fillOpacity: 1,
    scale: 9,
    strokeColor: "#ffffff",
    strokeWeight: 2,
  };
};

// ============================================
// MAP SECTION CANVAS
// ============================================

function MapSectionCanvas({
  alerts,
  rescuers,
  selectedAlert,
  locateRequest,
  selectedRescuer,
  searchLocation,
  apiKey,
  onMapError,
}: MapSectionCanvasProps) {
  const { isLoaded, loadError } = useJsApiLoader({
    id: "ars-google-maps",
    googleMapsApiKey: apiKey,
  });

  const [map, setMap] =
    useState<google.maps.Map | null>(null);

  const [openInfoWindow, setOpenInfoWindow] =
    useState<OpenInfoWindow>(null);

  const [addresses, setAddresses] =
    useState<Record<string, string>>({});

  const [loadingAddresses, setLoadingAddresses] =
    useState<Record<string, boolean>>({});

  const [addressErrors, setAddressErrors] =
    useState<Record<string, string>>({});

  // ============================================
  // GOOGLE MAP ERROR HANDLING
  // ============================================

  useEffect(() => {
    if (!loadError) return;

    console.error(
      "[ARS Map] Google Maps failed to load.",
      loadError
    );

    onMapError(
      "Google Maps could not be loaded. Check API key, billing and Maps JavaScript API access."
    );
  }, [loadError, onMapError]);

  // ============================================
  // GOOGLE MAP AUTH FAILURE
  // ============================================

  useEffect(() => {
    if (!isLoaded) return;

    const previousAuthFailure = window.gm_authFailure;

    const handleAuthFailure = () => {
      console.error(
        "[ARS Map] Google Maps authorization failed."
      );

      onMapError(
        "Google Maps authorization failed. Check API key, billing and API restrictions."
      );
    };

    window.gm_authFailure = handleAuthFailure;

    return () => {
      if (window.gm_authFailure === handleAuthFailure) {
        window.gm_authFailure = previousAuthFailure;
      }
    };
  }, [isLoaded, onMapError]);

  // ============================================
  // SELECTED SOS FOCUS
  // ============================================

  useEffect(() => {
    if (!map || !selectedAlert) return;

    if (
      !isValidLocation(
        selectedAlert.lat,
        selectedAlert.lng
      )
    ) {
      window.alert(
        "This SOS does not have valid GPS coordinates."
      );
      return;
    }

    const position = {
      lat: selectedAlert.lat,
      lng: selectedAlert.lng,
    };

    map.panTo(position);
    map.setZoom(17);

    setOpenInfoWindow({
      type: "sos",
      id: selectedAlert.id,
    });
  }, [map, selectedAlert, locateRequest]);

  // ============================================
  // SELECTED RESCUER FOCUS
  // ============================================

  useEffect(() => {
    if (!map || !selectedRescuer) return;

    if (
      !isValidLocation(
        selectedRescuer.latitude,
        selectedRescuer.longitude
      )
    ) {
      window.alert(
        "This rescuer does not have a valid GPS location."
      );
      return;
    }

    const position = {
      lat: selectedRescuer.latitude,
      lng: selectedRescuer.longitude,
    };

    map.panTo(position);
    map.setZoom(17);

    setOpenInfoWindow({
      type: "rescuer",
      id: selectedRescuer.rescuerId,
    });
  }, [map, selectedRescuer, locateRequest]);

  // ============================================
  // GOOGLE MAP LOCATION SEARCH
  // ============================================

  useEffect(() => {
    if (!map || !searchLocation.trim()) return;

    if (!window.google?.maps?.Geocoder) {
      console.error(
        "[ARS Map] Google Maps Geocoder is unavailable."
      );

      window.alert(
        "Location search is unavailable. Check Google Maps API access."
      );

      return;
    }

    const geocoder = new window.google.maps.Geocoder();

    geocoder.geocode(
      {
        address: searchLocation,
        componentRestrictions: {
          country: "IN",
        },
      },
      (results, status) => {
        if (
          status === "OK" &&
          results &&
          results.length > 0
        ) {
          const location =
            results[0].geometry.location;

          map.panTo({
            lat: location.lat(),
            lng: location.lng(),
          });

          map.setZoom(15);

          setOpenInfoWindow(null);

          console.log(
            "[ARS Map] Location found:",
            results[0].formatted_address
          );

        } else {
          console.error(
            "[ARS Map] Location search failed:",
            status
          );

          window.alert(
            `Location not found: ${searchLocation}. Please try another location.`
          );
        }
      }
    );
  }, [map, searchLocation, locateRequest]);

  // ============================================
  // OPENSTREETMAP REVERSE GEOCODING
  // ============================================

  const getVictimAddress = async (
    alertId: string,
    lat: number,
    lng: number
  ) => {
    if (addresses[alertId]) return;

    if (loadingAddresses[alertId]) return;

    if (!isValidLocation(lat, lng)) {
      setAddresses((previous) => ({
        ...previous,
        [alertId]: "Invalid GPS coordinates.",
      }));

      return;
    }

    setLoadingAddresses((previous) => ({
      ...previous,
      [alertId]: true,
    }));

    setAddressErrors((previous) => ({
      ...previous,
      [alertId]: "",
    }));

    try {
      const url = new URL(
        "https://nominatim.openstreetmap.org/reverse"
      );

      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("lat", String(lat));
      url.searchParams.set("lon", String(lng));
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
          "OpenStreetMap access denied."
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
            "Address unavailable. GPS coordinates are available.";

      console.log(
        "[HOST DASHBOARD] VICTIM ADDRESS:",
        finalAddress
      );

      console.log(
        "[HOST DASHBOARD] VICTIM GPS:",
        lat,
        lng
      );

      setAddresses((previous) => ({
        ...previous,
        [alertId]: finalAddress,
      }));

    } catch (error) {
      console.error(
        "[HOST DASHBOARD] ADDRESS LOOKUP ERROR:",
        error
      );

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Unable to fetch victim address.";

      setAddressErrors((previous) => ({
        ...previous,
        [alertId]: errorMessage,
      }));

      setAddresses((previous) => ({
        ...previous,
        [alertId]:
          "Address unavailable. GPS coordinates are available.",
      }));

    } finally {
      setLoadingAddresses((previous) => ({
        ...previous,
        [alertId]: false,
      }));
    }
  };

  // ============================================
  // SOS MARKER CLICK
  // ============================================

  const handleSOSMarkerClick = (alert: SOSAlert) => {
    const position = {
      lat: alert.lat,
      lng: alert.lng,
    };

    if (
      !isValidLocation(position.lat, position.lng)
    ) {
      return;
    }

    setOpenInfoWindow({
      type: "sos",
      id: alert.id,
    });

    map?.panTo(position);
    map?.setZoom(17);

    getVictimAddress(
      alert.id,
      position.lat,
      position.lng
    );
  };

  // ============================================
  // RESCUER MARKER CLICK
  // ============================================

  const handleRescuerMarkerClick = (
    rescuer: Rescuer
  ) => {
    const position = {
      lat: rescuer.latitude,
      lng: rescuer.longitude,
    };

    if (
      !isValidLocation(
        position.lat,
        position.lng
      )
    ) {
      return;
    }

    setOpenInfoWindow({
      type: "rescuer",
      id: rescuer.rescuerId,
    });

    map?.panTo(position);
    map?.setZoom(17);
  };

  // ============================================
  // GOOGLE MAPS NAVIGATION
  // ============================================

  const getNavigationUrl = (alert: SOSAlert) => {
    const availableRescuer = rescuers.find(
      (rescuer) =>
        isValidLocation(
          rescuer.latitude,
          rescuer.longitude
        ) &&
        (rescuer.status === "ONLINE" ||
          rescuer.status === "BUSY")
    );

    const origin = availableRescuer
      ? `${availableRescuer.latitude},${availableRescuer.longitude}`
      : "Current Location";

    const destination = `${alert.lat},${alert.lng}`;

    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
      origin
    )}&destination=${encodeURIComponent(
      destination
    )}&travelmode=driving`;
  };

  // ============================================
  // LOADING / ERROR
  // ============================================

  if (loadError) {
    return (
      <MapMessage>
        Google Maps failed to load. Check your API key.
      </MapMessage>
    );
  }

  if (!isLoaded) {
    return (
      <MapMessage>
        Loading Satellite Map...
      </MapMessage>
    );
  }

  // ============================================
  // MAIN GOOGLE MAP
  // ============================================

  return (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      center={tamilNaduCenter}
      zoom={7}
      options={mapOptions}
      onLoad={(loadedMap) => {
        setMap(loadedMap);
        loadedMap.setMapTypeId("hybrid");
      }}
      onUnmount={() => setMap(null)}
    >

      {/* SOS LOCATIONS */}

      {alerts.map((alert) => {
        if (
          !isValidLocation(alert.lat, alert.lng)
        ) {
          return null;
        }

        const position = {
          lat: alert.lat,
          lng: alert.lng,
        };

        const infoWindowIsOpen =
          openInfoWindow?.type === "sos" &&
          openInfoWindow.id === alert.id;

        return (
          <Fragment key={alert.id}>

            <MarkerF
              position={position}
              icon={getAlertMarkerIcon(alert.status)}
              title={`SOS: ${alert.id}`}
              onClick={() =>
                handleSOSMarkerClick(alert)
              }
            />

            {infoWindowIsOpen && (
              <InfoWindowF
                position={position}
                onCloseClick={() =>
                  setOpenInfoWindow(null)
                }
              >
                <div className="max-w-[280px] p-1 text-slate-900">

                  <h3 className="font-bold text-base">
                    {alert.victimName}
                  </h3>

                  <p className="mt-1 text-sm">
                    {alert.message}
                  </p>

                  <p className="mt-1 text-sm font-semibold">
                    Severity: {alert.severity}
                  </p>

                  <p className="mt-1 text-sm">
                    Status: {alert.status}
                  </p>

                  <div className="mt-3 border-t pt-2">

                    <p className="text-xs font-bold">
                      VICTIM ADDRESS
                    </p>

                    <p className="mt-1 text-sm leading-relaxed">
                      {loadingAddresses[alert.id]
                        ? "Fetching address..."
                        : addresses[alert.id] ||
                          "Getting location address..."}
                    </p>

                    {addressErrors[alert.id] && (
                      <p className="mt-1 text-xs text-red-600">
                        {addressErrors[alert.id]}
                      </p>
                    )}

                    <p className="mt-2 text-xs">
                      GPS: {alert.lat.toFixed(6)},{" "}
                      {alert.lng.toFixed(6)}
                    </p>

                    <a
                      href={getNavigationUrl(alert)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 block rounded bg-blue-600 px-3 py-2 text-center text-sm font-bold text-white"
                    >
                      Navigate to Victim
                    </a>

                  </div>
                </div>
              </InfoWindowF>
            )}

          </Fragment>
        );
      })}

      {/* RESCUER LIVE LOCATIONS */}

      {rescuers.map((rescuer) => {
        if (
          !isValidLocation(
            rescuer.latitude,
            rescuer.longitude
          )
        ) {
          return null;
        }

        const position = {
          lat: rescuer.latitude,
          lng: rescuer.longitude,
        };

        const infoWindowIsOpen =
          openInfoWindow?.type === "rescuer" &&
          openInfoWindow.id === rescuer.rescuerId;

        return (
          <Fragment key={rescuer.rescuerId}>

            <MarkerF
              position={position}
              icon={getRescuerMarkerIcon(rescuer.status)}
              title={rescuer.rescuerName}
              onClick={() =>
                handleRescuerMarkerClick(rescuer)
              }
            />

            {infoWindowIsOpen && (
              <InfoWindowF
                position={position}
                onCloseClick={() =>
                  setOpenInfoWindow(null)
                }
              >
                <div className="p-1 text-slate-900">

                  <h3 className="font-bold">
                    {rescuer.rescuerName}
                  </h3>

                  <p>
                    Rescuer ID: {rescuer.rescuerId}
                  </p>

                  <p>
                    Status: {rescuer.status}
                  </p>

                  <p className="text-xs">
                    {rescuer.latitude.toFixed(6)},{" "}
                    {rescuer.longitude.toFixed(6)}
                  </p>

                </div>
              </InfoWindowF>
            )}

          </Fragment>
        );
      })}

    </GoogleMap>
  );
}

// ============================================
// LOADING / ERROR MESSAGE
// ============================================

function MapMessage({
  children,
}: {
  children: string;
}) {
  return (
    <div
      className="flex h-full w-full items-center justify-center bg-[#060913] px-6 text-center text-sm text-slate-300"
      role="status"
    >
      {children}
    </div>
  );
}

// ============================================
// MAIN MAP SECTION
// ============================================

export const MapSection: FC<MapSectionProps> = (props) => {
  const [mapError, setMapError] =
    useState<string | null>(null);

  const apiKey =
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();

  useEffect(() => {
    if (apiKey) {
      setMapError(null);
      return;
    }

    console.error(
      "[ARS Map] Google Maps API key is missing."
    );

    setMapError(
      "Google Maps API key is not configured. Add VITE_GOOGLE_MAPS_API_KEY to host-dashboard/.env.local and restart Vite."
    );
  }, [apiKey]);

  return (
    <div className="flex-1 relative overflow-hidden rounded-xl">

      {!apiKey ? (
        <MapMessage>
          Google Maps API key is not configured.
        </MapMessage>
      ) : mapError ? (
        <MapMessage>
          {mapError}
        </MapMessage>
      ) : (
        <MapSectionCanvas
          {...props}
          apiKey={apiKey}
          onMapError={setMapError}
        />
      )}

    </div>
  );
};
