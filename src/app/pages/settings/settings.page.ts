import { Component } from '@angular/core';
import { SettingsService } from '../../core/services/settings.service';
import { BluetoothService } from '../../core/services/bluetooth.service';
import { DatabaseService } from '../../core/services/database.service';
import { AlertController, RefresherCustomEvent } from '@ionic/angular';
import { ExportService } from '../../core/services/export.service';
import { LANGUAGES } from '../../core/i18n/translations';
import { I18nService } from '../../core/i18n/i18n.service';
import { ActivityService } from '../../core/services/activity.service';
@Component({ selector: 'app-settings', templateUrl: './settings.page.html', styleUrls: ['./settings.page.scss'], standalone: false })
export class SettingsPage {
  count = 0;
  storageBytes = 0;
  message = '';
  readonly languages = LANGUAGES;
  constructor(readonly settings: SettingsService, private readonly bluetooth: BluetoothService, private readonly database: DatabaseService,
    private readonly alerts: AlertController, readonly exporter: ExportService, readonly i18n: I18nService, private readonly activity: ActivityService) {}
  async ionViewWillEnter(): Promise<void> {
    try { await this.activity.track(this.i18n.t('Einstellungen werden geladen …'),()=>this.load()); } catch { /* browser */ }
  }
  private async load(): Promise<void> {
    await this.settings.load();
    const db = await this.database.db();
    const result = await db.query('SELECT COUNT(*) AS count FROM measurements');
    this.count = Number(result.values?.[0]?.['count'] ?? 0);
    const pages = await db.query('PRAGMA page_count'), size = await db.query('PRAGMA page_size');
    this.storageBytes = Number(pages.values?.[0]?.['page_count'] ?? 0) * Number(size.values?.[0]?.['page_size'] ?? 0);
  }
  refresh(event: RefresherCustomEvent): Promise<void> { return this.activity.refresh(event,()=>this.load()); }
  async export(kind: 'pdf' | 'csv' | 'backup'): Promise<void> {
    try {
      await this.activity.track(this.i18n.t('Export wird vorbereitet …'),()=>kind === 'pdf' ? this.exporter.pdf() : kind === 'csv' ? this.exporter.csv() : this.exporter.backup());
      await this.activity.toast(this.i18n.t('Export bereitgestellt.'));
    } catch (error) { await this.activity.toast(`${this.i18n.t('Export fehlgeschlagen')}: ${String(error)}`,'danger'); }
  }
  async set(key: 'autoConnect' | 'reconnect' | 'knownOnly', value: boolean): Promise<void> {
    await this.settings.update({[key]:value});
    if (key === 'autoConnect') { if (value) await this.bluetooth.resume(); else await this.bluetooth.pause(); }
  }
  async reset(): Promise<void> {
    const alert = await this.alerts.create({ header:this.i18n.t('Alle Daten löschen?'), message:this.i18n.t('Messungen, Geräte und Profile unwiderruflich entfernen.'), buttons:[
      {text:this.i18n.t('Abbrechen'),role:'cancel'}, {text:this.i18n.t('Alles löschen'),role:'destructive',handler:()=>{ void this.database.reset().then(()=>this.count=0); }}
    ]}); await alert.present();
  }
  async importBackup(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const count = await this.activity.track(this.i18n.t('Backup wird importiert …'),async()=>this.exporter.restore(await file.text()));
      this.message = this.i18n.t('{count} Messungen importiert.',{count});
      await this.activity.toast(this.message);
      await this.load();
    } catch (error) {
      this.message = `${this.i18n.t('Import fehlgeschlagen')}: ${String(error)}`;
      await this.activity.toast(this.message,'danger');
    } finally { (event.target as HTMLInputElement).value = ''; }
  }
}
