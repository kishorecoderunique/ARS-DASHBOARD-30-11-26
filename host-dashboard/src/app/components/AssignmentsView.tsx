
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
  Send,
  XCircle,
} from "lucide-react";

type AssignmentState =
  | "NONE"
  | "REQUEST_SENT"
  | "ACCEPTED"
  | "REJECTED"
  | "RESOLVED";

type AlertWithAssignment = SOSAlert & {
  assignmentStatus?: AssignmentState;
};

interface AssignmentsViewProps {
  alerts: SOSAlert[];
  rescuers: Rescuer[];
  onAssign: (alertId: string, rescuerId: string) => void;
}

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

const getAssignmentStatus = (alert: SOSAlert): AssignmentState => {
  const assignmentStatus = (alert as AlertWithAssignment).assignmentStatus;

  if (assignmentStatus) {
    return assignmentStatus;
  }

  // Backward compatibility with older backend data
  if (alert.status === "ASSIGNED") {
    return "ACCEPTED";
  }

  if (alert.status === "RESOLVED") {
    return "RESOLVED";
  }

  return "NONE";
};

export const AssignmentsView: FC<AssignmentsViewProps> = ({
  alerts,
  rescuers,
  onAssign,
}) => {
  // Requests already sent to rescuers and accepted missions
  const assignedAlerts = alerts.filter((alert) => {
    const state = getAssignmentStatus(alert);
    return state === "REQUEST_SENT" || state === "ACCEPTED";
  });

  // New SOS and rejected requests can be assigned again
  const pendingAlerts = alerts.filter((alert) => {
    const state = getAssignmentStatus(alert);

    return (
      alert.status === "ACTIVE" &&
      (state === "NONE" || state === "REJECTED")
    );
  });

  const getRescuerName = (alert: SOSAlert) => {
    const assignedTo = (alert as SOSAlert & { assignedRescuer?: string })
      .assignedRescuer || alert.assignedTo;

    const rescuer = rescuers.find(
      (r) => r.rescuerId === assignedTo
    );

    return rescuer?.rescuerName || assignedTo || "Waiting for rescuer";
  };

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

  const getStatusBadge = (alert: SOSAlert) => {
    const state = getAssignmentStatus(alert);

    if (state === "REQUEST_SENT") {
      return (
        <span className="inline-flex items-center gap-2 text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 px-3 py-2 rounded-lg">
          <Send size={13} />
          REQUEST SENT
        </span>
      );
    }

    if (state === "ACCEPTED") {
      return (
        <span className="inline-flex items-center gap-2 text-xs text-green-400 bg-green-500/10 border border-green-500/20 px-3 py-2 rounded-lg">
          <CheckCircle size={13} />
          ACCEPTED
        </span>
      );
    }

    return null;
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
            Assign emergency requests to online rescuers. Rescuers must accept
            the request before a mission becomes active.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">

          <div className="bg-[#0A0F1C] border border-orange-500/20 rounded-xl p-5">
            <AlertTriangle className="text-orange-400 mb-3" />
            <p className="text-2xl font-bold text-white">
              {pendingAlerts.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Available SOS
            </p>
          </div>

          <div className="bg-[#0A0F1C] border border-blue-500/20 rounded-xl p-5">
            <Send className="text-blue-400 mb-3" />
            <p className="text-2xl font-bold text-white">
              {
                assignedAlerts.filter(
                  (alert) => getAssignmentStatus(alert) === "REQUEST_SENT"
                ).length
              }
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Requests Sent
            </p>
          </div>

          <div className="bg-[#0A0F1C] border border-green-500/20 rounded-xl p-5">
            <CheckCircle className="text-green-400 mb-3" />
            <p className="text-2xl font-bold text-white">
              {
                assignedAlerts.filter(
                  (alert) => getAssignmentStatus(alert) === "ACCEPTED"
                ).length
              }
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Accepted Missions
            </p>
          </div>

        </div>

        {/* Requests Sent / Accepted */}
        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5 mb-6">

          <h3 className="text-white font-bold mb-4">
            Assignment Status
          </h3>

          {assignedAlerts.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No assignment requests sent yet.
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

                  {getStatusBadge(alert)}
                </div>
              ))}
            </div>
          )}

        </div>

        {/* Available SOS */}
        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5">

          <h3 className="text-white font-bold mb-4">
            Available SOS - Assign Rescuer
          </h3>

          {pendingAlerts.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No available SOS requests.
            </p>
          ) : (
            <div className="space-y-4">

              {pendingAlerts.map((alert) => {
                const nearestRescuers = getNearestRescuers(alert);
                const nearestRescuer = nearestRescuers[0];
                const selectId = `rescuer-${alert.id}`;
                const isRejected =
                  getAssignmentStatus(alert) === "REJECTED";

                return (
                  <div
                    key={alert.id}
                    className="border border-slate-800 rounded-xl p-4"
                  >

                    <div className="flex flex-col md:flex-row md:justify-between gap-4">

                      {/* SOS Details */}
                      <div className="flex-1">

                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-white font-semibold">
                            {alert.id}
                          </p>

                          {isRejected && (
                            <span className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-1 rounded-md">
                              REJECTED - REASSIGN
                            </span>
                          )}
                        </div>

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
                          {isRejected ? "Reassign" : "Dispatch"}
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
