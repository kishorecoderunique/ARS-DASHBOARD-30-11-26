
import React, { useMemo, useRef, useEffect } from "react";
import {
  GoogleMap,
  LoadScript,
  MarkerF,
  InfoWindowF,
} from "@react-google-maps/api";

import { SOSAlert } from "../data/mockData";

interface MapViewProps {
  alerts: SOSAlert[];
  activeAlertId: string | null;
  onMarkerClick: (id: string) => void;
}

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const containerStyle = {
  width: "100%",
  height: "100%",
};

// Default map center
const defaultCenter = {
  lat: 12.9165,
  lng: 80.1325,
};

// Force Google Maps Hybrid Satellite View
const mapOptions: google.maps.MapOptions = {
  mapTypeId: google.maps.MapTypeId.HYBRID,

  mapTypeControl: true,
  streetViewControl: false,
  fullscreenControl: true,
  zoomControl: true,

  clickableIcons: true,
  gestureHandling: "greedy",

  mapTypeControlOptions: {
    style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR,
    position: google.maps.ControlPosition.TOP_RIGHT,
  },

  fullscreenControlOptions: {
    position: google.maps.ControlPosition.RIGHT_CENTER,
  },

  zoomControlOptions: {
    position: google.maps.ControlPosition.RIGHT_CENTER,
  },
};

export function MapView({
  alerts,
  activeAlertId,
  onMarkerClick,
}: MapViewProps) {
  const mapRef = useRef<google.maps.Map | null>(null);

  // Find selected emergency
  const activeAlert = alerts.find(
    (alert) => alert.id === activeAlertId
  );

  // Get selected emergency coordinates
  const activePosition = useMemo(() => {
    if (!activeAlert) return null;

    const lat = Number(activeAlert.location.lat);
    const lng = Number(activeAlert.location.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return null;
    }

    return { lat, lng };
  }, [activeAlert]);

  // Automatically move map to selected SOS
  useEffect(() => {
    if (mapRef.current && activePosition) {
      mapRef.current.panTo(activePosition);
      mapRef.current.setZoom(15);
    }
  }, [activePosition]);

  // Marker colors based on emergency priority
  const getMarkerColor = (
    priority: string,
    status: string
  ) => {
    if (status === "Resolved") return "#64748b";

    switch (priority) {
      case "High":
        return "#ef4444";

      case "Medium":
        return "#f59e0b";

      case "Low":
        return "#10b981";

      default:
        return "#3b82f6";
    }
  };

  // Missing API key check
  if (!API_KEY) {
    return (
      <div className="relative w-full h-full flex items-center justify-center bg-slate-900 rounded-2xl text-white">
        <p className="text-red-400 font-semibold">
          Google Maps API key is not configured.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-inner">

      <LoadScript
        googleMapsApiKey={API_KEY}
        loadingElement={
          <div className="w-full h-full flex items-center justify-center bg-slate-900 text-white">
            Loading satellite map...
          </div>
        }
      >

        <GoogleMap
          mapContainerStyle={containerStyle}
          center={defaultCenter}
          zoom={11}
          options={mapOptions}
          onLoad={(map) => {
            mapRef.current = map;

            // Explicitly activate Hybrid view
            map.setMapTypeId(
              google.maps.MapTypeId.HYBRID
            );
          }}
          onUnmount={() => {
            mapRef.current = null;
          }}
        >

          {/* SOS MARKERS */}
          {alerts.map((alert) => {
            const lat = Number(alert.location.lat);
            const lng = Number(alert.location.lng);

            if (
              !Number.isFinite(lat) ||
              !Number.isFinite(lng) ||
              Math.abs(lat) > 90 ||
              Math.abs(lng) > 180
            ) {
              return null;
            }

            const isActive =
              activeAlertId === alert.id;

            const isResolved =
              alert.status === "Resolved";

            const markerColor = getMarkerColor(
              alert.priority,
              alert.status
            );

            return (
              <MarkerF
                key={alert.id}
                position={{ lat, lng }}
                onClick={() => onMarkerClick(alert.id)}
                opacity={isResolved ? 0.6 : 1}
                zIndex={isActive ? 100 : 10}
                icon={{
                  path: google.maps.SymbolPath.CIRCLE,
                  fillColor: markerColor,
                  fillOpacity: 1,
                  strokeColor: "#ffffff",
                  strokeWeight: isActive ? 4 : 2,
                  scale: isActive ? 11 : 8,
                }}
              />
            );
          })}

          {/* SELECTED SOS INFORMATION */}
          {activeAlert && activePosition && (
            <InfoWindowF
              position={activePosition}
              onCloseClick={() => {
                onMarkerClick(activeAlert.id);
              }}
            >
              <div
                style={{
                  minWidth: "160px",
                  color: "#111827",
                  padding: "4px",
                }}
              >
                <strong>
                  Emergency: {activeAlert.id}
                </strong>

                <p style={{ margin: "6px 0" }}>
                  Priority: {activeAlert.priority}
                </p>

                <p style={{ margin: "6px 0" }}>
                  Status: {activeAlert.status}
                </p>

                <p style={{ margin: "6px 0" }}>
                  {activeAlert.location.address}
                </p>
              </div>
            </InfoWindowF>
          )}

        </GoogleMap>

      </LoadScript>
    </div>
  );
}
