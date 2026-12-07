
import { BackendSOSData, SOSAlert } from '../data/mockData';
import { transformBackendData } from '../utils/sosUtils';

// Backend API Configuration
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const WS_BASE_URL =
  import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:5000';

export interface Rescuer {
  id: string;
  name: string;
  phone: string;
}

export interface RescuerProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
}

export type AssignmentResponse = 'ACCEPT' | 'REJECT';

/**
 * WebSocket connection for real-time SOS alerts
 */
export class SOSWebSocket {
  private ws: WebSocket | null = null;
  private reconnectInterval: number = 5000;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private onMessageCallback: ((alert: SOSAlert) => void) | null = null;
  private onStatusChangeCallback:
    ((status: 'connected' | 'disconnected' | 'error') => void) | null = null;

  constructor() {
    this.connect();
  }

  private connect() {
    try {
      this.ws = new WebSocket(`${WS_BASE_URL}/sos-feed`);

      this.ws.onopen = () => {
        console.log('✅ WebSocket connected to backend');
        this.onStatusChangeCallback?.('connected');
        this.clearReconnectTimer();
      };

      this.ws.onmessage = async (event) => {
        try {
          const backendData: BackendSOSData = JSON.parse(event.data);
          const id = `SOS-${Date.now()}`;

          const alert = await transformBackendData(
            backendData,
            id,
            'Pending',
            false,
            true
          );

          this.onMessageCallback?.(alert);
        } catch (error) {
          console.error('Error processing WebSocket message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        this.onStatusChangeCallback?.('error');
      };

      this.ws.onclose = () => {
        console.warn('⚠️ WebSocket disconnected');
        this.onStatusChangeCallback?.('disconnected');
        this.scheduleReconnect();
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;

    this.reconnectTimer = setTimeout(() => {
      console.log('🔄 Attempting to reconnect WebSocket...');
      this.connect();
    }, this.reconnectInterval);
  }

  private clearReconnectTimer() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  onMessage(callback: (alert: SOSAlert) => void) {
    this.onMessageCallback = callback;
  }

  onStatusChange(
    callback: (status: 'connected' | 'disconnected' | 'error') => void
  ) {
    this.onStatusChangeCallback = callback;
  }

  disconnect() {
    this.clearReconnectTimer();

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

/**
 * REST API calls for SOS management
 */

export async function fetchActiveAlerts(): Promise<SOSAlert[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/alerts/active`);
    if (!response.ok) throw new Error('Failed to fetch alerts');

    const backendAlerts: BackendSOSData[] = await response.json();

    return await Promise.all(
      backendAlerts.map((data, index) =>
        transformBackendData(
          data,
          `SOS-${Date.now()}-${index}`,
          'Pending',
          false,
          false
        )
      )
    );
  } catch (error) {
    console.error('Error fetching active alerts:', error);
    return [];
  }
}

export async function fetchAlertHistory(): Promise<SOSAlert[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/alerts/history`);
    if (!response.ok) throw new Error('Failed to fetch history');

    const backendAlerts: BackendSOSData[] = await response.json();

    return await Promise.all(
      backendAlerts.map((data, index) =>
        transformBackendData(
          data,
          `SOS-${Date.now()}-${index}`,
          'Resolved',
          false,
          false
        )
      )
    );
  } catch (error) {
    console.error('Error fetching alert history:', error);
    return [];
  }
}

export async function updateAlertStatus(
  alertId: string,
  newStatus: SOSAlert['status'],
  rescuerName: string
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/alerts/${alertId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status: newStatus,
        rescuer: rescuerName,
        timestamp: new Date().toISOString(),
      }),
    });

    return response.ok;
  } catch (error) {
    console.error('Error updating alert status:', error);
    return false;
  }
}

/**
 * Admin sends an assignment request to a rescuer.
 * This does NOT make the rescuer BUSY.
 */
export async function assignAlert(
  alertId: string,
  rescuerId: string
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sosId: alertId,
        rescuerId,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      console.error('Assignment request failed:', errorData);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error assigning alert:', error);
    return false;
  }
}

/**
 * Rescuer accepts or rejects an assignment request.
 */
export async function respondToAssignment(
  sosId: string,
  rescuerId: string,
  responseType: AssignmentResponse
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/assignment-response`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sosId,
        rescuerId,
        response: responseType,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      console.error('Assignment response failed:', errorData);
      return false;
    }

    console.log(`Assignment ${responseType.toLowerCase()} successful`);
    return true;
  } catch (error) {
    console.error('Error responding to assignment:', error);
    return false;
  }
}

export async function resolveAlert(alertId: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/resolve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sosId: alertId,
      }),
    });

    return response.ok;
  } catch (error) {
    console.error('Error resolving alert:', error);
    return false;
  }
}

export async function fetchSOSData(): Promise<BackendSOSData[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/sos`);

    if (!response.ok) {
      throw new Error('Failed to fetch SOS data');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching SOS data:', error);
    return [];
  }
}

export async function fetchRescuers(): Promise<Rescuer[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/rescuers`);

    if (!response.ok) {
      throw new Error('Failed to fetch rescuers');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching rescuers:', error);
    return [];
  }
}

export async function authenticateRescuer(
  name: string,
  phone: string
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, phone }),
    });

    return response.ok;
  } catch (error) {
    console.error('Error authenticating rescuer:', error);
    return false;
  }
}

// ============================================
// RESCUER PROFILE API
// ============================================

/**
 * Fetch a rescuer's profile from the backend.
 */
export async function fetchRescuerProfile(
  rescuerId: string
): Promise<RescuerProfile | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/rescuers/${encodeURIComponent(rescuerId)}/profile`
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(
        errorData?.message || 'Failed to fetch rescuer profile'
      );
    }

    const data = await response.json();

    return data.profile as RescuerProfile;
  } catch (error) {
    console.error('Error fetching rescuer profile:', error);
    return null;
  }
}

/**
 * Save or update a rescuer's email address.
 */
export async function updateRescuerEmail(
  rescuerId: string,
  email: string,
  name: string,
  phone: string
): Promise<RescuerProfile | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/rescuers/${encodeURIComponent(rescuerId)}/profile`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          name,
          phone,
        }),
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.message || 'Failed to update rescuer email'
      );
    }

    return data.profile as RescuerProfile;
  } catch (error) {
    console.error('Error updating rescuer email:', error);
    return null;
  }
}
