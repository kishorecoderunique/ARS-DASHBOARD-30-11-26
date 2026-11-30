
import { FC } from "react";
import { SOSAlert } from "../data";
import {
  Radio,
  AlertTriangle,
  Battery,
  Clock,
  MapPin,
  Crosshair,
} from "lucide-react";

interface LiveEmergenciesProps {
  alerts: SOSAlert[];
  onLocate: (alert: SOSAlert) => void;
  onSelect: (alert: SOSAlert) => void;
}

export const LiveEmergencies: FC<LiveEmergenciesProps> = ({
  alerts,
  onLocate,
  onSelect,
}) => {
  const activeAlerts = alerts.filter(
    (alert) => alert.status !== "RESOLVED"
  );

  return (
    <div className="flex-1 overflow-y-auto bg-[#060913] p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <Radio className="text-red-500" />
              Live Emergencies
            </h2>
            <p className="text-sm text-slate-400 mt-2">
              Monitor incoming SOS alerts in real time
            </p>
          </div>

          <span className="bg-red-500/10 text-red-400 border border-red-500/30 px-4 py-2 rounded-xl text-sm font-bold">
            {activeAlerts.length} Active Alerts
          </span>
        </div>

        {activeAlerts.length === 0 ? (
          <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-12 text-center">
            <AlertTriangle className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-white font-semibold">
              No Active Emergencies
            </h3>
            <p className="text-slate-500 text-sm mt-2">
              New SOS alerts will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5 hover:border-blue-500/40 transition-all"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-lg border ${
                        alert.severity === "CRITICAL"
                          ? "bg-red-500/10 text-red-400 border-red-500/30"
                          : alert.severity === "HIGH"
                          ? "bg-orange-500/10 text-orange-400 border-orange-500/30"
                          : "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
                      }`}
                    >
                      {alert.severity}
                    </span>

                    <h3 className="text-white font-bold mt-3">
                      {alert.victimName}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono mt-1">
                      {alert.id}
                    </p>
                  </div>

                  <span className="text-xs text-blue-400 bg-blue-500/10 px-3 py-1 rounded-lg">
                    {alert.status}
                  </span>
                </div>

                <p className="text-sm text-slate-300 bg-slate-950/60 p-3 rounded-xl mb-4">
                  {alert.message}
                </p>

                <div className="grid grid-cols-2 gap-3 text-xs text-slate-400 mb-5">
                  <div className="flex items-center gap-2">
                    <Battery size={15} />
                    Battery: {alert.battery}%
                  </div>

                  <div className="flex items-center gap-2">
                    <Clock size={15} />
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </div>

                  <div className="flex items-center gap-2 col-span-2">
                    <MapPin size={15} />
                    {alert.lat.toFixed(4)}, {alert.lng.toFixed(4)}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => onLocate(alert)}
                    className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-xl text-sm font-semibold"
                  >
                    <Crosshair size={16} />
                    Locate on Map
                  </button>

                  <button
                    onClick={() => onSelect(alert)}
                    className="px-5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold"
                  >
                    Select
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
