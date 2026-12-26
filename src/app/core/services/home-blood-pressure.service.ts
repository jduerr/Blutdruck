import { Injectable } from '@angular/core';
import { Measurement } from '../models/measurement.model';

// NVL Hypertonie, chapter 3, table 4: home monitoring averages across seven
// days; a 135/85 mmHg cut-off applies to the average, not to one reading.
// https://www.nvl-programm.de/themen/hypertonie/version-1/kapitel-3
export const HOME_BP_REFERENCE = { systolic: 135, diastolic: 85 } as const;

export interface HomeBloodPressureAssessment {
  profileId: string;
  start: number;
  end: number;
  count: number;
  systolic: number;
  diastolic: number;
  range: 'belowReference' | 'atOrAboveReference';
}

@Injectable({ providedIn: 'root' })
export class HomeBloodPressureService {
  assess(measurements: readonly Measurement[], profileId: string): HomeBloodPressureAssessment | null {
    if (!profileId) return null;
    // Imported and manually entered values have no confirmed home-measurement
    // context. Never mix people or infer a diagnosis from a single record.
    const readings = measurements.filter(m => m.profileId === profileId && m.source === 'BLE' &&
      Number.isFinite(m.timestamp) && Number.isFinite(m.systolic) && Number.isFinite(m.diastolic) &&
      m.systolic >= 40 && m.systolic <= 300 && m.diastolic >= 20 && m.diastolic <= 200 &&
      m.diastolic <= m.systolic);
    if (!readings.length) return null;
    const latest = new Date(Math.max(...readings.map(m => m.timestamp)));
    const start = new Date(latest.getFullYear(), latest.getMonth(), latest.getDate() - 6);
    const end = new Date(latest.getFullYear(), latest.getMonth(), latest.getDate() + 1);
    const days = Array.from({ length: 7 }, () => ({ morning: 0, evening: 0 }));
    const selected = readings.filter(m => {
      if (m.timestamp < start.getTime() || m.timestamp >= end.getTime()) return false;
      const time = new Date(m.timestamp);
      const index = Math.round((new Date(time.getFullYear(), time.getMonth(), time.getDate()).getTime() - start.getTime()) / 86400000);
      const hour = time.getHours();
      if (hour < 12) { days[index].morning++; return true; }
      if (hour >= 18) { days[index].evening++; return true; }
      return false;
    });
    // Without at least two morning and two evening measurements on each of
    // seven consecutive days, show no classification at all.
    if (days.some(day => day.morning < 2 || day.evening < 2)) return null;
    const systolic = selected.reduce((sum,m) => sum + m.systolic,0) / selected.length;
    const diastolic = selected.reduce((sum,m) => sum + m.diastolic,0) / selected.length;
    return {
      profileId, start:start.getTime(), end:end.getTime() - 1, count:selected.length,
      systolic, diastolic,
      range:systolic >= HOME_BP_REFERENCE.systolic || diastolic >= HOME_BP_REFERENCE.diastolic
        ? 'atOrAboveReference' : 'belowReference'
    };
  }
}
