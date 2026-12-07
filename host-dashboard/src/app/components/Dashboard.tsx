
import { FC, useState, useEffect } from "react";

import { Sidebar } from "./Sidebar";
import { TopHeader, type HostNotification } from "./TopHeader";
import { MapSection } from "./MapSection";
import { RightPanel } from "./RightPanel";
import { BottomAnalytics } from "./BottomAnalytics";
import { HistoryView } from "./HistoryView";

import { LiveEmergencies } from "./LiveEmergencies";
import { RescuersView } from "./RescuersView";
import { AssignmentsView } from "./AssignmentsView";
import { AnalyticsView } from "./AnalyticsView";
import { SettingsView } from "./SettingsView";

import { SOSAlert, Rescuer, HistoryLog } from "../data";
import socket from "../../services/socket";

const BACKEND_API = "http://localhost:5000";

type BackendStatus = "CONNECTED" | "DISCONNECTED";

type AssignmentState =
  | "NONE"
  | "REQUEST_SENT"
  | "ACCEPTED"
  | "REJECTED"
  | "RESOLVED";

interface SOSNotification {
  id: string;
  message: string;
}

export const Dashboard: FC = () => {
  const [activeTab, setActiveTab] = useState("Dashboard");

  const [alerts, setAlerts] = useState<SOSAlert[]>([]);
  const [rescuers, setRescuers] = useState<Rescuer[]>([]);
  const [history, setHistory] = useState<HistoryLog[]>([]);

  const [selectedAlert, setSelectedAlert] =
    useState<SOSAlert | null>(null);

  const [selectedRescuer, setSelectedRescuer] =
    useState<Rescuer | null>(null);

  const [mapSearchLocation, setMapSearchLocation] =
    useState("");

  const [locateRequest, setLocateRequest] = useState(0);

  const [backendStatus, setBackendStatus] =
    useState<BackendStatus>("DISCONNECTED");

  // Existing SOS popup
  const [notification, setNotification] =
    useState<SOSNotification | null>(null);

  // Notification bell list
  const [notifications, setNotifications] =
    useState<HostNotification[]>([]);

  // ============================================
  // FETCH DASHBOARD DATA
  // ============================================

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      try {
        const [
          sosRes,
          rescuerRes,
          locationRes,
          historyRes,
        ] = await Promise.all([
          fetch(`${BACKEND_API}/sos`),
          fetch(`${BACKEND_API}/rescuers`),
          fetch(`${BACKEND_API}/rescuer-locations`),
          fetch(`${BACKEND_API}/history`),
        ]);

        if (
          !sosRes.ok ||
          !rescuerRes.ok ||
          !locationRes.ok ||
          !historyRes.ok
        ) {
          throw new Error("Dashboard API request failed");
        }

        const sosData = await sosRes.json();
        const rescuerData = await rescuerRes.json();
        const locationData = await locationRes.json();
        const historyData = await historyRes.json();

        if (!isMounted) return;

        // ============================================
        // FORMAT SOS ALERTS
        // ============================================

        const formattedAlerts: SOSAlert[] =
          Array.isArray(sosData)
            ? sosData.map((sos: any) => {
                const rawStatus = String(
                  sos.status || ""
                ).toUpperCase();

                let assignmentStatus: AssignmentState =
                  String(
                    sos.assignmentStatus || "NONE"
                  ).toUpperCase() as AssignmentState;

                // Support older backend records
                if (
                  assignmentStatus === "NONE" &&
                  rawStatus === "ASSIGNED"
                ) {
                  assignmentStatus = "ACCEPTED";
                }

                if (rawStatus === "RESOLVED") {
                  assignmentStatus = "RESOLVED";
                }

                const assignedRescuer =
                  sos.assignedRescuer || sos.assignedTo;

                const status: SOSAlert["status"] =
                  assignmentStatus === "RESOLVED"
                    ? "RESOLVED"
                    : assignmentStatus === "ACCEPTED"
                    ? "ASSIGNED"
                    : "ACTIVE";

                const formattedAlert = {
                  id: sos.id,
                  victimName: "Emergency Victim",
                  message: sos.message,
                  battery: sos.battery,
                  timestamp: sos.timestamp,
                  lat: sos.latitude,
                  lng: sos.longitude,

                  severity:
                    sos.battery <= 20
                      ? "CRITICAL"
                      : sos.battery <= 50
                      ? "HIGH"
                      : "MEDIUM",

                  status,

                  assignedTo:
                    assignmentStatus === "REQUEST_SENT" ||
                    assignmentStatus === "ACCEPTED"
                      ? assignedRescuer
                      : undefined,

                  assignmentStatus,
                };

                return formattedAlert as SOSAlert;
              })
            : [];

        // ============================================
        // FORMAT RESCUER DATA
        // ============================================

        const locations = Array.isArray(locationData)
          ? locationData
          : [];

        const formattedRescuers: Rescuer[] =
          Array.isArray(rescuerData)
            ? rescuerData.map((rescuer: any) => {
                const liveLocation = locations.find(
                  (location: any) =>
                    String(location.rescuerId) ===
                    String(rescuer.id)
                );

                const rawStatus = String(
                  liveLocation?.status || "OFFLINE"
                ).toUpperCase();

                const status: Rescuer["status"] =
                  rawStatus === "ONLINE"
                    ? "ONLINE"
                    : rawStatus === "BUSY"
                    ? "BUSY"
                    : "OFFLINE";

                return {
                  rescuerId: rescuer.id,

                  rescuerName:
                    liveLocation?.rescuerName ||
                    rescuer.name,

                  latitude:
                    liveLocation?.latitude ?? 0,

                  longitude:
                    liveLocation?.longitude ?? 0,

                  status,
                };
              })
            : [];

        setAlerts(formattedAlerts);
        setRescuers(formattedRescuers);

        setHistory(
          Array.isArray(historyData)
            ? historyData
            : []
        );

        setBackendStatus("CONNECTED");

      } catch (error) {
        console.error("Dashboard fetch error:", error);

        if (isMounted) {
          setBackendStatus("DISCONNECTED");
        }
      }
    };

    fetchDashboardData();

    const refreshInterval = setInterval(
      fetchDashboardData,
      5000
    );

    return () => {
      isMounted = false;
      clearInterval(refreshInterval);
    };
  }, []);

  // ============================================
  // REAL-TIME SOCKET.IO UPDATES
  // ============================================

  useEffect(() => {
    const handleNewSOS = (sosData: any) => {
      const newAlert = {
        id: String(sosData.id),
        victimName: "Emergency Victim",
        message: sosData.message,
        battery: sosData.battery,
        timestamp: sosData.timestamp,
        lat: sosData.latitude,
        lng: sosData.longitude,

        severity:
          sosData.battery <= 20
            ? "CRITICAL"
            : sosData.battery <= 50
            ? "HIGH"
            : "MEDIUM",

        status: "ACTIVE" as SOSAlert["status"],

        assignmentStatus: "NONE" as AssignmentState,
      } as SOSAlert;

      // Add new SOS without duplicates
      setAlerts((previous) => {
        const alreadyExists = previous.some(
          (alert) => String(alert.id) === String(newAlert.id)
        );

        if (alreadyExists) return previous;

        return [newAlert, ...previous];
      });

      // Existing popup notification
      setNotification({
        id: String(sosData.id),
        message:
          sosData.message ||
          "A new emergency has been reported.",
      });

      // Notification bell list
      setNotifications((previous) => [
        {
          id: String(sosData.id),
          message:
            sosData.message ||
            "A new emergency has been reported.",
          timestamp: sosData.timestamp,
        },
        ...previous.filter(
          (item) =>
            String(item.id) !== String(sosData.id)
        ),
      ].slice(0, 30));
    };

    const handleRescuerUpdate = (rescuerData: any) => {
      setRescuers((previous) => {
        const updatedRescuer: Rescuer = {
          rescuerId: String(rescuerData.rescuerId),
          rescuerName: rescuerData.rescuerName,
          latitude: Number(rescuerData.latitude),
          longitude: Number(rescuerData.longitude),
          status: String(
            rescuerData.status || "ONLINE"
          ).toUpperCase() as Rescuer["status"],
        };

        const existingIndex = previous.findIndex(
          (rescuer) =>
            String(rescuer.rescuerId) ===
            String(updatedRescuer.rescuerId)
        );

        if (existingIndex >= 0) {
          const updated = [...previous];
          updated[existingIndex] = updatedRescuer;
          return updated;
        }

        return [...previous, updatedRescuer];
      });
    };

    socket.on("newSOS", handleNewSOS);

    socket.on(
      "rescuerLocationUpdate",
      handleRescuerUpdate
    );

    return () => {
      socket.off("newSOS", handleNewSOS);

      socket.off(
        "rescuerLocationUpdate",
        handleRescuerUpdate
      );
    };
  }, []);

  // ============================================
  // SELECT SOS FROM SEARCH / NOTIFICATION
  // ============================================

  const handleSelectAlert = (alert: SOSAlert) => {
    setSelectedAlert(alert);
    setSelectedRescuer(null);
    setMapSearchLocation("");
    setActiveTab("Dashboard");
    setLocateRequest((previous) => previous + 1);
  };

  // ============================================
  // SELECT RESCUER FROM SEARCH
  // ============================================

  const handleSelectRescuer = (rescuer: Rescuer) => {
    setSelectedRescuer(rescuer);
    setSelectedAlert(null);
    setMapSearchLocation("");
    setActiveTab("Dashboard");
    setLocateRequest((previous) => previous + 1);
  };

  // ============================================
  // SEARCH LOCATION
  // ============================================

  const handleSearchLocation = (location: string) => {
    setSelectedAlert(null);
    setSelectedRescuer(null);
    setMapSearchLocation(location);
    setActiveTab("Dashboard");
    setLocateRequest((previous) => previous + 1);
  };

  // ============================================
  // OPEN NEW EMERGENCY POPUP
  // ============================================

  const handleViewNotification = () => {
    if (!notification) return;

    const alert = alerts.find(
      (item) =>
        String(item.id) === String(notification.id)
    );

    if (alert) {
      handleSelectAlert(alert);
    } else {
      setActiveTab("Live Emergencies");
    }

    setNotification(null);
  };

  // ============================================
  // ASSIGN EMERGENCY - REQUEST SENT
  // ============================================

  const handleAssign = async (
    alertId: string,
    rescuerId: string
  ) => {
    try {
      const response = await fetch(
        `${BACKEND_API}/assign`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            sosId: alertId,
            rescuerId,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
          "Unable to send assignment request"
        );
      }

      setAlerts((previous) =>
        previous.map((alert) =>
          alert.id === alertId
            ? ({
                ...alert,
                status: "ACTIVE",
                assignedTo: rescuerId,
                assignmentStatus: "REQUEST_SENT",
              } as SOSAlert)
            : alert
        )
      );

      setSelectedAlert(null);

      window.alert(
        "Assignment request sent successfully! Waiting for rescuer response."
      );

    } catch (error) {
      console.error("Assignment error:", error);

      window.alert(
        error instanceof Error
          ? error.message
          : "Failed to send assignment request"
      );
    }
  };

  // ============================================
  // RESOLVE EMERGENCY
  // ============================================

  const handleResolve = async (alertId: string) => {
    try {
      const response = await fetch(
        `${BACKEND_API}/resolve`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            sosId: alertId,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
          "Failed to resolve emergency"
        );
      }

      setAlerts((previous) =>
        previous.map((alert) =>
          alert.id === alertId
            ? ({
                ...alert,
                status: "RESOLVED",
                assignmentStatus: "RESOLVED" as any,
              } as SOSAlert)
            : alert
        )
      );

      setSelectedAlert((previous) =>
        previous?.id === alertId ? null : previous
      );

      window.alert(
        "Emergency resolved successfully!"
      );

    } catch (error) {
      console.error("Resolve error:", error);

      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to resolve emergency. Please try again."
      );
    }
  };

  // ============================================
  // ACTIVE EMERGENCY COUNT
  // ============================================

  const activeAlertCount = alerts.filter(
    (alert) =>
      alert.status === "ACTIVE" ||
      alert.status === "ASSIGNED"
  ).length;

  // ============================================
  // REAL-TIME ONLINE RESCUER COUNT
  // ONLINE + BUSY
  // ============================================

  const onlineRescuerCount = rescuers.filter(
    (rescuer) =>
      rescuer.status === "ONLINE" ||
      rescuer.status === "BUSY"
  ).length;

  // ============================================
  // DASHBOARD CONTENT
  // ============================================

  const renderContent = () => {
    switch (activeTab) {
      case "Dashboard":
        return (
          <div className="flex-1 flex overflow-hidden relative">
            <main className="flex-1 relative flex flex-col">

              <MapSection
                alerts={alerts}
                rescuers={rescuers}
                selectedAlert={selectedAlert}
                locateRequest={locateRequest}
                selectedRescuer={selectedRescuer}
                searchLocation={mapSearchLocation}
              />

              <BottomAnalytics
                alerts={alerts}
                rescuers={rescuers}
                history={history}
              />

            </main>

            <RightPanel
              alerts={alerts}
              rescuers={rescuers}
              selectedAlert={selectedAlert}
              onSelectAlert={setSelectedAlert}
              onLocateAlert={(alert) => {
                handleSelectAlert(alert);
              }}
              onAssign={handleAssign}
              onResolve={handleResolve}
            />
          </div>
        );

      case "Live Emergencies":
        return (
          <LiveEmergencies
            alerts={alerts}
            onLocate={(alert) => {
              handleSelectAlert(alert);
            }}
            onSelect={setSelectedAlert}
          />
        );

      case "Rescuers":
        return (
          <RescuersView rescuers={rescuers} />
        );

      case "Assignments":
        return (
          <AssignmentsView
            alerts={alerts}
            rescuers={rescuers}
            onAssign={handleAssign}
          />
        );

      case "History":
        return <HistoryView />;

      case "Analytics":
        return (
          <AnalyticsView
            alerts={alerts}
            rescuers={rescuers}
          />
        );

      case "Settings":
        return (
          <SettingsView
            backendStatus={backendStatus}
          />
        );

      default:
        return (
          <div className="flex-1 flex items-center justify-center bg-[#060913]">
            <p className="text-slate-400">
              Page not found
            </p>
          </div>
        );
    }
  };

  // ============================================
  // MAIN DASHBOARD UI
  // ============================================

  return (
    <div className="flex h-screen bg-[#060913] text-slate-200 overflow-hidden font-sans">

      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeAlertCount={activeAlertCount}
      />

      <div className="flex-1 flex flex-col relative min-w-0">

        {/* HEADER WITH SEARCH AND NOTIFICATIONS */}
        <TopHeader
          onlineCount={onlineRescuerCount}
          rescuers={rescuers}
          alerts={alerts}
          notifications={notifications}
          onSelectRescuer={handleSelectRescuer}
          onSelectAlert={handleSelectAlert}
          onSearchLocation={handleSearchLocation}
          onClearNotifications={() =>
            setNotifications([])
          }
        />

        {renderContent()}
      </div>

      {/* NEW SOS POPUP NOTIFICATION */}
      {notification && (
        <div className="fixed top-5 right-5 z-[9999] w-[340px] max-w-[calc(100vw-32px)]">

          <div className="rounded-xl border border-red-500/40 bg-[#15121a] shadow-2xl shadow-red-950/40 overflow-hidden">

            <div className="h-1 bg-red-500" />

            <div className="p-4">

              <div className="flex items-start gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                  <span className="text-xl">!</span>
                </div>

                <div className="min-w-0 flex-1">

                  <div className="flex items-center justify-between gap-2">

                    <p className="font-bold text-red-400">
                      NEW SOS ALERT
                    </p>

                    <button
                      onClick={() =>
                        setNotification(null)
                      }
                      className="text-slate-400 hover:text-white text-xl leading-none"
                      aria-label="Close notification"
                    >
                      ×
                    </button>

                  </div>

                  <p className="mt-1 text-sm text-white font-semibold">
                    Emergency ID: {notification.id}
                  </p>

                  <p className="mt-1 text-sm text-slate-400 break-words">
                    {notification.message}
                  </p>

                </div>
              </div>

              <button
                onClick={handleViewNotification}
                className="mt-4 w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500"
              >
                View Emergency
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  );
};
