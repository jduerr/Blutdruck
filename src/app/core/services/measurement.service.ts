import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Measurement, NewMeasurement } from '../models/measurement.model';
import { MeasurementRepository } from '../repositories/measurement.repository';
import { SettingsService } from './settings.service';
import { SamicoMeasurement } from './samico-protocol.service';

export class DuplicateGuard {
  private seen = new Map<string, number>();
  accept(deviceId: string, rawHex: string, session: number, at: number, windowMs: number): boolean {
    const key = `${deviceId}:${session}:${rawHex}`;
    const previous = this.seen.get(key);
    for (const [entry, time] of this.seen) if (at - time > windowMs) this.seen.delete(entry);
    if (previous !== undefined && at - previous <= windowMs) return false;
    this.seen.set(key, at);
    return true;
  }
}
@Injectable({ providedIn: 'root' })
export class MeasurementService {
  readonly measurements$ = new BehaviorSubject<Measurement[]>([]);
  readonly duplicate = new DuplicateGuard();
  constructor(private readonly repo: MeasurementRepository, private readonly settings: SettingsService) {}
  async refresh(): Promise<void> { this.measurements$.next(await this.repo.all()); }
  async add(data: NewMeasurement): Promise<Measurement> {
    const now = Date.now();
    const measurement: Measurement = {
      id: crypto.randomUUID(), timestamp: data.timestamp ?? now, receivedAt: data.receivedAt ?? now,
      timezoneOffset: new Date(data.timestamp ?? now).getTimezoneOffset(),
      systolic: data.systolic, diastolic: data.diastolic, pulse: data.pulse, deviceId: data.deviceId ?? null,
      deviceName: data.deviceName ?? null, profileId: data.profileId ?? null, rawHex: data.rawHex ?? null,
      header: data.header ?? null, unknownValue: data.unknownValue ?? null, source: data.source, note: data.note ?? null,
       bloodPressureSyncStatus: 'disabled', heartRateSyncStatus: 'disabled', healthConnectBloodPressureId: data.healthConnectBloodPressureId ?? null,
      healthConnectHeartRateId: null, createdAt: now, updatedAt: now
    };
    await this.repo.save(measurement);
    this.measurements$.next([measurement, ...this.measurements$.value]);
    return measurement;
  }
  async receive(packet: SamicoMeasurement, deviceId: string, deviceName: string, profileId: string | null, session: number): Promise<Measurement | null> {
    const now = Date.now();
    if (!this.duplicate.accept(deviceId, packet.rawHex, session, now, this.settings.value.duplicateWindowSeconds * 1000)) return null;
    return this.add({ source: 'BLE', ...packet, unknownValue: packet.unknown, deviceId, deviceName, profileId, timestamp: now });
  }
  async delete(id: string): Promise<void> { await this.repo.delete(id); await this.refresh(); }
  async note(id: string, note: string): Promise<void> { await this.repo.updateNote(id, note); await this.refresh(); }
}
