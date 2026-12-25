import { Component } from '@angular/core';
import { AlertController, RefresherCustomEvent } from '@ionic/angular';
import { Profile } from '../../core/models/profile.model';
import { ProfileRepository } from '../../core/repositories/profile.repository';
import { SettingsService } from '../../core/services/settings.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ActivityService } from '../../core/services/activity.service';
@Component({selector:'app-profile-management',templateUrl:'./profile-management.page.html',styleUrls:['./profile-management.page.scss'],standalone:false})
export class ProfileManagementPage {
  profiles: Profile[] = [];
  constructor(private readonly repo: ProfileRepository, private readonly settings: SettingsService,
    private readonly alerts: AlertController, private readonly i18n: I18nService, private readonly activity: ActivityService) {}
  private async load(): Promise<void> { this.profiles = await this.repo.all(); }
  async ionViewWillEnter(): Promise<void> { await this.activity.track(this.i18n.t('Profile werden geladen …'),()=>this.load()); }
  refresh(event: RefresherCustomEvent): Promise<void> { return this.activity.refresh(event,()=>this.load()); }
  async add(): Promise<void> {
    const alert = await this.alerts.create({header:this.i18n.t('Profil erstellen'),inputs:[{name:'name',placeholder:this.i18n.t('Name')}],buttons:[{text:this.i18n.t('Abbrechen'),role:'cancel'},{text:this.i18n.t('Anlegen'),handler:(data:Record<string,string>)=>{
      if (!data['name']?.trim()) return false;
      void this.repo.save({id:crypto.randomUUID(),name:data['name'].trim(),isDefault:false}).then(()=>this.ionViewWillEnter()); return true;
    }}]}); await alert.present();
  }
  async save(p: Profile): Promise<void> {
    if (!p.name.trim()) return;
    try { await this.activity.track(this.i18n.t('Profil wird gespeichert …'),()=>this.repo.save(p));
      await this.activity.toast(this.i18n.t('Gespeichert.')); }
    catch (error) { await this.activity.toast(String(error),'danger'); }
  }
  async setDefault(p: Profile): Promise<void> { await this.repo.setDefault(p.id); await this.ionViewWillEnter(); }
  async remove(p: Profile): Promise<void> {
    const alert = await this.alerts.create({header:this.i18n.t('Profil löschen?'),message:this.i18n.t('Zugeordnete Messungen bleiben erhalten, verlieren aber die Profilzuordnung.'),buttons:[{text:this.i18n.t('Abbrechen'),role:'cancel'},{text:this.i18n.t('Löschen'),role:'destructive',handler:()=>{
      void this.repo.delete(p.id).then(async()=>{if(this.settings.value.healthProfileId===p.id) await this.settings.update({healthEnabled:false,healthProfileId:null}); await this.ionViewWillEnter();});
    }}]}); await alert.present();
  }
}
