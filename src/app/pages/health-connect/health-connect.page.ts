import { Component } from '@angular/core';
import { RefresherCustomEvent } from '@ionic/angular';
import { Profile } from '../../core/models/profile.model';
import { ProfileRepository } from '../../core/repositories/profile.repository';
import { HealthConnectService } from '../../core/services/health-connect.service';
import { SettingsService } from '../../core/services/settings.service';
import { SyncService, SyncResult } from '../../core/services/sync.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { HealthImportService } from '../../core/services/health-import.service';
import { ActivityService } from '../../core/services/activity.service';
@Component({selector:'app-health-connect',templateUrl:'./health-connect.page.html',styleUrls:['./health-connect.page.scss'],standalone:false})
export class HealthConnectPage {
  profiles: Profile[] = []; available = false; authorized = false; readAuthorized = false; importing = false; syncing = false; message = '';
  importProgress = ''; importBreakdown = ''; syncProgress = '';
  importProfileId: string | null = null;
  constructor(readonly settings: SettingsService,readonly sync: SyncService,private readonly profilesRepo: ProfileRepository,
    private readonly health: HealthConnectService,private readonly i18n: I18nService,
    private readonly importer: HealthImportService,readonly activity: ActivityService) {}
  async ionViewWillEnter(): Promise<void> {
    try { await this.activity.track(this.i18n.t('Health Connect wird geprüft …'),()=>this.load()); }
    catch (error) { this.message = String(error); }
  }
  private async load(): Promise<void> {
    this.profiles = await this.profilesRepo.all();
    this.available = await this.health.available();
    if (this.available) {
      this.authorized = await this.health.authorized();
      this.readAuthorized = await this.health.readAuthorized();
    } else { this.authorized = false; this.readAuthorized = false; }
    await this.sync.count();
  }
  refresh(event: RefresherCustomEvent): Promise<void> { return this.activity.refresh(event,()=>this.load()); }
  async authorize(): Promise<void> {
    try {
      this.authorized = await this.activity.track(this.i18n.t('Schreibrechte werden angefragt …'),()=>this.health.request());
      this.message = this.i18n.t(this.authorized ? 'Schreibberechtigungen erteilt.' : 'Berechtigungen nicht erteilt.');
      await this.activity.toast(this.message,this.authorized ? 'success' : 'warning');
    } catch (error) { this.message = String(error); await this.activity.toast(this.message,'danger'); }
  }
  async select(profileId: string): Promise<void> { await this.settings.update({healthProfileId:profileId || null,healthEnabled:false}); }
  async enable(value: boolean): Promise<void> {
    if (value && (!this.settings.value.healthProfileId || !this.authorized)) { this.message=this.i18n.t('Zuerst Profil auswählen und Berechtigungen erteilen.'); return; }
    await this.settings.update({healthEnabled:value});
    if (value) await this.run();
  }
  async run(): Promise<void> {
    if (this.syncing) return;
    this.syncing = true;
    this.syncProgress = this.i18n.t('Health Connect wird geprüft …');
    try {
      const result = await this.sync.queueExisting();
      this.syncProgress = this.syncMessage(result);
      this.message = this.syncProgress;
      await this.activity.toast(this.syncProgress,result.failed || result.blocked ? 'warning' : 'success');
    } catch (error) {
      this.syncProgress = `${this.i18n.t('Synchronisierung fehlgeschlagen')}: ${String(error)}`;
      this.message = this.syncProgress;
      await this.activity.toast(this.syncProgress,'danger');
    } finally { this.syncing = false; }
  }
  private syncMessage(result: SyncResult): string {
    if (result.blocked === 'disabled') return this.i18n.t('Synchronisierung nicht aktiviert.');
    if (result.blocked === 'unavailable') return this.i18n.t('Health Connect nicht verfügbar.');
    if (result.blocked === 'permission') return this.i18n.t('Schreibberechtigung fehlt.');
    return this.i18n.t('Übertragung: {success} erfolgreich · {failed} fehlgeschlagen · {pending} offen.',
      {success:result.succeeded,failed:result.failed,pending:result.remaining});
  }
  async authorizeRead(): Promise<void> {
    try {
      this.readAuthorized = await this.activity.track(this.i18n.t('Leserechte werden angefragt …'),()=>this.health.requestRead());
      this.message = this.i18n.t(this.readAuthorized ? 'Leseberechtigung erteilt.' : 'Leseberechtigung nicht erteilt.');
      await this.activity.toast(this.message,this.readAuthorized ? 'success' : 'warning');
    } catch (error) { this.message = String(error); await this.activity.toast(this.message,'danger'); }
  }
  async importRecent(): Promise<void> {
    if (!this.importProfileId || this.importing) return;
    this.importing = true;
    this.importProgress = this.i18n.t('Health Connect wird gelesen …');
    this.importBreakdown = '';
    const task = this.activity.start(this.importProgress);
    try {
      const result = await this.importer.importRecent(this.importProfileId,(current,total)=>{
        this.importProgress = this.i18n.t('Blutdruck wird importiert …') + ` ${current} / ${total}`;
        task.update(this.i18n.t('Blutdruck wird importiert …'),current,total);
      });
      this.message = this.i18n.t('Importiert: {imported} · übersprungen: {skipped}',{imported:result.imported,skipped:result.skipped});
      this.importProgress = this.message;
      this.importBreakdown = this.i18n.t('Übersprungen: {own} eigene · {existing} bereits importierte · {invalid} ungültige Einträge.',
        {own:result.own,existing:result.existing,invalid:result.invalid});
      await this.activity.toast(this.message);
    } catch (error) {
      this.importProgress = `${this.i18n.t('Import fehlgeschlagen')}: ${String(error)}`;
      this.message = this.importProgress;
      await this.activity.toast(this.message,'danger');
    } finally { task.finish(); this.importing = false; }
  }
}
