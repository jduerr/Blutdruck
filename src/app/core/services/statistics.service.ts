import { Injectable } from '@angular/core';
import { Measurement } from '../models/measurement.model';
import { Period } from '../models/settings.model';
export interface Summary { average: number; min: number; max: number; count: number; }
export function summarize(values: number[]): Summary | null {
  if (!values.length) return null;
  return { average: values.reduce((a,b) => a+b, 0) / values.length, min: Math.min(...values), max: Math.max(...values), count: values.length };
}
export function filterPeriod(measurements: Measurement[], period: Period, now = Date.now(), from?: number, to?: number): Measurement[] {
  const sorted = [...measurements].sort((a,b) => b.timestamp - a.timestamp);
  if (period.startsWith('last')) return sorted.slice(0,Number(period.slice(4)));
  if (period === 'all') return sorted;
  if (period === 'custom') return sorted.filter(m => m.timestamp >= (from ?? 0) && m.timestamp <= (to ?? Infinity));
  if (period === 'today') { const start = new Date(now); start.setHours(0,0,0,0); return sorted.filter(m => m.timestamp >= start.getTime() && m.timestamp <= now); }
  const days = Number(period.slice(0,-1));
  return sorted.filter(m => m.timestamp >= now - days * 86400000 && m.timestamp <= now);
}
@Injectable({ providedIn: 'root' })
export class StatisticsService {
  filter = filterPeriod;
  summarize = summarize;
}
