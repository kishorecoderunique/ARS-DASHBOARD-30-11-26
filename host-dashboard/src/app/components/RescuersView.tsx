
import { FC } from "react";
import { Rescuer } from "../data";
import {
  Users,
  MapPin,
  Radio,
  ShieldCheck,
  Wifi,
  WifiOff,
} from "lucide-react";

interface RescuersViewProps {
  rescuers: Rescuer[];
}

export const RescuersView: FC<RescuersViewProps> = ({ rescuers }) => {
  const onlineCount = rescuers.filter(
    (r) => r.status === "ONLINE"
  ).length;

  const busyCount = rescuers.filter(
    (r) => r.status === "BUSY"
  ).length;

  const offlineCount = rescuers.filter(
    (r) => r.status === "OFFLINE"
  ).length;

  return (
    <div className="flex-1 overflow-y-auto bg-[#060913] p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <Users className="text-blue-500" />
              Rescuer Management
            </h2>
            <p className="text-sm text-slate-400 mt-2">
              Monitor rescuer locations and availability
            </p>
          </div>

          <span className="text-sm text-blue-400 bg-blue-500/10 border border-blue-500/30 px-4 py-2 rounded-xl">
            {rescuers.length} Registered Rescuers
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-[#0A0F1C] border border-green-500/20 rounded-xl p-5">
            <Wifi className="text-green-400 mb-3" />
            <p className="text-2xl font-bold text-white">{onlineCount}</p>
            <p className="text-xs text-slate-400 mt-1">Online Rescuers</p>
          </div>

          <div className="bg-[#0A0F1C] border border-orange-500/20 rounded-xl p-5">
            <Radio className="text-orange-400 mb-3" />
            <p className="text-2xl font-bold text-white">{busyCount}</p>
            <p className="text-xs text-slate-400 mt-1">Busy Rescuers</p>
          </div>

          <div className="bg-[#0A0F1C] border border-slate-700 rounded-xl p-5">
            <WifiOff className="text-slate-500 mb-3" />
            <p className="text-2xl font-bold text-white">{offlineCount}</p>
            <p className="text-xs text-slate-400 mt-1">Offline Rescuers</p>
          </div>
        </div>

        {rescuers.length === 0 ? (
          <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl p-12 text-center">
            <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-white font-semibold">
              No Rescuers Found
            </h3>
            <p className="text-slate-500 text-sm mt-2">
              Rescuer details will appear when data is received from the backend.
            </p>
          </div>
        ) : (
          <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800">
              <h3 className="font-bold text-white">Rescuer Directory</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-900/60 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="p-4">Rescuer</th>
                    <th className="p-4">Rescuer ID</th>
                    <th className="p-4">Location</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {rescuers.map((rescuer) => (
                    <tr
                      key={rescuer.rescuerId}
                      className="hover:bg-slate-800/30"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-blue-500/10 flex items-center justify-center">
                            <ShieldCheck className="text-blue-400 w-5 h-5" />
                          </div>
                          <span className="text-sm font-semibold text-white">
                            {rescuer.rescuerName}
                          </span>
                        </div>
                      </td>

                      <td className="p-4 text-xs font-mono text-slate-400">
                        {rescuer.rescuerId}
                      </td>

                      <td className="p-4 text-xs text-slate-400">
                        {rescuer.latitude.toFixed(4)},{" "}
                        {rescuer.longitude.toFixed(4)}
                      </td>

                      <td className="p-4">
                        <span
                          className={`text-xs font-bold px-3 py-1.5 rounded-lg border ${
                            rescuer.status === "ONLINE"
                              ? "bg-green-500/10 text-green-400 border-green-500/20"
                              : rescuer.status === "BUSY"
                              ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
                              : "bg-slate-500/10 text-slate-400 border-slate-500/20"
                          }`}
                        >
                          {rescuer.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
