
import React, { useState, useMemo, useEffect } from 'react';
import { SOSAlert } from '../data/mockData';
import { SOSCard } from './SOSCard';
import { RealMapView } from './RealMapView';
import {
  Activity,
  History,
  Filter,
  Map as MapIcon,
  List as ListIcon,
  LogOut,
  Wifi,
  RefreshCw,
  ShieldAlert,
  Navigation,
  CheckCircle2,
  Clock,
  MapPin,
  Loader2,
  Route,
  Radio,
  UserCheck,
  Mail,
  UserRound,
  X,
  Save,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useLocationTracking } from '../hooks/useLocationTracking';
import { useNavigate } from 'react-router';
import appIcon from '../../imports/app_icon.png';
import {
  fetchSOSData,
  fetchRescuers,
  fetchRescuerProfile,
  updateRescuerEmail,
  respondToAssignment,
  resolveAlert,
  Rescuer,
} from '../services/api';
import { transformBackendData } from '../utils/sosUtils';

type MainTab = 'Active' | 'History';
type ActiveFilter = 'Incoming' | 'Assigned' | 'Accepted';

type AssignmentState =
  | 'NONE'
  | 'REQUEST_SENT'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'RESOLVED';

function getAssignmentStatus(alert: SOSAlert): AssignmentState {
  return (
    (alert as SOSAlert & { assignmentStatus?: AssignmentState })
      .assignmentStatus || 'NONE'
  );
}

function normalizeStatus(status?: string): SOSAlert['status'] {
  const value = String(status || '').toUpperCase();

  if (value === 'ASSIGNED' || value === 'ACCEPTED') return 'Accepted';
  if (value === 'REACHED') return 'Reached';
  if (value === 'RESOLVED') return 'Resolved';

  return 'Pending';
}

// ============================================
// ACCEPTED TASK CARD
// ============================================

function AcceptedTaskCard({
  alert,
  onReached,
  onResolve,
  onSelect,
  isActive,
}: {
  alert: SOSAlert;
  onReached: (id: string) => void;
  onResolve: (id: string) => void;
  onSelect: () => void;
  isActive: boolean;
}) {
  const [address, setAddress] = useState('');
  const [addressLoading, setAddressLoading] = useState(true);
  const [addressError, setAddressError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadAddress = async () => {
      setAddressLoading(true);
      setAddressError('');

      try {
        const url = new URL(
          'https://nominatim.openstreetmap.org/reverse'
        );

        url.searchParams.set('format', 'jsonv2');
        url.searchParams.set('lat', String(alert.location.lat));
        url.searchParams.set('lon', String(alert.location.lng));
        url.searchParams.set('zoom', '18');
        url.searchParams.set('addressdetails', '1');
        url.searchParams.set('accept-language', 'en');

        const response = await fetch(url.toString(), {
          headers: { Accept: 'application/json' },
        });

        if (!response.ok) {
          throw new Error(
            response.status === 429
              ? 'Address lookup limit reached. Try again later.'
              : 'Unable to retrieve victim address.'
          );
        }

        const data = await response.json();

        if (!data?.address) {
          throw new Error('No mapped address found for this location.');
        }

        const a = data.address;

        const street = [
          a.house_number,
          a.road || a.pedestrian || a.residential,
        ].filter(Boolean).join(' ');

        const area =
          a.neighbourhood ||
          a.suburb ||
          a.quarter ||
          a.city_district ||
          '';

        const city =
          a.city ||
          a.town ||
          a.village ||
          a.municipality ||
          a.hamlet ||
          '';

        const district = a.state_district || a.county || '';
        const state = a.state || '';
        const pin = a.postcode || '';
        const country = a.country || 'India';

        const parts = [
          street,
          area,
          city,
          district ? `${district} District` : '',
          state,
          pin ? `PIN: ${pin}` : '',
          country,
        ].filter(Boolean);

        if (!cancelled) {
          setAddress(
            parts.join(', ') ||
            data.display_name ||
            'Address unavailable.'
          );
        }
      } catch (error) {
        if (!cancelled) {
          setAddressError(
            error instanceof Error
              ? error.message
              : 'Address lookup failed.'
          );
        }
      } finally {
        if (!cancelled) setAddressLoading(false);
      }
    };

    loadAddress();

    return () => {
      cancelled = true;
    };
  }, [alert.id, alert.location.lat, alert.location.lng]);

  const navigateUrl =
    `https://www.google.com/maps/dir/?api=1` +
    `&destination=${alert.location.lat},${alert.location.lng}` +
    `&travelmode=driving`;

  const isReached = alert.status === 'Reached';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      onClick={onSelect}
      className={`rounded-2xl border overflow-hidden cursor-pointer transition-all ${
        isActive
          ? 'border-blue-500/60 ring-1 ring-blue-500/30'
          : 'border-slate-700 hover:border-slate-600'
      } bg-[#10192B] shadow-xl shadow-black/20`}
    >
      <div className="p-4 border-b border-slate-700/70 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-bold">
              Accepted Mission
            </span>

            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
              isReached
                ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
            }`}>
              {isReached ? 'ON SITE' : 'ACCEPTED'}
            </span>
          </div>

          <p className="text-xs text-slate-500 font-mono mt-2 break-all">
            {alert.id}
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className={`text-xs font-bold ${
            alert.priority === 'High'
              ? 'text-red-400'
              : alert.priority === 'Medium'
                ? 'text-amber-400'
                : 'text-emerald-400'
          }`}>
            {alert.priority.toUpperCase()}
          </span>

          <p className="text-[10px] text-slate-500 mt-1">
            {new Date(alert.timestamp).toLocaleTimeString()}
          </p>
        </div>
      </div>

      {/* THREE-STEP TIMELINE */}
      <div className="p-4">
        <div className="relative space-y-5">
          <div className="flex gap-3 relative">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="w-px h-full min-h-8 bg-emerald-500/30 absolute top-8 left-4" />
            </div>

            <div className="pb-3">
              <p className="text-sm font-bold text-white">
                Mission Accepted
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Emergency request assigned to you successfully.
              </p>
              <p className="text-[10px] text-emerald-400 mt-2 font-semibold">
                STEP 01 · COMPLETED
              </p>
            </div>
          </div>

          <div className="flex gap-3 relative">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border ${
                isReached
                  ? 'bg-emerald-500/15 border-emerald-500/40'
                  : 'bg-blue-500/15 border-blue-500/40'
              }`}>
                {isReached
                  ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  : <MapPin className="w-4 h-4 text-blue-400" />
                }
              </div>
              <div className="w-px h-full min-h-8 bg-slate-700 absolute top-8 left-4" />
            </div>

            <div className="flex-1 min-w-0 pb-3">
              <p className="text-sm font-bold text-white">
                Victim Location
              </p>

              <p className="text-xs text-slate-400 mt-1">
                {isReached
                  ? 'You have reached the victim location.'
                  : 'Reach the victim location using navigation.'}
              </p>

              <div className="mt-3 bg-[#080F1F] border border-slate-700 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
                  <span className="text-[11px] font-bold tracking-wider text-blue-400">
                    VICTIM ADDRESS
                  </span>
                </div>

                {addressLoading ? (
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Fetching victim address...
                  </div>
                ) : (
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {address || 'Address unavailable.'}
                  </p>
                )}

                {addressError && (
                  <p className="text-[11px] text-amber-400 mt-2">
                    {addressError}
                  </p>
                )}

                <div className="mt-3 pt-2 border-t border-slate-700/70">
                  <p className="text-[10px] text-slate-500 font-mono">
                    GPS COORDINATES
                  </p>
                  <p className="text-xs text-slate-300 font-mono mt-1">
                    {alert.location.lat.toFixed(6)}, {alert.location.lng.toFixed(6)}
                  </p>
                </div>
              </div>

              <a
                href={navigateUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => event.stopPropagation()}
                className="mt-3 w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold py-3 transition-colors shadow-lg shadow-blue-950/30"
              >
                <Navigation className="w-4 h-4" />
                Navigate to Victim
              </a>

              {!isReached && (
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    onReached(alert.id);
                  }}
                  className="mt-2 w-full flex items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-sm font-bold py-2.5 transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                  Mark Reached
                </button>
              )}

              {isReached && (
                <p className="mt-3 text-xs text-emerald-400 font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Victim location reached
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-slate-400" />
            </div>

            <div className="flex-1">
              <p className="text-sm font-bold text-white">
                Mission Solved
              </p>

              <p className="text-xs text-slate-400 mt-1">
                Complete the rescue and confirm the emergency is resolved.
              </p>

              <p className="text-[10px] text-slate-500 mt-2 font-semibold">
                STEP 03 · {isReached ? 'READY TO COMPLETE' : 'PENDING'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-700/70">
          <button
            onClick={(event) => {
              event.stopPropagation();
              onResolve(alert.id);
            }}
            disabled={!isReached}
            className={`w-full flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-bold transition-all ${
              isReached
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/30'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isReached ? 'Mark Mission as Solved' : 'Mark Reached First'}
          </button>

          {!isReached && (
            <p className="text-center text-[10px] text-slate-500 mt-2">
              Mark the victim location as reached before solving the mission.
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export function Dashboard() {
  const [alerts, setAlerts] = useState<SOSAlert[]>([]);
  const [rescuers, setRescuers] = useState<Rescuer[]>([]);

  const [activeTab, setActiveTab] = useState<MainTab>('Active');
  const [activeFilter, setActiveFilter] =
    useState<ActiveFilter>('Incoming');

  const [activeAlertId, setActiveAlertId] =
    useState<string | null>(null);

  const [mobileView, setMobileView] =
    useState<'List' | 'Map'>('List');

  const [connectionStatus, setConnectionStatus] =
    useState<'connected' | 'disconnected' | 'error'>('disconnected');

  const [lastRefresh, setLastRefresh] = useState(new Date());

  const [processingIds, setProcessingIds] =
    useState<string[]>([]);

  // Rescuer profile state
  const [profileOpen, setProfileOpen] = useState(false);
  const [emailDraft, setEmailDraft] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [emailSaving, setEmailSaving] = useState(false);

  const { user, logout, updateEmail } = useAuth();
  const navigate = useNavigate();

  const CURRENT_RESCUER_ID = user?.id || 'rescuer_1';

  const rescuerLocation = useLocationTracking(
    user?.id,
    user?.name,
    !!user
  );

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // ============================================
  // OPEN RESCUER PROFILE
  // ============================================

  const handleOpenProfile = async () => {
    if (!user) {
      window.alert('Rescuer login information not found.');
      return;
    }

    setEmailDraft(user.email || '');
    setProfileOpen(true);
    setProfileLoading(true);

    try {
      const profile = await fetchRescuerProfile(user.id);

      if (profile) {
        setEmailDraft(profile.email || '');

        if (profile.email) {
          updateEmail(profile.email);
        }
      }
    } catch (error) {
      console.error('Unable to load rescuer profile:', error);
    } finally {
      setProfileLoading(false);
    }
  };

  // ============================================
  // SAVE RESCUER EMAIL
  // ============================================

  const handleSaveEmail = async () => {
    const email = emailDraft.trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      window.alert('Please enter a valid email address.');
      return;
    }

    if (!user) {
      window.alert('Rescuer login information not found.');
      return;
    }

    setEmailSaving(true);

    try {
      const savedProfile = await updateRescuerEmail(
        user.id,
        email,
        user.name,
        user.phone
      );

      if (!savedProfile) {
        window.alert(
          'Unable to save email. Please check the backend connection and try again.'
        );
        return;
      }

      updateEmail(savedProfile.email);
      setEmailDraft(savedProfile.email);
      setProfileOpen(false);

      window.alert('Email address saved successfully.');
    } catch (error) {
      console.error('Unable to save rescuer email:', error);
      window.alert('Unable to save email. Please try again.');
    } finally {
      setEmailSaving(false);
    }
  };

  // ============================================
  // LOAD BACKEND DATA
  // ============================================

  useEffect(() => {
    let isMounted = true;

    const loadBackendData = async () => {
      try {
        const [sosData, rescuerData] = await Promise.all([
          fetchSOSData(),
          fetchRescuers(),
        ]);

        const transformedAlerts = await Promise.all(
          sosData.map(async (data, index) => {
            let assignmentStatus =
              (data as typeof data & {
                assignmentStatus?: AssignmentState;
              }).assignmentStatus || 'NONE';

            assignmentStatus = String(
              assignmentStatus
            ).toUpperCase() as AssignmentState;

            if (assignmentStatus === 'NONE') {
              if (String(data.status).toUpperCase() === 'ASSIGNED') {
                assignmentStatus = 'ACCEPTED';
              }

              if (String(data.status).toUpperCase() === 'RESOLVED') {
                assignmentStatus = 'RESOLVED';
              }
            }

            const transformed = await transformBackendData(
              data,
              data.id ||
                `SOS-${data.timestamp}-${data.latitude.toFixed(4)}-${data.longitude.toFixed(4)}-${index}`,
              normalizeStatus(
                assignmentStatus === 'ACCEPTED'
                  ? 'ASSIGNED'
                  : assignmentStatus === 'RESOLVED'
                    ? 'RESOLVED'
                    : data.status
              ),
              data.assignedRescuer === CURRENT_RESCUER_ID,
              false,
              data.assignedRescuer
            );

            return {
              ...transformed,
              assignmentStatus,
            };
          })
        );

        if (!isMounted) return;

        setAlerts((previous) => {
          const previousMap = new Map(
            previous.map((alert) => [alert.id, alert])
          );

          return transformedAlerts.map((newAlert) => {
            const oldAlert = previousMap.get(newAlert.id);

            if (
              oldAlert?.status === 'Reached' &&
              newAlert.status === 'Accepted' &&
              oldAlert.assignedRescuer === CURRENT_RESCUER_ID
            ) {
              return {
                ...newAlert,
                status: 'Reached',
                assignedToMe: true,
                assignedRescuer: CURRENT_RESCUER_ID,
              };
            }

            return newAlert;
          });
        });

        setRescuers(rescuerData);
        setConnectionStatus('connected');
        setLastRefresh(new Date());
      } catch (error) {
        console.error('Failed to load backend data:', error);

        if (isMounted) {
          setConnectionStatus('error');
        }
      }
    };

    loadBackendData();

    const timer = setInterval(loadBackendData, 5000);

    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [CURRENT_RESCUER_ID]);

  // ============================================
  // PROCESSING STATE
  // ============================================

  const setProcessing = (id: string, processing: boolean) => {
    setProcessingIds((previous) =>
      processing
        ? [...previous.filter((item) => item !== id), id]
        : previous.filter((item) => item !== id)
    );
  };

  // ============================================
  // ACCEPT ASSIGNMENT
  // ============================================

  const handleAccept = async (id: string) => {
    const alert = alerts.find((item) => item.id === id);

    if (!alert || processingIds.includes(id)) return;

    if (getAssignmentStatus(alert) !== 'REQUEST_SENT') {
      window.alert('This assignment request is no longer available.');
      return;
    }

    setProcessing(id, true);

    try {
      const success = await respondToAssignment(
        id,
        CURRENT_RESCUER_ID,
        'ACCEPT'
      );

      if (!success) {
        throw new Error('Assignment acceptance failed');
      }

      setAlerts((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                status: 'Accepted',
                assignmentStatus: 'ACCEPTED',
                assignedToMe: true,
                assignedRescuer: CURRENT_RESCUER_ID,
                isNew: false,
              }
            : item
        )
      );

      setActiveFilter('Accepted');
      setActiveAlertId(id);
    } catch (error) {
      console.error('Unable to accept mission:', error);
      window.alert(
        'Unable to accept this request. Please check the backend connection.'
      );
    } finally {
      setProcessing(id, false);
    }
  };

  // ============================================
  // REJECT ASSIGNMENT
  // ============================================

  const handleReject = async (id: string) => {
    const alert = alerts.find((item) => item.id === id);

    if (!alert || processingIds.includes(id)) return;

    if (getAssignmentStatus(alert) !== 'REQUEST_SENT') {
      window.alert('This assignment request is no longer available.');
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to reject this rescue assignment?'
    );

    if (!confirmed) return;

    setProcessing(id, true);

    try {
      const success = await respondToAssignment(
        id,
        CURRENT_RESCUER_ID,
        'REJECT'
      );

      if (!success) {
        throw new Error('Assignment rejection failed');
      }

      setAlerts((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                assignmentStatus: 'REJECTED',
                assignedToMe: false,
                assignedRescuer: undefined,
                isNew: false,
              }
            : item
        )
      );

      window.alert(
        'Assignment rejected. Admin can now assign this SOS to another rescuer.'
      );
    } catch (error) {
      console.error('Unable to reject assignment:', error);
      window.alert(
        'Unable to reject this request. Please check the backend connection.'
      );
    } finally {
      setProcessing(id, false);
    }
  };

  // ============================================
  // MARK REACHED
  // ============================================

  const handleReached = (id: string) => {
    setAlerts((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, status: 'Reached' }
          : item
      )
    );
  };

  // ============================================
  // RESOLVE MISSION
  // ============================================

  const handleResolve = async (id: string) => {
    const alert = alerts.find((item) => item.id === id);

    if (
      !alert ||
      alert.status !== 'Reached' ||
      processingIds.includes(id)
    ) {
      return;
    }

    const confirmed = window.confirm(
      'Are you sure the rescue mission has been completed?'
    );

    if (!confirmed) return;

    setProcessing(id, true);

    try {
      const success = await resolveAlert(id);

      if (!success) {
        throw new Error('Backend resolve failed');
      }

      setAlerts((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                status: 'Resolved',
                assignmentStatus: 'RESOLVED',
                isNew: false,
              }
            : item
        )
      );
    } catch (error) {
      console.error('Unable to resolve mission:', error);
      window.alert(
        'Unable to complete the mission. Please try again.'
      );
    } finally {
      setProcessing(id, false);
    }
  };

  // ============================================
  // FILTER ALERTS
  // ============================================

  const displayedAlerts = useMemo(() => {
    let filtered = alerts;

    if (activeTab === 'History') {
      filtered = filtered.filter(
        (alert) => alert.status === 'Resolved'
      );
    } else if (activeFilter === 'Incoming') {
      filtered = filtered.filter((alert) => {
        const state = getAssignmentStatus(alert);

        return (
          alert.status !== 'Resolved' &&
          (
            state === 'NONE' ||
            state === 'REJECTED'
          )
        );
      });
    } else if (activeFilter === 'Assigned') {
      filtered = filtered.filter(
        (alert) =>
          alert.assignedRescuer === CURRENT_RESCUER_ID &&
          getAssignmentStatus(alert) === 'REQUEST_SENT'
      );
    } else {
      filtered = filtered.filter(
        (alert) =>
          alert.assignedRescuer === CURRENT_RESCUER_ID &&
          (
            getAssignmentStatus(alert) === 'ACCEPTED' ||
            alert.status === 'Accepted' ||
            alert.status === 'Reached'
          )
      );
    }

    const priorityWeight = {
      High: 3,
      Medium: 2,
      Low: 1,
    };

    return [...filtered].sort((a, b) => {
      if (priorityWeight[a.priority] !== priorityWeight[b.priority]) {
        return priorityWeight[b.priority] - priorityWeight[a.priority];
      }

      return (
        new Date(b.timestamp).getTime() -
        new Date(a.timestamp).getTime()
      );
    });
  }, [alerts, activeTab, activeFilter, CURRENT_RESCUER_ID]);

  const incomingCount = alerts.filter((item) => {
    const state = getAssignmentStatus(item);

    return (
      item.status !== 'Resolved' &&
      (state === 'NONE' || state === 'REJECTED')
    );
  }).length;

  const assignedCount = alerts.filter(
    (item) =>
      item.assignedRescuer === CURRENT_RESCUER_ID &&
      getAssignmentStatus(item) === 'REQUEST_SENT'
  ).length;

  const acceptedCount = alerts.filter(
    (item) =>
      item.assignedRescuer === CURRENT_RESCUER_ID &&
      (
        getAssignmentStatus(item) === 'ACCEPTED' ||
        item.status === 'Accepted' ||
        item.status === 'Reached'
      )
  ).length;

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="flex flex-col h-screen bg-[#0b1120] text-slate-200 overflow-hidden font-sans">

      {/* HEADER */}
      <header className="flex-none h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4 md:px-6 z-30">

        {/* LEFT SIDE */}
        <div className="flex items-center gap-4">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30">
            <ShieldAlert className="w-6 h-6 text-blue-400" />
          </div>

          <div>
            <h1 className="text-lg font-bold text-white tracking-wide">
              ARS <span className="text-blue-400">RESCUER</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-semibold tracking-widest">
              ALERT RESCUE SYSTEM
            </p>
          </div>

          <div className="hidden lg:flex items-center gap-2 ml-8 border-l border-slate-700 pl-6">
            <button
              onClick={() => setActiveTab('Active')}
              className={`px-4 py-2 text-sm font-semibold rounded-md flex items-center gap-2 ${
                activeTab === 'Active'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Activity className="w-4 h-4" />
              Active Missions
            </button>

            <button
              onClick={() => setActiveTab('History')}
              className={`px-4 py-2 text-sm font-semibold rounded-md flex items-center gap-2 ${
                activeTab === 'History'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <History className="w-4 h-4" />
              History
            </button>
          </div>
        </div>

        {/* USER DETAILS */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOpenProfile}
            className="hidden md:flex flex-col items-end border-r border-slate-700 pr-4 hover:opacity-80 transition-opacity"
            title="View Rescuer Profile"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white">
                {user?.name}
              </span>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] px-1.5 py-0.5 rounded font-bold">
                ON DUTY
              </span>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {user?.phone}
            </span>
            <span className="text-[9px] text-blue-400">
              VIEW PROFILE
            </span>
          </button>

          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold ${
            connectionStatus === 'connected'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : connectionStatus === 'error'
                ? 'bg-red-500/10 border-red-500/20 text-red-400'
                : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400'
          }`}>
            <Wifi className="w-3.5 h-3.5" />
            <span className="hidden sm:block">
              {connectionStatus === 'connected'
                ? 'LIVE SYSTEM'
                : connectionStatus === 'error'
                  ? 'CONNECTION ERROR'
                  : 'CONNECTING'}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg border border-transparent"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>

          <div className="flex md:hidden p-1 bg-slate-800 rounded-lg border border-slate-700">
            <button
              onClick={() => setMobileView('List')}
              className={`p-2 rounded-md ${mobileView === 'List' ? 'bg-slate-600 text-white' : 'text-slate-400'}`}
            >
              <ListIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => setMobileView('Map')}
              className={`p-2 rounded-md ${mobileView === 'Map' ? 'bg-slate-600 text-white' : 'text-slate-400'}`}
            >
              <MapIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* RESCUER PROFILE MODAL */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setProfileOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.96 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#10192B] p-6 shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-labelledby="rescuer-profile-title"
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2
                    id="rescuer-profile-title"
                    className="text-xl font-bold text-white"
                  >
                    Rescuer Profile
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Your personal information
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Close profile"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/70 p-4">
                  <UserRound className="text-blue-400" size={22} />
                  <div>
                    <p className="text-[10px] font-bold text-slate-500">
                      FULL NAME
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {user?.name || 'Not available'}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
                  <p className="text-[10px] font-bold text-slate-500">
                    RESCUER ID
                  </p>
                  <p className="mt-1 font-mono text-sm text-white">
                    {user?.id || 'Not available'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
                  <p className="text-[10px] font-bold text-slate-500">
                    PHONE NUMBER
                  </p>
                  <p className="mt-1 text-sm text-white">
                    {user?.phone || 'Not available'}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="rescuer-profile-email"
                    className="mb-2 flex items-center gap-2 text-[10px] font-bold text-slate-400"
                  >
                    <Mail size={14} className="text-blue-400" />
                    EMAIL ADDRESS
                  </label>

                  <input
                    id="rescuer-profile-email"
                    type="email"
                    autoComplete="email"
                    value={emailDraft}
                    onChange={(event) => setEmailDraft(event.target.value)}
                    disabled={profileLoading || emailSaving}
                    placeholder={
                      profileLoading
                        ? 'Loading saved email...'
                        : 'Enter your email address'
                    }
                    className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-500 disabled:opacity-60"
                  />

                  {profileLoading && (
                    <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Loading profile...
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="flex-1 rounded-xl border border-slate-700 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSaveEmail}
                  disabled={profileLoading || emailSaving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {emailSaving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {emailSaving ? 'Saving...' : 'Save Email'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MOBILE MAIN TABS */}
      <div className="lg:hidden flex-none flex gap-2 bg-slate-900 border-b border-slate-800 p-2">
        <button
          onClick={() => setActiveTab('Active')}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold ${activeTab === 'Active' ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-400'}`}
        >
          Active Missions
        </button>
        <button
          onClick={() => setActiveTab('History')}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold ${activeTab === 'History' ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-400'}`}
        >
          History
        </button>
      </div>

      {/* MAIN CONTENT */}
      <main className="flex-1 overflow-hidden relative">
        <div className="absolute inset-0 flex flex-col md:flex-row p-0 md:p-4 gap-4">

          {/* ALERT / TASK LIST */}
          <div className={`flex-none w-full md:w-[420px] lg:w-[480px] h-full flex flex-col bg-slate-900/80 md:rounded-2xl border-0 md:border border-slate-700 shadow-2xl overflow-hidden ${
            mobileView === 'Map' ? 'hidden md:flex' : 'flex'
          }`}>

            {/* LIST HEADER */}
            <div className="flex-none p-4 border-b border-slate-800 bg-slate-800/50">
              <div className="flex justify-between items-center">
                <h2 className="font-bold text-white flex items-center gap-2">
                  {activeTab === 'History'
                    ? 'Mission History'
                    : activeFilter === 'Incoming'
                      ? 'Incoming Alerts'
                      : activeFilter === 'Assigned'
                        ? 'Assigned to Me'
                        : 'Accepted Tasks'}

                  <span className="bg-slate-950 text-slate-300 text-xs py-0.5 px-2 rounded-full border border-slate-700">
                    {displayedAlerts.length}
                  </span>
                </h2>

                <Filter className="w-4 h-4 text-slate-500" />
              </div>

              {/* THREE ACTIVE TABS */}
              {activeTab === 'Active' && (
                <div className="grid grid-cols-3 gap-2 mt-4 p-1 rounded-xl bg-slate-950 border border-slate-800">

                  <button
                    onClick={() => setActiveFilter('Incoming')}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-lg py-2.5 px-1 text-[10px] sm:text-xs font-bold transition-all ${
                      activeFilter === 'Incoming'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Radio className="w-4 h-4" />
                    <span>Incoming Alerts</span>
                    <span className="text-[10px] opacity-80">
                      {incomingCount}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveFilter('Assigned')}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-lg py-2.5 px-1 text-[10px] sm:text-xs font-bold transition-all ${
                      activeFilter === 'Assigned'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Assigned to Me</span>
                    <span className="text-[10px] opacity-80">
                      {assignedCount}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveFilter('Accepted')}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-lg py-2.5 px-1 text-[10px] sm:text-xs font-bold transition-all ${
                      activeFilter === 'Accepted'
                        ? 'bg-emerald-600 text-white shadow-lg'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Route className="w-4 h-4" />
                    <span>Accepted Tasks</span>
                    <span className="text-[10px] opacity-80">
                      {acceptedCount}
                    </span>
                  </button>

                </div>
              )}
            </div>

            {/* LIST CONTENT */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 relative no-scrollbar">
              <AnimatePresence mode="popLayout">
                {displayedAlerts.length > 0 ? (
                  displayedAlerts.map((alert) => {
                    const isActive = activeAlertId === alert.id;
                    const isProcessing = processingIds.includes(alert.id);

                    if (
                      activeTab === 'Active' &&
                      activeFilter === 'Accepted'
                    ) {
                      return (
                        <div key={alert.id} className="relative">
                          {isProcessing && (
                            <div className="absolute inset-0 z-20 bg-slate-950/50 rounded-2xl flex items-center justify-center">
                              <Loader2 className="w-7 h-7 text-blue-400 animate-spin" />
                            </div>
                          )}

                          <AcceptedTaskCard
                            alert={alert}
                            isActive={isActive}
                            onSelect={() => setActiveAlertId(alert.id)}
                            onReached={handleReached}
                            onResolve={handleResolve}
                          />
                        </div>
                      );
                    }

                    return (
                      <div key={alert.id} className="relative">
                        {isProcessing && (
                          <div className="absolute inset-0 z-20 bg-slate-950/50 rounded-xl flex items-center justify-center">
                            <Loader2 className="w-7 h-7 text-blue-400 animate-spin" />
                          </div>
                        )}

                        <SOSCard
                          alert={alert}
                          isActive={isActive}
                          onClick={() => setActiveAlertId(alert.id)}
                          showAssignmentActions={activeFilter === 'Assigned'}
                          onUpdateStatus={(id, status) => {
                            if (status === 'Accepted') {
                              handleAccept(id);
                            }
                          }}
                          onReject={handleReject}
                        />
                      </div>
                    );
                  })
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center h-full text-slate-500 text-sm p-6 text-center"
                  >
                    <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center mb-4">
                      <ShieldAlert className="w-8 h-8 opacity-50" />
                    </div>

                    <p className="font-semibold text-slate-300">
                      {activeTab === 'History'
                        ? 'No completed missions'
                        : activeFilter === 'Assigned'
                          ? 'No assignments sent to you'
                          : activeFilter === 'Accepted'
                            ? 'No accepted tasks yet'
                            : 'No incoming alerts'}
                    </p>

                    <p className="text-xs mt-2 text-slate-600">
                      {activeTab === 'History'
                        ? 'Completed missions will appear here.'
                        : activeFilter === 'Incoming'
                          ? 'Waiting for new SOS signals...'
                          : activeFilter === 'Assigned'
                            ? 'Admin-assigned requests will appear here.'
                            : 'Accept an assignment to see your mission timeline here.'}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* MAP */}
          <div className={`flex-1 h-full min-h-0 relative ${
            mobileView === 'List' ? 'hidden md:block' : 'block'
          }`}>
            <RealMapView
              alerts={alerts}
              activeAlertId={activeAlertId}
              rescuerLocation={rescuerLocation}
              onMarkerClick={(id) => {
                setActiveAlertId(id);

                const clickedAlert = alerts.find(
                  (item) => item.id === id
                );

                setActiveTab('Active');

                if (
                  clickedAlert?.assignedRescuer === CURRENT_RESCUER_ID &&
                  getAssignmentStatus(clickedAlert) === 'REQUEST_SENT'
                ) {
                  setActiveFilter('Assigned');
                } else if (
                  clickedAlert?.assignedRescuer === CURRENT_RESCUER_ID &&
                  (
                    getAssignmentStatus(clickedAlert) === 'ACCEPTED' ||
                    clickedAlert.status === 'Accepted' ||
                    clickedAlert.status === 'Reached'
                  )
                ) {
                  setActiveFilter('Accepted');
                } else {
                  setActiveFilter('Incoming');
                }

                if (window.innerWidth < 768) {
                  setMobileView('List');
                }
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
