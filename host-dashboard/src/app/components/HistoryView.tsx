
import { FC, useEffect, useState } from "react";
import { HistoryLog } from "../data";
import { Clock, User, CheckCircle, RefreshCw } from "lucide-react";

const API_URL = "http://localhost:5000";

export const HistoryView: FC = () => {
  const [history, setHistory] = useState<HistoryLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = async () => {
    try {
      const response = await fetch(`${API_URL}/history`);

      if (!response.ok) {
        throw new Error("Failed to fetch emergency history");
      }

      const data: HistoryLog[] = await response.json();
      setHistory(data);
      setError("");
    } catch (err) {
      console.error("History fetch error:", err);
      setError("Unable to connect to backend. Please check the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();

    const interval = setInterval(fetchHistory, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex-1 bg-[#060913] p-8 overflow-y-auto">
      <div className="max-w-4xl mx-auto">

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <Clock className="w-6 h-6 text-blue-500" />
            Emergency Resolution History
          </h2>

          <button
            onClick={fetchHistory}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        <div className="bg-[#0A0F1C] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">

          {loading ? (
            <div className="p-8 text-center text-slate-400">
              Loading emergency history...
            </div>
          ) : error ? (
            <div className="p-8 text-center text-red-400">
              {error}
            </div>
          ) : history.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <Clock className="w-10 h-10 mx-auto mb-3 text-slate-600" />
              <p className="text-sm">
                No resolved emergencies yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/50 border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                    <th className="p-4 font-semibold">Alert ID</th>
                    <th className="p-4 font-semibold">Rescuer</th>
                    <th className="p-4 font-semibold">Resolved At</th>
                    <th className="p-4 font-semibold">Response Time</th>
                    <th className="p-4 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {history.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-800/20 transition-colors"
                    >
                      <td className="p-4 text-sm font-mono text-slate-300">
                        {log.alertId}
                      </td>

                      <td className="p-4 text-sm text-slate-300">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-slate-500" />
                          {log.rescuerName}
                        </div>
                      </td>

                      <td className="p-4 text-sm text-slate-400">
                        {log.resolvedAt
                          ? new Date(log.resolvedAt).toLocaleString()
                          : "—"}
                      </td>

                      <td className="p-4 text-sm text-slate-400">
                        {log.duration ?? "—"}
                      </td>

                      <td className="p-4 text-sm">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                          <CheckCircle className="w-3 h-3" />
                          RESOLVED
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
