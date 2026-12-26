import { Injectable } from '@angular/core';
import type { HealthSample } from '@capgo/capacitor-health';
import { MeasurementRepository } from '../repositories/measurement.repository';
import { MeasurementService } from './measurement.service';
import { HealthConnectService } from './health-connect.service';

export interface ImportResult {
  imported: number;
  skipped: number;
  own: number;
  existing: number;
  invalid: number;
}

const APP_ID = 'de.whilecoffee.bpressurenewgenmedicalsamico';

// Health Connect blood-pressure records do not contain a pulse. Never infer one
// from an unrelated heart-rate record, and never re-export imported records.
@Injectable({ providedIn: 'root' })
export class HealthImportService {
  private busy = false;
  constructor(private readonly health: HealthConnectService, private readonly repo: MeasurementRepository,
    private readonly measurements: MeasurementService) {}

  async importRecent(profileId: string, progress?: (current: number, total: number) => void): Promise<ImportResult> {
    if (!profileId) throw new Error('Zuerst ein Profil auswählen.');
    if (this.busy) throw new Error('Ein Import läuft bereits.');
    this.busy = true;
    try {
      if (!await this.health.available() || !await this.health.readAuthorized()) {
        throw new Error('Health Connect ist nicht verfügbar oder die Leseberechtigung fehlt.');
      }
      const end = Date.now();
      const start = end - 30 * 24 * 60 * 60 * 1000;
      const samples = await this.health.readBloodPressure(new Date(start).toISOString(), new Date(end).toISOString());
      let imported = 0, own = 0, existing = 0, invalid = 0;
      for (const [index,sample] of samples.entries()) {
        if (sample.sourceId === APP_ID) {
          own++;
        } else if (!this.valid(sample, start, end)) {
          invalid++;
        } else if (await this.repo.importedIdExists(sample.platformId!)) {
          existing++;
        } else {
          await this.measurements.add({
            source:'healthConnect', profileId, timestamp:Date.parse(sample.startDate),
            systolic:sample.systolic!, diastolic:sample.diastolic!, pulse:null,
            deviceName:sample.sourceName || sample.sourceId || 'Health Connect',
            healthConnectBloodPressureId:sample.platformId
          });
          imported++;
        }
        progress?.(index+1,samples.length);
      }
      return { imported, skipped:own+existing+invalid, own, existing, invalid };
    } finally { this.busy = false; }
  }

  private valid(sample: HealthSample, start: number, end: number): boolean {
    const time = Date.parse(sample.startDate);
    return sample.dataType === 'bloodPressure' && sample.unit === 'mmHg' &&
      Boolean(sample.platformId) &&
      Number.isFinite(time) && time >= start && time < end &&
      Number.isFinite(sample.systolic) && Number.isFinite(sample.diastolic) &&
      sample.systolic! >= 40 && sample.systolic! <= 300 &&
      sample.diastolic! >= 20 && sample.diastolic! <= sample.systolic!;
  }
}
