import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Measurement } from '../models/measurement.model';
import { DatabaseService } from './database.service';
import { HealthConnectService } from './health-connect.service';
import { MeasurementRepository } from '../repositories/measurement.repository';
import { SettingsService } from './settings.service';
import { DiagnosticService } from './diagnostic.service';
import { ActivityService } from './activity.service';
import { I18nService } from '../i18n/i18n.service';
export interface SyncResult { processed: number; succeeded: number; failed: number; remaining: number; blocked?: 'disabled' | 'unavailable' | 'permission'; }
@Injectable({providedIn:'root'})
export class SyncService {
  readonly lastSync$ = new BehaviorSubject<number | null>(null);
  readonly pending$ = new BehaviorSubject<number>(0);
  private processing?: Promise<SyncResult>;
  constructor(private readonly database: DatabaseService, private readonly health: HealthConnectService,
    private readonly repo: MeasurementRepository, private readonly settings: SettingsService, private readonly diagnostic: DiagnosticService,
    private readonly activity: ActivityService, private readonly i18n: I18nService) {}
  async enqueue(measurement: Measurement): Promise<void> {
    if (measurement.source === 'healthConnect' || measurement.source === 'medm') return;
    if (!this.settings.value.healthEnabled || !this.settings.value.healthProfileId || measurement.profileId !== this.settings.value.healthProfileId) return;
    const db = await this.database.db();
    for (const kind of ['bloodPressure','heartRate'] as const) {
      await db.run('INSERT OR IGNORE INTO sync_queue(measurementId,kind,attempts,nextAttempt) VALUES(?,?,0,0)',[measurement.id,kind]);
      await this.repo.syncStatus(measurement.id,kind,'pending');
    }
    await this.count();
    void this.process().catch(error=>this.diagnostic.add('Health Connect',String(error)));
  }
  async count(): Promise<void> {
    const result = await (await this.database.db()).query('SELECT COUNT(*) AS count FROM sync_queue');
    this.pending$.next(Number(result.values?.[0]?.['count'] ?? 0));
  }
  async queueExisting(): Promise<SyncResult> {
    if (!this.settings.value.healthEnabled || !this.settings.value.healthProfileId)
      return {processed:0,succeeded:0,failed:0,remaining:this.pending$.value,blocked:'disabled'};
    for (const measurement of await this.repo.all()) {
      if (measurement.source === 'healthConnect' || measurement.source === 'medm') continue;
      if (measurement.profileId !== this.settings.value.healthProfileId) continue;
      const db = await this.database.db();
      for (const kind of ['bloodPressure','heartRate'] as const) {
        const status = kind === 'bloodPressure' ? measurement.bloodPressureSyncStatus : measurement.heartRateSyncStatus;
        if (status === 'synced') continue;
        await db.run('INSERT OR IGNORE INTO sync_queue(measurementId,kind,attempts,nextAttempt) VALUES(?,?,0,0)',[measurement.id,kind]);
      }
    }
    await this.count();
    return this.process();
  }
  process(): Promise<SyncResult> {
    if (this.processing) return this.processing;
    this.processing = this.processQueue().finally(()=>{ this.processing = undefined; });
    return this.processing;
  }
  private async processQueue(): Promise<SyncResult> {
    if (!this.settings.value.healthEnabled || !this.settings.value.healthProfileId)
      return {processed:0,succeeded:0,failed:0,remaining:this.pending$.value,blocked:'disabled'};
    const task = this.activity.start(this.i18n.t('Health Connect wird geprüft …'));
    try {
      if (!await this.health.available())
        return {processed:0,succeeded:0,failed:0,remaining:this.pending$.value,blocked:'unavailable'};
      if (!await this.health.authorized())
        return {processed:0,succeeded:0,failed:0,remaining:this.pending$.value,blocked:'permission'};
      const db = await this.database.db();
      const queue = await db.query('SELECT measurementId,kind,attempts FROM sync_queue WHERE nextAttempt<=? ORDER BY nextAttempt LIMIT 100',[Date.now()]);
      const entries = queue.values ?? [];
      let processed = 0, succeeded = 0, failed = 0;
      if (entries.length) task.update(this.i18n.t('Health Connect: Messungen übertragen …'),0,entries.length);
      for (const row of entries) {
        if (!this.settings.value.healthEnabled) break;
        const id = String(row['measurementId']), kind = String(row['kind']) as 'bloodPressure' | 'heartRate';
        const measurement = await this.repo.get(id);
        if (!measurement || measurement.source === 'healthConnect' || measurement.source === 'medm' || measurement.profileId !== this.settings.value.healthProfileId) {
          await db.run('DELETE FROM sync_queue WHERE measurementId=? AND kind=?',[id,kind]);
          processed++; task.update(this.i18n.t('Health Connect: Messungen übertragen …'),processed,entries.length);
          continue;
        }
        const status = kind === 'bloodPressure' ? measurement.bloodPressureSyncStatus : measurement.heartRateSyncStatus;
        if (status === 'synced') {
          await db.run('DELETE FROM sync_queue WHERE measurementId=? AND kind=?',[id,kind]);
          processed++; task.update(this.i18n.t('Health Connect: Messungen übertragen …'),processed,entries.length);
          continue;
        }
        try {
          await this.health.write(measurement,kind);
          await this.repo.syncStatus(id,kind,'synced');
          await db.run('DELETE FROM sync_queue WHERE measurementId=? AND kind=?',[id,kind]);
          this.lastSync$.next(Date.now());
          succeeded++;
        } catch (error) {
          failed++;
          await this.repo.syncStatus(id,kind,'failed');
          const attempts = Number(row['attempts']) + 1;
          await db.run('UPDATE sync_queue SET attempts=?,nextAttempt=? WHERE measurementId=? AND kind=?',[attempts,Date.now()+Math.min(3600000,30000*2**Math.min(attempts,7)),id,kind]);
          this.diagnostic.add('Health Connect',String(error));
        }
        processed++;
        task.update(this.i18n.t('Health Connect: Messungen übertragen …'),processed,entries.length);
      }
      await this.count();
      return {processed,succeeded,failed,remaining:this.pending$.value};
    } finally { task.finish(); }
  }
}
