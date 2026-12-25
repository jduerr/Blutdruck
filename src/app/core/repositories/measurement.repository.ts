import { Injectable } from '@angular/core';
import { DatabaseService } from '../services/database.service';
import { Measurement } from '../models/measurement.model';

const FIELDS = ['id','timestamp','receivedAt','timezoneOffset','systolic','diastolic','pulse','deviceId','deviceName','profileId','rawHex','header','unknownValue','source','note','bloodPressureSyncStatus','heartRateSyncStatus','healthConnectBloodPressureId','healthConnectHeartRateId','createdAt','updatedAt'] as const;
@Injectable({ providedIn: 'root' })
export class MeasurementRepository {
  constructor(private readonly database: DatabaseService) {}
  async save(m: Measurement, transaction = true): Promise<void> {
    const db = await this.database.db();
    await db.run(`INSERT INTO measurements (${FIELDS.join(',')}) VALUES (${FIELDS.map(() => '?').join(',')})`, FIELDS.map(field => m[field]),transaction);
  }
  async importedIdExists(platformId: string): Promise<boolean> {
    const result = await (await this.database.db()).query(
      'SELECT 1 FROM measurements WHERE healthConnectBloodPressureId=? LIMIT 1', [platformId]);
    return Boolean(result.values?.length);
  }
  async all(limit = 10000, offset = 0): Promise<Measurement[]> {
    const db = await this.database.db();
    const result = await db.query('SELECT * FROM measurements ORDER BY timestamp DESC LIMIT ? OFFSET ?', [limit, offset]);
    return (result.values ?? []) as unknown as Measurement[];
  }
  async get(id: string): Promise<Measurement | null> {
    const db = await this.database.db();
    const result = await db.query('SELECT * FROM measurements WHERE id=?', [id]);
    return (result.values?.[0] as unknown as Measurement | undefined) ?? null;
  }
  async delete(id: string): Promise<void> {
    const db = await this.database.db();
    await db.run('DELETE FROM sync_queue WHERE measurementId=?', [id]);
    await db.run('DELETE FROM measurements WHERE id=?', [id]);
  }
  async updateNote(id: string, note: string): Promise<void> {
    const db = await this.database.db();
    await db.run('UPDATE measurements SET note=?,updatedAt=? WHERE id=?', [note, Date.now(), id]);
  }
  async syncStatus(id: string, kind: 'bloodPressure' | 'heartRate', status: Measurement['bloodPressureSyncStatus'], recordId?: string): Promise<void> {
    const db = await this.database.db();
    const field = kind === 'bloodPressure' ? 'bloodPressureSyncStatus' : 'heartRateSyncStatus';
    const idField = kind === 'bloodPressure' ? 'healthConnectBloodPressureId' : 'healthConnectHeartRateId';
    await db.run(`UPDATE measurements SET ${field}=?,${idField}=?,updatedAt=? WHERE id=?`, [status, recordId ?? null, Date.now(), id]);
  }
}
