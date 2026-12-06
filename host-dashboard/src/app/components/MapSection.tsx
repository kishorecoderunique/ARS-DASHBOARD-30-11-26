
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

// Initial map position: Tamil Nadu
const tamilNaduCenter = {
  lat: 11.1271,
  lng: 78.6569,
};

// IMPORTANT:
// Do not access the runtime google.maps object here.
// Google Maps API has not loaded yet at module initialization.
const mapOptions: google.maps.MapOptions = {
  clickableIcons: false,
  fullscreenControl: false,
  gestureHandling: "greedy",

  mapTypeControl: true,
  mapTypeControlOptions: {
    mapTypeIds: ["roadmap", "hybrid"],
  },

  // Satellite imagery + Google Maps labels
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

// This function is called only after Google Maps has loaded.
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

function MapSectionCanvas({
  alerts,
  rescuers,
  selectedAlert,
  locateRequest,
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

  const [loadingAddress, setLoadingAddress] =
    useState<string | null>(null);

  // Handle Google Maps loading errors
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

  // Handle Google Maps authorization failures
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

  // Focus selected emergency
  useEffect(() => {
    if (!map || !selectedAlert) return;

    if (
      !isValidLocation(
        selectedAlert.lat,
        selectedAlert.lng
      )
    ) {
      return;
    }

    map.panTo({
      lat: selectedAlert.lat,
      lng: selectedAlert.lng,
    });

    map.setZoom(17);
  }, [map, selectedAlert, locateRequest]);

  // Convert GPS coordinates into readable address
  const getVictimAddress = (
    alertId: string,
    lat: number,
    lng: number
  ) => {
    if (addresses[alertId]) return;

    setLoadingAddress(alertId);

    const geocoder = new google.maps.Geocoder();

    geocoder.geocode(
      {
        location: { lat, lng },
      },
      (results, status) => {
        setLoadingAddress((current) =>
          current === alertId ? null : current
        );

        if (
          status !== google.maps.GeocoderStatus.OK ||
          !results ||
          results.length === 0
        ) {
          setAddresses((previous) => ({
            ...previous,
            [alertId]:
              "Address unavailable. GPS coordinates are available.",
          }));
          return;
        }

        const result = results[0];
        const components = result.address_components;

        const getComponent = (type: string) =>
          components.find((item) =>
            item.types.includes(type)
          )?.long_name;

        const houseNumber = getComponent("street_number");
        const street = getComponent("route");

        const area =
          getComponent("sublocality_level_1") ||
          getComponent("sublocality") ||
          getComponent("neighborhood");

        const city =
          getComponent("locality") ||
          getComponent("administrative_area_level_3");

        const district = getComponent(
          "administrative_area_level_2"
        );

        const state = getComponent(
          "administrative_area_level_1"
        );

        const pincode = getComponent("postal_code");

        const parts = [
          houseNumber,
          street,
          area,
          city,
          district ? `${district} District` : undefined,
          state,
          pincode ? `PIN: ${pincode}` : undefined,
        ].filter(Boolean);

        setAddresses((previous) => ({
          ...previous,
          [alertId]:
            parts.length > 0
              ? parts.join(", ")
              : result.formatted_address,
        }));
      }
    );
  };

  // Handle SOS marker click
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

  // Google Maps navigation URL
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

  return (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      center={tamilNaduCenter}
      zoom={7}
      options={mapOptions}
      onLoad={(loadedMap) => {
        setMap(loadedMap);

        // Default view: Satellite + labels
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
                <div className="max-w-[260px] p-1 text-slate-900">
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

                    <p className="mt-1 text-sm">
                      {loadingAddress === alert.id
                        ? "Fetching address..."
                        : addresses[alert.id] ||
                          "Getting location address..."}
                    </p>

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
              title={rescuer.rescuerName}
              onClick={() => {
                setOpenInfoWindow({
                  type: "rescuer",
                  id: rescuer.rescuerId,
                });

                map?.panTo(position);
                map?.setZoom(16);
              }}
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

                  <p>Status: {rescuer.status}</p>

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

// Loading / error message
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

// Main Map Section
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
