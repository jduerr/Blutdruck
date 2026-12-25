import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS measurements (
 id TEXT PRIMARY KEY, timestamp INTEGER NOT NULL, receivedAt INTEGER NOT NULL, timezoneOffset INTEGER,
  systolic INTEGER NOT NULL, diastolic INTEGER NOT NULL, pulse INTEGER,
 deviceId TEXT, deviceName TEXT, profileId TEXT, rawHex TEXT, header INTEGER, unknownValue INTEGER,
 source TEXT, note TEXT, bloodPressureSyncStatus TEXT, heartRateSyncStatus TEXT,
 healthConnectBloodPressureId TEXT, healthConnectHeartRateId TEXT, createdAt INTEGER, updatedAt INTEGER
);
CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, name TEXT NOT NULL, alias TEXT, profileId TEXT, lastSeen INTEGER, battery INTEGER);
CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, name TEXT NOT NULL, isDefault INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sync_queue (measurementId TEXT NOT NULL, kind TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, nextAttempt INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(measurementId,kind));
CREATE INDEX IF NOT EXISTS idx_measurements_timestamp ON measurements(timestamp);
CREATE INDEX IF NOT EXISTS idx_measurements_device ON measurements(deviceId);
CREATE INDEX IF NOT EXISTS idx_measurements_profile ON measurements(profileId);
CREATE INDEX IF NOT EXISTS idx_measurements_sync ON measurements(bloodPressureSyncStatus,heartRateSyncStatus);
CREATE UNIQUE INDEX IF NOT EXISTS idx_health_bp_id ON measurements(healthConnectBloodPressureId) WHERE healthConnectBloodPressureId IS NOT NULL;
PRAGMA user_version=2;`;

const MIGRATE_V2 = `
CREATE TABLE measurements_v2 (
 id TEXT PRIMARY KEY, timestamp INTEGER NOT NULL, receivedAt INTEGER NOT NULL, timezoneOffset INTEGER,
 systolic INTEGER NOT NULL, diastolic INTEGER NOT NULL, pulse INTEGER,
 deviceId TEXT, deviceName TEXT, profileId TEXT, rawHex TEXT, header INTEGER, unknownValue INTEGER,
 source TEXT, note TEXT, bloodPressureSyncStatus TEXT, heartRateSyncStatus TEXT,
 healthConnectBloodPressureId TEXT, healthConnectHeartRateId TEXT, createdAt INTEGER, updatedAt INTEGER
);
INSERT INTO measurements_v2 SELECT * FROM measurements;
DROP TABLE measurements;
ALTER TABLE measurements_v2 RENAME TO measurements;
CREATE INDEX idx_measurements_timestamp ON measurements(timestamp);
CREATE INDEX idx_measurements_device ON measurements(deviceId);
CREATE INDEX idx_measurements_profile ON measurements(profileId);
CREATE INDEX idx_measurements_sync ON measurements(bloodPressureSyncStatus,heartRateSyncStatus);
CREATE UNIQUE INDEX idx_health_bp_id ON measurements(healthConnectBloodPressureId) WHERE healthConnectBloodPressureId IS NOT NULL;
PRAGMA user_version=2;`;

@Injectable({ providedIn: 'root' })
export class DatabaseService {
  private connection?: SQLiteDBConnection;
  private opening?: Promise<SQLiteDBConnection>;
  async db(): Promise<SQLiteDBConnection> {
    if (!Capacitor.isNativePlatform()) throw new Error('SQLite steht nur in der nativen App (Android/iOS) bereit. Browser: nur isolierter Simulationsmodus.');
    if (this.connection) return this.connection;
    this.opening ??= this.open();
    try { return await this.opening; } catch (error) { this.opening = undefined; throw error; }
  }
  private async open(): Promise<SQLiteDBConnection> {
    const sqlite = new SQLiteConnection(CapacitorSQLite);
    const existing = await sqlite.isConnection('samico', false);
    const db = existing.result ? await sqlite.retrieveConnection('samico', false) : await sqlite.createConnection('samico', false, 'no-encryption', 1, false);
    await db.open();
    const version = await db.query('PRAGMA user_version');
    const row = version.values?.[0] as { user_version?: number } | undefined;
    if (!row?.user_version) await db.execute(SCHEMA);
    else if (row.user_version === 1) await db.execute(MIGRATE_V2);
    this.connection = db;
    return db;
  }
  async reset(): Promise<void> {
    const db = await this.db();
    await db.execute('DELETE FROM sync_queue; DELETE FROM measurements; DELETE FROM devices; DELETE FROM profiles;');
  }
}
