
import { FC } from "react";
import { SOSAlert, Rescuer } from "../data";
import {
  ClipboardCheck,
  Clock,
  User,
  AlertTriangle,
  CheckCircle,
  MapPin,
  Navigation,
} from "lucide-react";

interface AssignmentsViewProps {
  alerts: SOSAlert[];
  rescuers: Rescuer[];
  onAssign: (alertId: string, rescuerId: string) => void;
}

// Validate GPS coordinates
const isValidLocation = (lat: number, lng: number) => {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 8 &&
    lat <= 14 &&
    lng >= 76 &&
    lng <= 81.5
  );
};

// Calculate distance using Haversine formula
const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) => {
  const R = 6371;

  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

export const AssignmentsView: FC<AssignmentsViewProps> = ({
  alerts,
  rescuers,
  onAssign,
}) => {
  const assignedAlerts = alerts.filter(
    (alert) => alert.status === "ASSIGNED"
  );

  const pendingAlerts = alerts.filter(
    (alert) => alert.status === "ACTIVE"
  );

  const getRescuerName = (alert: SOSAlert) => {
    const rescuer = rescuers.find(
      (r) => r.rescuerId === alert.assignedTo
    );

    return rescuer?.rescuerName || alert.assignedTo || "Unknown Rescuer";
  };

  // Find nearest available rescuers for each SOS
  const getNearestRescuers = (alert: SOSAlert) => {
    if (!isValidLocation(alert.lat, alert.lng)) {
      return [];
    }

    return rescuers
      .filter((rescuer) => {
        return (
          rescuer.status === "ONLINE" &&
          isValidLocation(rescuer.latitude, rescuer.longitude)
        );
      })
      .map((rescuer) => ({
        ...rescuer,
        distance: calculateDistance(
          alert.lat,
          alert.lng,
          rescuer.latitude,
          rescuer.longitude
        ),
      }))
      .sort((a, b) => a.distance - b.distance);
  };

  const formatDistance = (distance: number) => {
    if (distance < 1) {
      return `${Math.round(distance * 1000)} m`;
    }

    return `${distance.toFixed(2)} km`;
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#060913] p-6">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <ClipboardCheck className="text-blue-500" />
            Rescue Assignments
          </h2>

          <p className="text-sm text-slate-400 mt-2">
            Nearest available rescuers are prioritized. Admin has final dispatch control.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">

          <div className="bg-[#0A0F1C] border border-orange-500/20 rounded-xl p-5">
            <AlertTriangle className="text-orange-400 mb-3" />
            <p className="text-2xl font-bold text-white">
              {pendingAlerts.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Pending Assignments
            </p>
          </div>

          <div className="bg-[#0A0F1C] border border-green-500/20 rounded-xl p-5">
            <CheckCircle className="text-green-400 mb-3" />
            <p className="text-2xl font-bold text-white">
              {assignedAlerts.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Assigned Emergencies
            </p>
          </div>

        </div>

        {/* Assigned Emergencies */}
        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5 mb-6">

          <h3 className="text-white font-bold mb-4">
            Assigned Emergencies
          </h3>

          {assignedAlerts.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No assignments available.
            </p>
          ) : (
            <div className="space-y-3">

              {assignedAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                >
                  <div>
                    <p className="text-white font-semibold">
                      {alert.id}
                    </p>

                    <p className="text-sm text-slate-400 mt-1">
                      {alert.message}
                    </p>

                    <p className="text-xs text-blue-400 mt-2 flex items-center gap-2">
                      <User size={14} />
                      {getRescuerName(alert)}
                    </p>
                  </div>

                  <span className="text-xs text-green-400 bg-green-500/10 border border-green-500/20 px-3 py-2 rounded-lg">
                    ASSIGNED
                  </span>
                </div>
              ))}

            </div>
          )}

        </div>

        {/* Pending Emergencies */}
        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5">

          <h3 className="text-white font-bold mb-4">
            Pending Emergencies
          </h3>

          {pendingAlerts.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No pending emergencies.
            </p>
          ) : (
            <div className="space-y-4">

              {pendingAlerts.map((alert) => {
                const nearestRescuers = getNearestRescuers(alert);
                const nearestRescuer = nearestRescuers[0];

                const selectId = `rescuer-${alert.id}`;

                return (
                  <div
                    key={alert.id}
                    className="border border-slate-800 rounded-xl p-4"
                  >

                    <div className="flex flex-col md:flex-row md:justify-between gap-4">

                      {/* SOS Details */}
                      <div className="flex-1">

                        <p className="text-white font-semibold">
                          {alert.id}
                        </p>

                        <p className="text-sm text-slate-400 mt-1">
                          {alert.message}
                        </p>

                        <p className="text-xs text-slate-500 mt-2 flex items-center gap-2">
                          <Clock size={14} />
                          {new Date(alert.timestamp).toLocaleString()}
                        </p>

                        <p className="text-xs text-slate-400 mt-2 flex items-center gap-2">
                          <MapPin size={14} />
                          SOS GPS: {alert.lat.toFixed(5)}, {alert.lng.toFixed(5)}
                        </p>

                      </div>

                      {/* Manual Dispatch */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">

                        <select
                          id={selectId}
                          className="bg-slate-900 border border-slate-700 text-white text-xs rounded-lg p-3 min-w-[190px]"
                          defaultValue={nearestRescuer?.rescuerId || ""}
                          disabled={nearestRescuers.length === 0}
                        >

                          {nearestRescuers.length === 0 ? (
                            <option value="">
                              No GPS-enabled ONLINE rescuer
                            </option>
                          ) : (
                            nearestRescuers.map((rescuer, index) => (
                              <option
                                key={rescuer.rescuerId}
                                value={rescuer.rescuerId}
                              >
                                {index === 0 ? "★ " : ""}
                                {rescuer.rescuerName} - {formatDistance(rescuer.distance)}
                                {index === 0 ? " (Nearest)" : ""}
                              </option>
                            ))
                          )}

                        </select>

                        <button
                          onClick={() => {
                            const select = document.getElementById(
                              selectId
                            ) as HTMLSelectElement | null;

                            if (select?.value) {
                              onAssign(alert.id, select.value);
                            }
                          }}
                          disabled={nearestRescuers.length === 0}
                          className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white text-xs font-semibold px-4 py-3 rounded-lg"
                        >
                          Dispatch
                        </button>

                      </div>

                    </div>

                    {/* Nearest Rescuer Highlight */}
                    {nearestRescuer && (
                      <div className="mt-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">

                        <div className="flex flex-wrap items-center justify-between gap-2">

                          <div>
                            <p className="text-xs text-blue-400 font-semibold flex items-center gap-2">
                              <Navigation size={14} />
                              NEAREST AVAILABLE RESCUER
                            </p>

                            <p className="text-sm text-white font-semibold mt-1">
                              {nearestRescuer.rescuerName}
                            </p>
                          </div>

                          <span className="text-sm text-blue-300 font-bold">
                            {formatDistance(nearestRescuer.distance)}
                          </span>

                        </div>

                      </div>
                    )}

                    {!nearestRescuer && (
                      <p className="mt-3 text-xs text-orange-400">
                        No available rescuer with valid live GPS location.
                      </p>
                    )}

                  </div>
                );
              })}

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
