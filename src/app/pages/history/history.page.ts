import { Component } from '@angular/core';
import { AlertController, RefresherCustomEvent } from '@ionic/angular';
import { Measurement } from '../../core/models/measurement.model';
import { MeasurementService } from '../../core/services/measurement.service';
import { DeviceRepository } from '../../core/repositories/device.repository';
import { ProfileRepository } from '../../core/repositories/profile.repository';
import { Device } from '../../core/models/device.model';
import { Profile } from '../../core/models/profile.model';
import { SyncService } from '../../core/services/sync.service';
import { ExportService } from '../../core/services/export.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { SyncStatus } from '../../core/models/measurement.model';
import { ActivityService } from '../../core/services/activity.service';
@Component({ selector: 'app-history', templateUrl: './history.page.html', styleUrls: ['./history.page.scss'], standalone: false })
export class HistoryPage {
  devices: Device[] = []; profiles: Profile[] = [];
  deviceId = ''; profileId = ''; status = ''; from = ''; to = ''; limit = 30;
  constructor(readonly measurements: MeasurementService, private readonly deviceRepo: DeviceRepository, private readonly profileRepo: ProfileRepository, private readonly alerts: AlertController,
    private readonly sync: SyncService, readonly exporter: ExportService, private readonly i18n: I18nService, private readonly activity: ActivityService) {}
  private async load(): Promise<void> {
    const [,devices,profiles] = await Promise.all([this.measurements.refresh(),this.deviceRepo.all(),this.profileRepo.all()]);
    this.devices = devices; this.profiles = profiles;
  }
  async ionViewWillEnter(): Promise<void> {
    try { await this.activity.track(this.i18n.t('Messungen werden geladen …'),()=>this.load()); } catch { /* browser has no native SQLite */ }
  }
  refresh(event: RefresherCustomEvent): Promise<void> { return this.activity.refresh(event,()=>this.load()); }
  get filtered(): Measurement[] {
    return this.measurements.measurements$.value.filter(m =>
      (!this.deviceId || m.deviceId === this.deviceId) && (!this.profileId || m.profileId === this.profileId) &&
      (!this.status || m.bloodPressureSyncStatus === this.status) &&
      (!this.from || m.timestamp >= new Date(this.from).getTime()) &&
      (!this.to || m.timestamp < new Date(this.to).getTime() + 86400000)).slice(0,this.limit);
  }
  get groups(): Array<{day:string;items:Measurement[]}> {
    const groups = new Map<string,Measurement[]>();
    for (const m of this.filtered) {
      const day = this.i18n.date(m.timestamp);
      groups.set(day,[...(groups.get(day) ?? []),m]);
    }
    return [...groups].map(([day,items])=>({day,items}));
  }
  async add(): Promise<void> {
    const alert = await this.alerts.create({ header: this.i18n.t('Manuelle Messung'), inputs: [
      {name:'systolic',type:'number',placeholder:this.i18n.t('Systolisch mmHg')},
      {name:'diastolic',type:'number',placeholder:this.i18n.t('Diastolisch mmHg')},
      {name:'pulse',type:'number',placeholder:this.i18n.t('Puls /min')}
    ], buttons: [{text:this.i18n.t('Abbrechen'),role:'cancel'}, {text:this.i18n.t('Speichern'),handler: (data: Record<string,string>) => {
      const systolic = Number(data['systolic']), diastolic = Number(data['diastolic']), pulse = Number(data['pulse']);
      if (!Number.isInteger(systolic) || !Number.isInteger(diastolic) || !Number.isInteger(pulse) || systolic < 40 || systolic > 300 || diastolic < 20 || diastolic > systolic || pulse < 20 || pulse > 250) return false;
       void this.activity.track(this.i18n.t('Messung wird gespeichert …'),
         async()=>{ const m = await this.measurements.add({source:'manual',systolic,diastolic,pulse,profileId:this.profileId || null}); await this.sync.enqueue(m); })
         .then(()=>this.activity.toast(this.i18n.t('Messung gespeichert')))
         .catch(error=>this.activity.toast(String(error),'danger'));
       return true;
    }}]});
    await alert.present();
  }
  profileName(id: string | null): string { return this.profiles.find(p => p.id === id)?.name ?? this.i18n.t('Nicht zugeordnet'); }
  syncStatus(status: SyncStatus): string { return this.i18n.t(({synced:'Synchronisiert',failed:'Fehler',disabled:'Nicht aktiv',pending:'Ausstehend'} as const)[status]); }
  async exportPdf(): Promise<void> {
    try {
      await this.activity.track(this.i18n.t('PDF-Bericht wird erstellt …'),()=>this.exporter.pdf({deviceId:this.deviceId,profileId:this.profileId,status:this.status,from:this.from,to:this.to}));
      await this.activity.toast(this.i18n.t('PDF-Bericht bereitgestellt.'));
    } catch (error) { await this.activity.toast(`${this.i18n.t('Export fehlgeschlagen')}: ${String(error)}`,'danger'); }
  }
}
