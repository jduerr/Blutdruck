export interface SyncQueueEntry { measurementId: string; kind: 'bloodPressure' | 'heartRate'; attempts: number; nextAttempt: number; }
