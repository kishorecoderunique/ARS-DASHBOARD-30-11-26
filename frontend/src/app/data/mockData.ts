
export type Priority = 'High' | 'Medium' | 'Low';
export type Status = 'Pending' | 'Accepted' | 'Reached' | 'Resolved';
export type TriggerType = 'voice' | 'manual';

// Backend data format
export interface BackendSOSData {
  id?: string;
  latitude: number;
  longitude: number;
  message: string;
  battery: number;
  timestamp: string;
  status?: string;
  assignedRescuer?: string;
}

// Frontend enhanced data
export interface SOSAlert {
  id: string;
  message: string;
  battery: number;
  aiSummary: string;
  priority: Priority;
  triggerType: TriggerType;
  timestamp: string;
  location: {
    address: string;
    lat: number;
    lng: number;
  };
  status: Status;
  assignedToMe: boolean;
  assignedRescuer?: string;
  isNew?: boolean;
}

// No demo SOS alerts.
// Alerts will come from the real backend SOS API.
export const mockSOSData: SOSAlert[] = [];
