
import { FC } from "react";
import { SOSAlert, Rescuer } from "../data";
import {
  ClipboardCheck,
  Clock,
  User,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";

interface AssignmentsViewProps {
  alerts: SOSAlert[];
  rescuers: Rescuer[];
  onAssign: (alertId: string, rescuerId: string) => void;
}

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

  return (
    <div className="flex-1 overflow-y-auto bg-[#060913] p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <ClipboardCheck className="text-blue-500" />
            Rescue Assignments
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Manage pending and assigned emergency operations
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="bg-[#0A0F1C] border border-orange-500/20 rounded-xl p-5">
            <AlertTriangle className="text-orange-400 mb-3" />
            <p className="text-2xl font-bold text-white">
              {pendingAlerts.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">Pending Assignments</p>
          </div>

          <div className="bg-[#0A0F1C] border border-green-500/20 rounded-xl p-5">
            <CheckCircle className="text-green-400 mb-3" />
            <p className="text-2xl font-bold text-white">
              {assignedAlerts.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">Assigned Emergencies</p>
          </div>
        </div>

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
                    <p className="text-white font-semibold">{alert.id}</p>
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

        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5">
          <h3 className="text-white font-bold mb-4">
            Pending Emergencies
          </h3>

          {pendingAlerts.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No pending emergencies.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="border border-slate-800 rounded-xl p-4"
                >
                  <div className="flex flex-col md:flex-row md:justify-between gap-4">
                    <div>
                      <p className="text-white font-semibold">{alert.id}</p>
                      <p className="text-sm text-slate-400 mt-1">
                        {alert.message}
                      </p>
                      <p className="text-xs text-slate-500 mt-2 flex items-center gap-2">
                        <Clock size={14} />
                        {new Date(alert.timestamp).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        id={`rescuer-${alert.id}`}
                        className="bg-slate-900 border border-slate-700 text-white text-xs rounded-lg p-2"
                        defaultValue=""
                      >
                        <option value="" disabled>
                          Select Rescuer
                        </option>
                        {rescuers
                          .filter((r) => r.status !== "OFFLINE")
                          .map((rescuer) => (
                            <option
                              key={rescuer.rescuerId}
                              value={rescuer.rescuerId}
                            >
                              {rescuer.rescuerName}
                            </option>
                          ))}
                      </select>

                      <button
                        onClick={() => {
                          const select = document.getElementById(
                            `rescuer-${alert.id}`
                          ) as HTMLSelectElement | null;

                          if (select?.value) {
                            onAssign(alert.id, select.value);
                          }
                        }}
                        disabled={
                          rescuers.filter((r) => r.status !== "OFFLINE")
                            .length === 0
                        }
                        className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white text-xs font-semibold px-4 py-2 rounded-lg"
                      >
                        Dispatch
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
