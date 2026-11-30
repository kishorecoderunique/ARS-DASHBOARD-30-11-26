
import { FC } from "react";
import { SOSAlert, Rescuer } from "../data";
import {
  BarChart2,
  Activity,
  CheckCircle,
  AlertTriangle,
  Users,
  Battery,
} from "lucide-react";

interface AnalyticsViewProps {
  alerts: SOSAlert[];
  rescuers: Rescuer[];
}

export const AnalyticsView: FC<AnalyticsViewProps> = ({
  alerts,
  rescuers,
}) => {
  const totalAlerts = alerts.length;
  const activeAlerts = alerts.filter(
    (a) => a.status === "ACTIVE"
  ).length;
  const assignedAlerts = alerts.filter(
    (a) => a.status === "ASSIGNED"
  ).length;
  const resolvedAlerts = alerts.filter(
    (a) => a.status === "RESOLVED"
  ).length;

  const criticalAlerts = alerts.filter(
    (a) => a.severity === "CRITICAL"
  ).length;
  const highAlerts = alerts.filter(
    (a) => a.severity === "HIGH"
  ).length;
  const mediumAlerts = alerts.filter(
    (a) => a.severity === "MEDIUM"
  ).length;

  const onlineRescuers = rescuers.filter(
    (r) => r.status === "ONLINE"
  ).length;
  const busyRescuers = rescuers.filter(
    (r) => r.status === "BUSY"
  ).length;
  const offlineRescuers = rescuers.filter(
    (r) => r.status === "OFFLINE"
  ).length;

  const maxSeverity = Math.max(
    criticalAlerts,
    highAlerts,
    mediumAlerts,
    1
  );

  const stats = [
    {
      label: "Total SOS Alerts",
      value: totalAlerts,
      icon: Activity,
      color: "text-blue-400",
      border: "border-blue-500/20",
    },
    {
      label: "Active Emergencies",
      value: activeAlerts,
      icon: AlertTriangle,
      color: "text-red-400",
      border: "border-red-500/20",
    },
    {
      label: "Assigned Alerts",
      value: assignedAlerts,
      icon: Users,
      color: "text-orange-400",
      border: "border-orange-500/20",
    },
    {
      label: "Resolved Alerts",
      value: resolvedAlerts,
      icon: CheckCircle,
      color: "text-green-400",
      border: "border-green-500/20",
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-[#060913] p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <BarChart2 className="text-blue-500" />
            Emergency Analytics
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Live statistics based on available backend data
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className={`bg-[#0A0F1C] border ${stat.border} rounded-2xl p-5`}
              >
                <div className="flex items-center justify-between mb-4">
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                  <span className="text-xs text-slate-500">
                    Live Data
                  </span>
                </div>

                <p className="text-3xl font-bold text-white">
                  {stat.value}
                </p>
                <p className="text-sm text-slate-400 mt-2">
                  {stat.label}
                </p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-6">
            <h3 className="text-white font-bold mb-6">
              SOS Severity Distribution
            </h3>

            {[
              {
                label: "Critical",
                value: criticalAlerts,
                color: "bg-red-500",
              },
              {
                label: "High",
                value: highAlerts,
                color: "bg-orange-500",
              },
              {
                label: "Medium",
                value: mediumAlerts,
                color: "bg-yellow-500",
              },
            ].map((item) => (
              <div key={item.label} className="mb-5">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-300">{item.label}</span>
                  <span className="text-white font-semibold">
                    {item.value}
                  </span>
                </div>

                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${item.color} rounded-full`}
                    style={{
                      width: `${(item.value / maxSeverity) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}

            {totalAlerts === 0 && (
              <p className="text-xs text-slate-500">
                No SOS records available yet.
              </p>
            )}
          </div>

          <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-6">
            <h3 className="text-white font-bold mb-6">
              Rescuer Availability
            </h3>

            <div className="flex items-center gap-4 mb-5">
              <Users className="text-blue-400 w-8 h-8" />
              <div>
                <p className="text-2xl font-bold text-white">
                  {rescuers.length}
                </p>
                <p className="text-xs text-slate-400">
                  Total Rescuers
                </p>
              </div>
            </div>

            {[
              {
                label: "Online",
                value: onlineRescuers,
                color: "text-green-400",
              },
              {
                label: "Busy",
                value: busyRescuers,
                color: "text-orange-400",
              },
              {
                label: "Offline",
                value: offlineRescuers,
                color: "text-slate-400",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex justify-between items-center border-t border-slate-800 py-3"
              >
                <span className="text-sm text-slate-400">
                  {item.label}
                </span>
                <span className={`font-bold ${item.color}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 bg-[#0A0F1C] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <Battery className="text-blue-400" />
            <div>
              <h3 className="text-white font-semibold">
                Analytics Data Source
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Statistics are calculated from SOS alerts and rescuer records currently loaded from the backend. They are not historical totals.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
