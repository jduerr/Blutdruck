export type SyncStatus = 'pending' | 'synced' | 'failed' | 'disabled';
export interface Measurement {
  id: string;
  timestamp: number;
  receivedAt: number;
  timezoneOffset: number;
  systolic: number;
  diastolic: number;
  pulse: number | null;
  deviceId: string | null;
  deviceName: string | null;
  profileId: string | null;
  rawHex: string | null;
  header: number | null;
  unknownValue: number | null;
  source: 'BLE' | 'manual' | 'healthConnect' | 'medm';
  note: string | null;
  bloodPressureSyncStatus: SyncStatus;
  heartRateSyncStatus: SyncStatus;
  healthConnectBloodPressureId: string | null;
  healthConnectHeartRateId: string | null;
  createdAt: number;
  updatedAt: number;
}
export type NewMeasurement = Pick<Measurement, 'systolic' | 'diastolic' | 'pulse' | 'source'> & Partial<Measurement>;
