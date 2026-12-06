import { FC } from "react";
import { ShieldCheck, Activity, Users, Clock } from "lucide-react";
import { SOSAlert, Rescuer, HistoryLog } from "../data";

interface BottomAnalyticsProps {
  alerts: SOSAlert[];
  rescuers: Rescuer[];
  history: HistoryLog[];
}

function formatResponseTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return "—";

  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remaining = total % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${remaining}s`;

  return `${remaining}s`;
}

export const BottomAnalytics: FC<BottomAnalyticsProps> = ({
  alerts,
  rescuers,
  history,
}) => {
  // Count both unassigned and assigned emergencies that are not resolved.
  const activeAlerts = alerts.filter(
    (alert) => alert.status === "ACTIVE" || alert.status === "ASSIGNED"
  ).length;

  // Count resolved SOS records whose resolution date is today.
  const today = new Date().toDateString();

  const resolvedToday = history.filter((item) => {
    if (!item.resolvedAt) return false;

    const date = new Date(item.resolvedAt);

    return (
      Number.isFinite(date.getTime()) &&
      date.toDateString() === today
    );
  }).length;

  // Average first-assignment response time for resolved cases with valid data.
  const responseTimes = history
    .map((item) => item.responseTimeSeconds)
    .filter((value): value is number =>
      typeof value === "number" &&
      Number.isFinite(value) &&
      value >= 0
    );

  const averageResponse = responseTimes.length
    ? responseTimes.reduce((sum, value) => sum + value, 0) /
      responseTimes.length
    : null;

  // ONLINE means available; BUSY and OFFLINE are not available.
  const availableUnits = rescuers.filter(
    (rescuer) => rescuer.status === "ONLINE"
  ).length;

  const totalUnits = rescuers.length;

  const stats = [
    {
      label: "Active Alerts",
      value: String(activeAlerts).padStart(2, "0"),
      Icon: Activity,
      color: "text-red-500",
      bg: "bg-red-500/10",
      border: "border-red-500/20"
    },
    {
      label: "Resolved Today",
      value: String(resolvedToday).padStart(2, "0"),
      Icon: ShieldCheck,
      color: "text-green-500",
      bg: "bg-green-500/10",
      border: "border-green-500/20"
    },
    {
      label: "Avg Response",
      value: formatResponseTime(averageResponse),
      Icon: Clock,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      border: "border-blue-500/20"
    },
    {
      label: "Available Units",
      value: `${availableUnits}/${totalUnits}`,
      Icon: Users,
      color: "text-purple-500",
      bg: "bg-purple-500/10",
      border: "border-purple-500/20"
    },
  ];

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-[#0A0F1C]/80 backdrop-blur-xl border border-slate-700/60 rounded-2xl p-4 flex gap-8 shadow-[0_8px_32px_rgba(0,0,0,0.5)] z-20">
      {stats.map((stat, index) => {
        const Icon = stat.Icon;

        return (
          <div key={stat.label} className="contents">
            {index > 0 && (
              <div className="w-px h-10 bg-slate-800 shrink-0" />
            )}

            <div className="flex items-center gap-4 px-2 min-w-0">
              <div
                className={`w-10 h-10 shrink-0 rounded-full ${stat.bg} border ${stat.border} flex items-center justify-center`}
              >
                <Icon className={`w-5 h-5 ${stat.color}`} />
              </div>

              <div className="min-w-0">
                <div className="text-2xl font-bold text-white leading-none whitespace-nowrap">
                  {stat.value}
                </div>

                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mt-1 whitespace-nowrap">
                  {stat.label}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};