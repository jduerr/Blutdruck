import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, RefresherCustomEvent } from '@ionic/angular';
import { Measurement, SyncStatus } from '../../core/models/measurement.model';
import { MeasurementRepository } from '../../core/repositories/measurement.repository';
import { ProfileRepository } from '../../core/repositories/profile.repository';
import { MeasurementService } from '../../core/services/measurement.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ActivityService } from '../../core/services/activity.service';
@Component({ selector: 'app-measurement-detail', templateUrl: './measurement-detail.page.html', styleUrls: ['./measurement-detail.page.scss'], standalone: false })
export class MeasurementDetailPage {
  readonly measurement = signal<Measurement | null>(null); note = '';
  readonly profileName = signal('');
  readonly loading = signal(true);
  readonly loadFailed = signal(false);
  constructor(private readonly route: ActivatedRoute, private readonly router: Router, private readonly repo: MeasurementRepository,
    private readonly service: MeasurementService, private readonly alerts: AlertController, private readonly i18n: I18nService,
    private readonly activity: ActivityService, private readonly profiles: ProfileRepository) {}
  syncStatus(status: SyncStatus): string { return this.i18n.t(({synced:'Synchronisiert',failed:'Fehler',disabled:'Nicht aktiv',pending:'Ausstehend'} as const)[status]); }
  async ionViewWillEnter(): Promise<void> {
    try { await this.activity.track(this.i18n.t('Messung wird geladen …'),()=>this.load()); }
    catch { /* The page shows the load error; refresh can retry. */ }
  }
  private async load(): Promise<void> {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.measurement.set(null);
    try {
      const measurement = await this.repo.get(this.route.snapshot.paramMap.get('id') ?? '');
      // The reading remains accessible even if its display-name lookup fails.
      const profiles = measurement?.profileId ? await this.profiles.all().catch(() => []) : [];
      this.profileName.set(measurement?.profileId
        ? profiles.find(profile => profile.id === measurement.profileId)?.name ?? measurement.profileId
        : this.i18n.t('Nicht zugeordnet'));
      this.note = measurement?.note ?? '';
      this.measurement.set(measurement);
    } catch (error) {
      this.loadFailed.set(true);
      throw error;
    } finally { this.loading.set(false); }
  }
  refresh(event: RefresherCustomEvent): Promise<void> { return this.activity.refresh(event,()=>this.load()); }
  async save(): Promise<void> {
    const measurement = this.measurement();
    if (!measurement) return;
    try { await this.activity.track(this.i18n.t('Notiz wird gespeichert …'),()=>this.service.note(measurement.id,this.note));
      await this.activity.toast(this.i18n.t('Gespeichert.')); }
    catch (error) { await this.activity.toast(String(error),'danger'); }
  }
  async remove(): Promise<void> {
    const measurement = this.measurement();
    if (!measurement) return;
    const id = measurement.id;
    const alert = await this.alerts.create({header:this.i18n.t('Messung löschen?'),buttons:[
      {text:this.i18n.t('Abbrechen'),role:'cancel'}, {text:this.i18n.t('Löschen'),role:'destructive',handler:()=>{void this.service.delete(id).then(()=>this.router.navigateByUrl('/tabs/history'));}}
    ]}); await alert.present();
  }
}
