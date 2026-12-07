
import {
  FC,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router";

import {
  Search,
  Bell,
  Activity,
  ChevronDown,
  MapPin,
  Shield,
  AlertTriangle,
  X,
  User,
  Phone,
  ShieldCheck,
  LogOut,
} from "lucide-react";

import { ArsLogo } from "./ArsLogo";
import { SOSAlert, Rescuer } from "../data";

export interface HostNotification {
  id: string;
  message: string;
  timestamp?: string | number;
}

interface TopHeaderProps {
  onlineCount: number;
  rescuers: Rescuer[];
  alerts: SOSAlert[];
  notifications: HostNotification[];
  onSelectRescuer: (rescuer: Rescuer) => void;
  onSelectAlert: (alert: SOSAlert) => void;
  onSearchLocation: (location: string) => void;
  onClearNotifications: () => void;
}

export const TopHeader: FC<TopHeaderProps> = ({
  onlineCount,
  rescuers,
  alerts,
  notifications,
  onSelectRescuer,
  onSelectAlert,
  onSearchLocation,
  onClearNotifications,
}) => {
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // ============================================
  // ADMIN PROFILE DETAILS
  // ============================================

  const [adminName, setAdminName] = useState("Admin");
  const [adminPhone, setAdminPhone] = useState("");

  useEffect(() => {
    const savedName = localStorage.getItem("adminName");
    const savedPhone = localStorage.getItem("adminPhone");

    if (savedName?.trim()) {
      setAdminName(savedName.trim());
    }

    if (savedPhone?.trim()) {
      setAdminPhone(savedPhone.trim());
    }
  }, []);

  // ============================================
  // ADMIN INITIALS
  // ============================================

  const adminInitials = adminName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // ============================================
  // CLOSE PROFILE WITH ESCAPE KEY
  // ============================================

  useEffect(() => {
    if (!profileOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [profileOpen]);

  // ============================================
  // LOGOUT
  // ============================================

  const handleLogout = () => {
    const confirmed = window.confirm(
      "Are you sure you want to logout from ARS Command Center?"
    );

    if (!confirmed) return;

    // Remove saved admin details
    localStorage.removeItem("adminName");
    localStorage.removeItem("adminPhone");

    // Close profile
    setProfileOpen(false);

    // Redirect to login page
    navigate("/");
  };

  // ============================================
  // SEARCH RESULTS
  // ============================================

  const searchResults = useMemo(() => {
    const query = searchText.trim().toLowerCase();

    if (!query) {
      return {
        rescuers: [],
        alerts: [],
      };
    }

    return {
      rescuers: rescuers
        .filter((rescuer) =>
          `${rescuer.rescuerId} ${rescuer.rescuerName}`
            .toLowerCase()
            .includes(query)
        )
        .slice(0, 5),

      alerts: alerts
        .filter((alert) =>
          `${alert.id} ${alert.message} ${alert.victimName || ""}`
            .toLowerCase()
            .includes(query)
        )
        .slice(0, 5),
    };
  }, [searchText, rescuers, alerts]);

  const hasResults =
    searchResults.rescuers.length > 0 ||
    searchResults.alerts.length > 0;

  // ============================================
  // LOCATION SEARCH
  // ============================================

  const handleLocationSearch = () => {
    const query = searchText.trim();

    if (!query) return;

    onSearchLocation(query);
    setSearchOpen(false);
  };

  // ============================================
  // RESCUER SEARCH
  // ============================================

  const handleRescuerClick = (rescuer: Rescuer) => {
    onSelectRescuer(rescuer);
    setSearchText("");
    setSearchOpen(false);
  };

  // ============================================
  // SOS SEARCH
  // ============================================

  const handleAlertClick = (alert: SOSAlert) => {
    onSelectAlert(alert);
    setSearchText("");
    setSearchOpen(false);
  };

  // ============================================
  // HEADER UI
  // ============================================

  return (
    <>
      <header className="h-16 bg-[#0A0F1C]/95 backdrop-blur-md border-b border-slate-800/60 flex items-center justify-between px-6 z-50 shadow-md relative">

        {/* LEFT SECTION */}

        <div className="flex items-center gap-6 min-w-0">

          {/* LOGO */}

          <div className="flex items-center gap-3 pr-4 border-r border-slate-800/60 shrink-0">

            <ArsLogo className="w-8 h-8 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]" />

            <span className="font-bold text-white tracking-wide text-sm hidden md:block">
              ARS Command Center
            </span>

          </div>

          {/* SYSTEM LIVE */}

          <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-full shrink-0">

            <div className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />

              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
            </div>

            <span className="text-xs font-bold tracking-wide text-blue-400">
              SYSTEM LIVE
            </span>

          </div>

          <div className="h-5 w-px bg-slate-700 shrink-0" />

          {/* ONLINE RESCUERS */}

          <div className="flex items-center gap-2 text-sm whitespace-nowrap">

            <Activity className="w-4 h-4 text-blue-400" />

            <span className="text-slate-300">
              Rescuers Online:{" "}
              <strong className="text-white">
                {onlineCount}
              </strong>
            </span>

          </div>

        </div>

        {/* RIGHT SECTION */}

        <div className="flex items-center gap-4 shrink-0">

          {/* ================================== */}
          {/* SEARCH */}
          {/* ================================== */}

          <div className="relative">

            <div className="relative">

              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />

              <input
                type="text"
                value={searchText}
                placeholder="Search ID, Location, Name..."
                onChange={(event) => {
                  setSearchText(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    handleLocationSearch();
                  }

                  if (event.key === "Escape") {
                    setSearchOpen(false);
                  }
                }}
                className="w-64 bg-slate-900 border border-slate-700/60 rounded-full pl-9 pr-9 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition-all"
              />

              {searchText && (
                <button
                  onClick={() => {
                    setSearchText("");
                    setSearchOpen(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

            </div>

            {/* SEARCH DROPDOWN */}

            {searchOpen && searchText.trim() && (
              <div className="absolute right-0 top-12 w-80 max-h-[420px] overflow-y-auto rounded-xl border border-slate-700 bg-[#0D1525] shadow-2xl z-[100]">

                {/* RESCUER RESULTS */}

                {searchResults.rescuers.map((rescuer) => (
                  <button
                    key={rescuer.rescuerId}
                    onClick={() => handleRescuerClick(rescuer)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-blue-500/10 border-b border-slate-800"
                  >

                    <Shield className="w-4 h-4 text-blue-400 shrink-0" />

                    <div className="min-w-0">

                      <p className="text-sm text-white font-semibold truncate">
                        {rescuer.rescuerName}
                      </p>

                      <p className="text-xs text-slate-400">
                        ID: {rescuer.rescuerId} · {rescuer.status}
                      </p>

                    </div>

                  </button>
                ))}

                {/* SOS RESULTS */}

                {searchResults.alerts.map((alert) => (
                  <button
                    key={alert.id}
                    onClick={() => handleAlertClick(alert)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-red-500/10 border-b border-slate-800"
                  >

                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />

                    <div className="min-w-0">

                      <p className="text-sm text-white font-semibold truncate">
                        SOS: {alert.id}
                      </p>

                      <p className="text-xs text-slate-400 truncate">
                        {alert.message}
                      </p>

                    </div>

                  </button>
                ))}

                {/* LOCATION SEARCH */}

                <button
                  onClick={handleLocationSearch}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-blue-500/10"
                >

                  <MapPin className="w-4 h-4 text-blue-400 shrink-0" />

                  <div>

                    <p className="text-sm text-blue-300 font-semibold">
                      Search this location
                    </p>

                    <p className="text-xs text-slate-500 truncate">
                      {searchText}
                    </p>

                  </div>

                </button>

                {!hasResults && (
                  <p className="px-4 py-2 text-xs text-slate-500">
                    No matching rescuer or SOS found. You can search this location.
                  </p>
                )}

              </div>
            )}

          </div>

          {/* ================================== */}
          {/* NOTIFICATION BELL */}
          {/* ================================== */}

          <div className="relative">

            <button
              onClick={() =>
                setNotificationOpen((open) => !open)
              }
              className="relative p-2.5 text-slate-400 hover:text-white transition-colors bg-slate-900 rounded-full border border-slate-800 hover:border-blue-500/50"
              aria-label="Open notifications"
              aria-expanded={notificationOpen}
            >

              <Bell className="w-5 h-5" />

              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 flex items-center justify-center bg-red-500 text-white text-[10px] font-bold border-2 border-[#0A0F1C] rounded-full">
                  {notifications.length > 9
                    ? "9+"
                    : notifications.length}
                </span>
              )}

            </button>

            {/* NOTIFICATION DROPDOWN */}

            {notificationOpen && (
              <div className="absolute right-0 top-12 w-80 max-h-[420px] overflow-hidden rounded-xl border border-slate-700 bg-[#0D1525] shadow-2xl z-[100]">

                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">

                  <div>

                    <p className="text-sm font-bold text-white">
                      Notifications
                    </p>

                    <p className="text-xs text-slate-400">
                      {notifications.length} new SOS notification(s)
                    </p>

                  </div>

                  {notifications.length > 0 && (
                    <button
                      onClick={onClearNotifications}
                      className="text-xs text-blue-400 hover:text-blue-300"
                    >
                      Clear all
                    </button>
                  )}

                </div>

                <div className="max-h-[340px] overflow-y-auto">

                  {notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">

                      <Bell className="w-7 h-7 text-slate-600 mx-auto mb-2" />

                      <p className="text-sm text-slate-400">
                        No new notifications
                      </p>

                    </div>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          const alert = alerts.find(
                            (entry) =>
                              String(entry.id) === String(item.id)
                          );

                          if (alert) {
                            onSelectAlert(alert);
                          }

                          setNotificationOpen(false);
                        }}
                        className="w-full flex items-start gap-3 px-4 py-3 text-left border-b border-slate-800 hover:bg-red-500/10 transition-colors"
                      >

                        <span className="mt-1 w-2 h-2 rounded-full bg-red-500 shrink-0" />

                        <div className="min-w-0">

                          <p className="text-sm text-red-400 font-bold">
                            New SOS Alert
                          </p>

                          <p className="text-xs text-white mt-1">
                            Emergency ID: {item.id}
                          </p>

                          <p className="text-xs text-slate-400 mt-1 break-words">
                            {item.message}
                          </p>

                        </div>

                      </button>
                    ))
                  )}

                </div>

              </div>
            )}

          </div>

          {/* ================================== */}
          {/* ADMIN PROFILE BUTTON */}
          {/* ================================== */}

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex items-center gap-3 pl-4 border-l border-slate-800/60 hover:bg-slate-800/40 rounded-lg py-1.5 px-2 transition-colors"
            aria-label="View admin profile"
          >

            <div className="w-10 h-10 rounded-full bg-blue-900 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold shadow-[0_0_10px_rgba(59,130,246,0.2)]">
              {adminInitials || "AD"}
            </div>

            <div className="flex flex-col text-left">

              <span className="text-sm font-semibold text-white leading-tight">
                {adminName}
              </span>

              <span className="text-[10px] text-slate-400 uppercase tracking-wide">
                HOST
              </span>

            </div>

            <ChevronDown
              className={`w-4 h-4 text-slate-500 transition-transform ${
                profileOpen ? "rotate-180" : ""
              }`}
            />

          </button>

        </div>
      </header>

      {/* ====================================== */}
      {/* ADMIN PROFILE MODAL */}
      {/* ====================================== */}

      {profileOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setProfileOpen(false);
            }
          }}
        >

          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#0D1525] shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-profile-title"
          >

            {/* MODAL HEADER */}

            <div className="relative border-b border-slate-800 bg-[#111D32] px-6 py-6">

              <button
                onClick={() => setProfileOpen(false)}
                className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-slate-700/60 hover:text-white"
                aria-label="Close profile"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center text-center">

                <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-blue-500/50 bg-blue-900 text-2xl font-bold text-blue-300 shadow-[0_0_30px_rgba(59,130,246,0.2)]">
                  {adminInitials || "AD"}
                </div>

                <h2
                  id="admin-profile-title"
                  className="mt-4 text-xl font-bold text-white"
                >
                  {adminName}
                </h2>

                <p className="mt-1 text-xs font-semibold tracking-widest text-blue-400">
                  HOST ADMINISTRATOR
                </p>

                <span className="mt-3 inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400">

                  <span className="h-2 w-2 rounded-full bg-green-400" />

                  HOST ACCOUNT

                </span>

              </div>
            </div>

            {/* PROFILE DETAILS */}

            <div className="space-y-4 p-6">

              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Admin Information
              </h3>

              {/* NAME */}

              <div className="flex items-center gap-4 rounded-xl border border-slate-700/60 bg-[#101B2D] p-4">

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                  <User className="w-5 h-5 text-blue-400" />
                </div>

                <div className="min-w-0">

                  <p className="text-xs text-slate-500">
                    Full Name
                  </p>

                  <p className="mt-1 break-words text-sm font-semibold text-white">
                    {adminName}
                  </p>

                </div>

              </div>

              {/* PHONE */}

              <div className="flex items-center gap-4 rounded-xl border border-slate-700/60 bg-[#101B2D] p-4">

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                  <Phone className="w-5 h-5 text-blue-400" />
                </div>

                <div className="min-w-0">

                  <p className="text-xs text-slate-500">
                    Registered Phone Number
                  </p>

                  <p className="mt-1 break-words text-sm font-semibold text-white">
                    {adminPhone || "Not provided"}
                  </p>

                </div>

              </div>

              {/* ROLE */}

              <div className="flex items-center gap-4 rounded-xl border border-slate-700/60 bg-[#101B2D] p-4">

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                  <ShieldCheck className="w-5 h-5 text-blue-400" />
                </div>

                <div>

                  <p className="text-xs text-slate-500">
                    Role
                  </p>

                  <p className="mt-1 text-sm font-semibold text-white">
                    Host
                  </p>

                </div>

              </div>

              
            </div>

            {/* ================================== */}
            {/* PROFILE FOOTER */}
            {/* ================================== */}

            <div className="border-t border-slate-800 bg-[#080F1C] p-5 space-y-3">

              {/* CLOSE PROFILE BUTTON */}

              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white transition hover:bg-blue-500 active:scale-[0.98]"
              >
                Close Profile
              </button>

              {/* LOGOUT BUTTON */}

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-600 py-3 text-sm font-bold text-white shadow-lg shadow-red-950/20 transition hover:bg-red-500 active:scale-[0.98]"
              >

                <LogOut className="w-4 h-4" />

                Logout

              </button>

            </div>

          </div>
        </div>
      )}
    </>
  );
};
