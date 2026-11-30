
import React, { useEffect, useState } from 'react';
import {
  GoogleMap,
  MarkerF,
  InfoWindowF,
  useJsApiLoader,
} from '@react-google-maps/api';

import { SOSAlert } from '../data/mockData';
import { Badge } from './Badge';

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
  width: '100%',
  height: '100%',
};

const isValidLocation = (lat: number, lng: number) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat >= 8 &&
  lat <= 14 &&
  lng >= 76 &&
  lng <= 81.5;

function MapFocus({
  alerts,
  activeAlertId,
  map,
}: {
  alerts: SOSAlert[];
  activeAlertId: string | null;
  map: google.maps.Map | null;
}) {
  useEffect(() => {
    if (!map || !activeAlertId) return;

    const alert = alerts.find(
      item => item.id === activeAlertId
    );

    if (!alert) return;

    if (
      !isValidLocation(
        alert.location.lat,
        alert.location.lng
      )
    ) return;

    map.panTo({
      lat: alert.location.lat,
      lng: alert.location.lng,
    });

    map.setZoom(17);
  }, [map, alerts, activeAlertId]);

  return null;
}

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

  const apiKey =
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'ars-google-maps',
    googleMapsApiKey: apiKey || '',
  });

  const validAlerts = alerts.filter(alert =>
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

  // Navigation from rescuer to victim
  const getNavigationUrl = (alert: SOSAlert) => {
    const destination =
      `${alert.location.lat},${alert.location.lng}`;

    const origin = validRescuerLocation
      ? `&origin=${validRescuerLocation.lat},${validRescuerLocation.lng}`
      : '';

    return (
      `https://www.google.com/maps/dir/?api=1` +
      `&destination=${destination}` +
      origin +
      `&travelmode=driving`
    );
  };

  // Check API key
  if (!apiKey) {
    return (
      <MapMessage>
        Google Maps API key missing. Check frontend/.env.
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
        Loading Google Satellite Map...
      </MapMessage>
    );
  }

  // IMPORTANT: Create Google Maps objects only AFTER API loads.

  const mapOptions: google.maps.MapOptions = {
    clickableIcons: false,
    fullscreenControl: false,
    gestureHandling: 'greedy',
    mapTypeControl: false,
    mapTypeId: google.maps.MapTypeId.SATELLITE,
    streetViewControl: false,
    zoomControl: true,
    minZoom: 5,
    maxZoom: 20,
  };

  const getMarkerIcon = (
    priority: string,
    status: string
  ): google.maps.Symbol => {
    const color =
      status === 'Resolved'
        ? '#64748b'
        : priority === 'High'
        ? '#ef4444'
        : priority === 'Medium'
        ? '#f59e0b'
        : '#22c55e';

    return {
      path: google.maps.SymbolPath.CIRCLE,
      fillColor: color,
      fillOpacity: 0.95,
      strokeColor: '#ffffff',
      strokeWeight: 2,
      scale: 10,
    };
  };

  const rescuerMarkerIcon: google.maps.Symbol = {
    path: google.maps.SymbolPath.CIRCLE,
    fillColor: '#2563eb',
    fillOpacity: 1,
    strokeColor: '#ffffff',
    strokeWeight: 3,
    scale: 11,
  };

  // Fetch victim address
  const handleMarkerClick = (alert: SOSAlert) => {
    setSelectedAlert(alert);
    onMarkerClick(alert.id);

    if (addresses[alert.id]) return;

    setLoadingAddress(true);

    const geocoder = new google.maps.Geocoder();

    geocoder.geocode(
      {
        location: {
          lat: alert.location.lat,
          lng: alert.location.lng,
        },
      },
      (results, status) => {
        setLoadingAddress(false);

        if (
          status !== google.maps.GeocoderStatus.OK ||
          !results?.length
        ) {
          setAddresses(previous => ({
            ...previous,
            [alert.id]: 'Address unavailable',
          }));
          return;
        }

        const components = results[0].address_components;

        const getPart = (type: string) =>
          components.find(item =>
            item.types.includes(type)
          )?.long_name;

        const parts = [
          getPart('street_number'),
          getPart('route'),
          getPart('sublocality_level_1') ||
            getPart('sublocality'),
          getPart('locality'),
          getPart('administrative_area_level_2')
            ? `${getPart('administrative_area_level_2')} District`
            : undefined,
          getPart('administrative_area_level_1'),
          getPart('postal_code')
            ? `PIN: ${getPart('postal_code')}`
            : undefined,
        ].filter(Boolean);

        setAddresses(previous => ({
          ...previous,
          [alert.id]:
            parts.length > 0
              ? parts.join(', ')
              : results[0].formatted_address,
        }));
      }
    );
  };

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-700 shadow-inner relative z-0">

      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={TAMIL_NADU_CENTER}
        zoom={7}
        options={mapOptions}
        onLoad={loadedMap => {
          setMap(loadedMap);
          loadedMap.setMapTypeId(
            google.maps.MapTypeId.SATELLITE
          );
        }}
        onUnmount={() => setMap(null)}
      >
        <MapFocus
          alerts={validAlerts}
          activeAlertId={activeAlertId}
          map={map}
        />

        {/* Rescuer live GPS marker */}
        {validRescuerLocation && (
          <MarkerF
            position={validRescuerLocation}
            title="Your Live Location - Rescuer"
            icon={rescuerMarkerIcon}
            zIndex={1000}
            onClick={() => setShowRescuerInfo(true)}
          />
        )}

        {/* Rescuer location information */}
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
                GPS: {validRescuerLocation.lat.toFixed(6)},{' '}
                {validRescuerLocation.lng.toFixed(6)}
              </p>

              <p className="text-xs mt-1 text-blue-600 font-semibold">
                Rescuer Position
              </p>
            </div>
          </InfoWindowF>
        )}

        {/* SOS markers */}
        {validAlerts.map(alert => (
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

        {/* Selected SOS details */}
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
                    selectedAlert.priority === 'High'
                      ? 'high'
                      : selectedAlert.priority === 'Medium'
                      ? 'medium'
                      : 'low'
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
                  ? 'Fetching address...'
                  : addresses[selectedAlert.id] ||
                    'Address not available'}
              </p>

              <p className="text-xs mt-2">
                Victim GPS: {selectedAlert.location.lat.toFixed(6)},{' '}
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

      {/* Map legend */}
      <div className="absolute bottom-5 left-4 z-10 rounded-lg border border-slate-600 bg-slate-950/90 p-3 text-xs text-white shadow-lg">
        <p className="font-bold mb-2">Map Legend</p>

        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full bg-blue-600 border border-white"></span>
          Your Location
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
