import { Component } from '@angular/core';
import { AlertController, RefresherCustomEvent } from '@ionic/angular';
import { Device } from '../../core/models/device.model';
import { Profile } from '../../core/models/profile.model';
import { DeviceRepository } from '../../core/repositories/device.repository';
import { ProfileRepository } from '../../core/repositories/profile.repository';
import { BluetoothService } from '../../core/services/bluetooth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ActivityService } from '../../core/services/activity.service';
@Component({ selector:'app-device-management',templateUrl:'./device-management.page.html',styleUrls:['./device-management.page.scss'],standalone:false })
export class DeviceManagementPage {
  devices: Device[] = []; profiles: Profile[] = [];
  constructor(private readonly repo: DeviceRepository, private readonly profileRepo: ProfileRepository, readonly bluetooth: BluetoothService,
    private readonly alerts: AlertController, private readonly i18n: I18nService, private readonly activity: ActivityService) {}
  private async load(): Promise<void> { [this.devices,this.profiles] = await Promise.all([this.repo.all(),this.profileRepo.all()]); }
  async ionViewWillEnter(): Promise<void> { await this.activity.track(this.i18n.t('Geräte werden geladen …'),()=>this.load()); }
  refresh(event: RefresherCustomEvent): Promise<void> { return this.activity.refresh(event,()=>this.load()); }
  async save(device: Device): Promise<void> {
    try { await this.activity.track(this.i18n.t('Gerät wird gespeichert …'),()=>this.repo.update(device.id,device.alias,device.profileId));
      await this.activity.toast(this.i18n.t('Gespeichert.')); }
    catch (error) { await this.activity.toast(String(error),'danger'); }
  }
  async remove(device: Device): Promise<void> {
    const alert = await this.alerts.create({header:this.i18n.t('Gerät entfernen?'),buttons:[{text:this.i18n.t('Abbrechen'),role:'cancel'},{text:this.i18n.t('Entfernen'),role:'destructive',handler:()=>{void this.repo.delete(device.id).then(()=>this.ionViewWillEnter());}}]}); await alert.present();
  }
}
