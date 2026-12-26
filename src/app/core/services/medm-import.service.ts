import { Injectable } from '@angular/core';
import { DatabaseService } from './database.service';
import { MeasurementRepository } from '../repositories/measurement.repository';
import { ProfileRepository } from '../repositories/profile.repository';
import { MeasurementService } from './measurement.service';
import { Measurement } from '../models/measurement.model';

const HEADER = ['Datum', 'Zeit', 'Sys', 'Dia', 'Puls', 'Position', 'Arm', 'Quelle'];
export const MEDM_MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 10000;

export interface MedmReading {
  timestamp: number;
  systolic: number;
  diastolic: number;
  pulse: number;
  position: string;
  arm: string;
  origin: string;
  fingerprint: string;
}

export interface MedmImportResult { imported: number; skipped: number; }

function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false, closed = false;
  const finishField = () => { row.push(field); field = ''; closed = false; };
  const finishRow = () => {
    finishField();
    rows.push(row);
    if (rows.length > MAX_ROWS + 1) throw new Error('Zu viele CSV-Zeilen.');
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i+1] === '"') { field += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else field += char;
    } else if (char === ',') finishField();
    else if (char === '\r' || char === '\n') {
      if (char === '\r' && text[i+1] === '\n') i++;
      finishRow();
    } else if (char === '"' && !field && !closed) quoted = true;
    else if (closed || char === '"') throw new Error('Ungültiges CSV-Format.');
    else field += char;
    if (field.length > 512) throw new Error('CSV-Feld zu lang.');
  }
  if (quoted) throw new Error('Ungültiges CSV-Format.');
  if (field || row.length || closed) finishRow();
  return rows;
}

export function parseMedmCsv(text: string): MedmReading[] {
  if (new TextEncoder().encode(text).length > MEDM_MAX_BYTES) throw new Error('CSV-Datei ist zu groß.');
  const rows = csvRows(text.replace(/^\uFEFF/, ''));
  if (rows[0]?.length !== HEADER.length || rows[0].some((value,i) => value !== HEADER[i]))
    throw new Error('MedM-BP-Spalten nicht erkannt.');
  if (rows.length < 2) throw new Error('Keine Messungen in der CSV-Datei.');
  return rows.slice(1).map((cells,index) => {
    if (cells.length !== HEADER.length) throw new Error(`Ungültige CSV-Zeile ${index+2}.`);
    const [day,clock,sys,dia,pulse,position,arm,origin] = cells.map(value => value.trim());
    const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
    const time = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(clock);
    if (!date || !time) throw new Error(`Ungültiges Datum in CSV-Zeile ${index+2}.`);
    const [year,month,dayOfMonth] = date.slice(1).map(Number);
    const hour = Number(time[1]), minute = Number(time[2]), second = Number(time[3] ?? 0);
    const timestamp = new Date(year,month-1,dayOfMonth,hour,minute,second);
    if (year < 1970 || timestamp.getFullYear() !== year || timestamp.getMonth() !== month-1 ||
        timestamp.getDate() !== dayOfMonth || timestamp.getHours() !== hour ||
        timestamp.getMinutes() !== minute || timestamp.getSeconds() !== second)
      throw new Error(`Ungültiges Datum in CSV-Zeile ${index+2}.`);
    const systolic = Number(sys), diastolic = Number(dia), heartRate = Number(pulse);
    if (!/^\d+$/.test(sys) || !/^\d+$/.test(dia) || !/^\d+$/.test(pulse) ||
        !Number.isInteger(systolic) || !Number.isInteger(diastolic) || !Number.isInteger(heartRate) ||
        systolic < 40 || systolic > 300 || diastolic < 20 || diastolic > 200 ||
        diastolic > systolic || heartRate < 20 || heartRate > 250)
      throw new Error(`Ungültige Messwerte in CSV-Zeile ${index+2}.`);
    if ([position,arm,origin].some(value => value.length > 100))
      throw new Error(`Metadaten in CSV-Zeile ${index+2} zu lang.`);
    return {
      timestamp:timestamp.getTime(),systolic,diastolic,pulse:heartRate,position,arm,origin,
      // The export has no stable record ID. Use the complete source row, not
      // the selected profile, so re-imports do not create copies for others.
      fingerprint:JSON.stringify([day,clock,systolic,diastolic,heartRate,position,arm,origin])
    };
  });
}

async function medmId(fingerprint: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',
    new TextEncoder().encode(`samico-medm-bp-v1:${fingerprint}`)));
  const bytes = digest.slice(0,16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80; // custom UUID version
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2,'0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

@Injectable({ providedIn: 'root' })
export class MedmImportService {
  private busy = false;
  constructor(private readonly database: DatabaseService, private readonly repo: MeasurementRepository,
    private readonly profiles: ProfileRepository, private readonly measurements: MeasurementService) {}

  async import(readings: readonly MedmReading[], profileId: string): Promise<MedmImportResult> {
    if (this.busy) throw new Error('Ein Import läuft bereits.');
    if (!readings.length || readings.length > MAX_ROWS) throw new Error('Ungültige Anzahl CSV-Zeilen.');
    if (!profileId || !await this.profiles.all().then(profiles => profiles.some(p => p.id === profileId)))
      throw new Error('Zuerst ein vorhandenes Zielprofil auswählen.');
    this.busy = true;
    try {
      // Avoid holding a SQLite transaction open while hashing in WebCrypto.
      const entries: Array<{reading:MedmReading;id:string}> = [];
      for (const reading of readings) entries.push({reading,id:await medmId(reading.fingerprint)});
      const db = await this.database.db();
      let imported = 0, skipped = 0;
      const seen = new Set<string>();
      await db.beginTransaction();
      try {
        for (const {reading,id} of entries) {
          if (seen.has(id) || await this.repo.get(id)) { skipped++; continue; }
          seen.add(id);
          const now = Date.now();
          const note = [
            reading.position && `Position: ${reading.position}`,
            reading.arm && `Arm: ${reading.arm}`,
            reading.origin && `MedM-Quelle: ${reading.origin}`
          ].filter(Boolean).join(' · ');
          const measurement: Measurement = {
            id, timestamp:reading.timestamp, receivedAt:now,
            timezoneOffset:new Date(reading.timestamp).getTimezoneOffset(),
            systolic:reading.systolic, diastolic:reading.diastolic, pulse:reading.pulse,
            deviceId:null, deviceName:'MedM BP', profileId, rawHex:null,header:null,unknownValue:null,
            source:'medm', note:note || null, bloodPressureSyncStatus:'disabled',heartRateSyncStatus:'disabled',
            healthConnectBloodPressureId:null,healthConnectHeartRateId:null,createdAt:now,updatedAt:now
          };
          await this.repo.save(measurement,false);
          imported++;
        }
        await db.commitTransaction();
      } catch (error) {
        await db.rollbackTransaction();
        throw error;
      }
      await this.measurements.refresh();
      return {imported,skipped};
    } finally { this.busy = false; }
  }
}
