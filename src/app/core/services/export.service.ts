import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Measurement } from '../models/measurement.model';
import { MeasurementRepository } from '../repositories/measurement.repository';
import { MeasurementService } from './measurement.service';
import { DeviceRepository } from '../repositories/device.repository';
import { ProfileRepository } from '../repositories/profile.repository';
import { SettingsService } from './settings.service';
import { Device } from '../models/device.model';
import { Profile } from '../models/profile.model';
import { DatabaseService } from './database.service';
import { ReportService } from './report.service';
import { I18nService } from '../i18n/i18n.service';
import { supportedLanguage } from '../i18n/translations';

export interface ReportFilter { from?: string; to?: string; deviceId?: string; profileId?: string; status?: string; }

function csvEscape(value: string | number | null): string {
  const text = String(value ?? '');
  return `"${text.replaceAll('"','""')}"`;
}
@Injectable({providedIn:'root'})
export class ExportService {
  constructor(private readonly repo: MeasurementRepository,private readonly service: MeasurementService,
    private readonly devices: DeviceRepository,private readonly profiles: ProfileRepository,private readonly settings: SettingsService,
    private readonly database: DatabaseService, private readonly report: ReportService, private readonly i18n: I18nService) {}
  async csv(): Promise<void> {
    const rows = await this.repo.all();
    const fields = ['id','timestamp','systolic','diastolic','pulse','deviceName','profileId','source','note','bloodPressureSyncStatus','heartRateSyncStatus'] as const;
    const csv = [fields.join(';'),...rows.map(m=>fields.map(field=>csvEscape(m[field])).join(';'))].join('\r\n');
    await this.share(csv,'text/csv','samico-messungen.csv');
  }
  async backup(): Promise<void> {
    const payload = JSON.stringify({format:'samico-bp-monitor',version:2,measurements:await this.repo.all(),
      devices:await this.devices.all(),profiles:await this.profiles.all(),
      settings:{...this.settings.value,healthEnabled:false,healthProfileId:null}},null,2);
    await this.share(payload,'application/json','samico-backup.json');
  }
  async pdf(filter: ReportFilter = {}): Promise<void> {
    const all = await this.repo.all();
    const rows = all.filter(m =>
      (!filter.deviceId || m.deviceId === filter.deviceId) &&
      (!filter.profileId || m.profileId === filter.profileId) &&
      (!filter.status || m.bloodPressureSyncStatus === filter.status) &&
      (!filter.from || m.timestamp >= new Date(filter.from).getTime()) &&
      (!filter.to || m.timestamp < new Date(filter.to).getTime()+86400000));
    const [devices,profiles] = await Promise.all([this.devices.all(),this.profiles.all()]);
    const deviceNames = new Map(devices.map(d=>[d.id,d.alias || d.name]));
    const profileNames = new Map(profiles.map(p=>[p.id,p.name]));
    const label = filter.from || filter.to ? this.i18n.t('Zeitraum: {from} bis {to}',{from:filter.from || this.i18n.t('Beginn'),to:filter.to || this.i18n.t('heute')}) : this.i18n.t('Alle gespeicherten Messungen');
    const bytes = await this.report.create(rows.map(measurement=>({
      measurement,
       device: measurement.source === 'manual' ? this.i18n.t('Manuell') : deviceNames.get(measurement.deviceId ?? '') ?? measurement.deviceName ?? 'SAMICO BP',
       profile: profileNames.get(measurement.profileId ?? '') ?? this.i18n.t('Nicht zugeordnet')
    })),label,new Date(),undefined,this.i18n.language);
    await this.sharePdf(bytes,`samico-messbericht-${new Date().toISOString().slice(0,10)}.pdf`);
  }
  async restore(text: string): Promise<number> {
    const data: unknown = JSON.parse(text);
    if (!data || typeof data !== 'object' || !('format' in data) || data.format !== 'samico-bp-monitor' ||
        !('version' in data) || data.version !== 2 || !('measurements' in data) || !Array.isArray(data.measurements) ||
        !('devices' in data) || !Array.isArray(data.devices) || !('profiles' in data) || !Array.isArray(data.profiles)) throw new Error('Unbekanntes Backupformat');
    const measurements = data.measurements as unknown[];
    if (measurements.length > 100000) throw new Error('Zu viele Einträge');
    const validated: Measurement[] = measurements.map(item => {
      if (!item || typeof item !== 'object') throw new Error('Ungültiger Eintrag');
      const m = item as Record<string,unknown>;
      if (typeof m['id'] !== 'string' || !/^[0-9a-f-]{36}$/i.test(m['id']) ||
          !Number.isSafeInteger(m['timestamp']) || !Number.isSafeInteger(m['receivedAt']) ||
          !(m['source'] === 'healthConnect' ? Number.isFinite(m['systolic']) : Number.isInteger(m['systolic'])) ||
          !(m['source'] === 'healthConnect' ? Number.isFinite(m['diastolic']) : Number.isInteger(m['diastolic'])) ||
          Number(m['systolic']) < 40 || Number(m['systolic']) > 300 || Number(m['diastolic']) < 20 ||
          Number(m['diastolic']) > Number(m['systolic']) ||
          (m['source'] === 'healthConnect'
            ? (m['pulse'] !== null || typeof m['healthConnectBloodPressureId'] !== 'string' || !m['healthConnectBloodPressureId'])
            : (!Number.isInteger(m['pulse']) || Number(m['pulse']) < 20 || Number(m['pulse']) > 250 ||
               (m['source'] !== 'BLE' && m['source'] !== 'manual' && m['source'] !== 'medm')))) throw new Error('Ungültige Messung');
      return { ...(m as unknown as Measurement), bloodPressureSyncStatus:'disabled', heartRateSyncStatus:'disabled',
        healthConnectBloodPressureId:m['source'] === 'healthConnect' ? String(m['healthConnectBloodPressureId']) : null,
        healthConnectHeartRateId:null };
    });
    const profiles = data.profiles as unknown[];
    const devices = data.devices as unknown[];
    if (profiles.length > 1000 || devices.length > 1000) throw new Error('Zu viele Geräte oder Profile');
    for (const profile of profiles) {
      if (!profile || typeof profile !== 'object' || !('id' in profile) || typeof profile.id !== 'string' ||
          !('name' in profile) || typeof profile.name !== 'string' || profile.name.length > 100) throw new Error('Ungültiges Profil');
    }
    for (const device of devices) {
      if (!device || typeof device !== 'object' || !('id' in device) || typeof device.id !== 'string' ||
          !('name' in device) || typeof device.name !== 'string') throw new Error('Ungültiges Gerät');
    }
    let imported = 0;
    const db = await this.database.db();
    await db.beginTransaction();
    try {
      for (const profile of profiles) await this.profiles.save(profile as Profile,false);
      for (const device of devices) await this.devices.save(device as Device,false);
      for (const m of validated) if (!await this.repo.get(m.id) &&
          (!m.healthConnectBloodPressureId || !await this.repo.importedIdExists(m.healthConnectBloodPressureId))) {
        await this.repo.save(m,false); imported++;
      }
      await db.commitTransaction();
    } catch (error) {
      await db.rollbackTransaction();
      throw error;
    }
    // Imported settings never enable health synchronization automatically.
    if ('settings' in data && data.settings && typeof data.settings === 'object') {
      const importedSettings = data.settings as Record<string,unknown>;
      if (importedSettings['theme'] === 'system' || importedSettings['theme'] === 'light' || importedSettings['theme'] === 'dark')
        await this.settings.update({theme:importedSettings['theme'],language:supportedLanguage(importedSettings['language']),healthEnabled:false,healthProfileId:null});
    }
    await this.service.refresh();
    return imported;
  }
  private async share(content: string,mimeType: string,name: string): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([content],{type:mimeType}));
      link.download = name; link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      return;
    }
    const path = `exports/${Date.now()}-${name}`;
    await Filesystem.writeFile({path,data:content,directory:Directory.Cache,encoding:Encoding.UTF8,recursive:true});
    const file = await Filesystem.getUri({path,directory:Directory.Cache});
    await Share.share({title:name,url:file.uri,dialogTitle:'Export teilen'});
  }
  private async sharePdf(bytes: Uint8Array,name: string): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));
      link.download = name; link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      return;
    }
    let binary = '';
    for (let offset=0;offset<bytes.length;offset+=8192) binary += String.fromCharCode(...bytes.subarray(offset,offset+8192));
    const path = `exports/${Date.now()}-${name}`;
    await Filesystem.writeFile({path,data:btoa(binary),directory:Directory.Cache,recursive:true});
    const file = await Filesystem.getUri({path,directory:Directory.Cache});
    await Share.share({title:'Messbericht (PDF)',url:file.uri,dialogTitle:'PDF teilen'});
  }
}
