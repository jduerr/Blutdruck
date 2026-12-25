import { Component } from '@angular/core';
import { DiagnosticService } from '../../core/services/diagnostic.service';
import { BluetoothService } from '../../core/services/bluetooth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { RefresherCustomEvent } from '@ionic/angular';
import { ActivityService } from '../../core/services/activity.service';
@Component({selector:'app-diagnostics',templateUrl:'./diagnostics.page.html',styleUrls:['./diagnostics.page.scss'],standalone:false})
export class DiagnosticsPage {
  constructor(readonly diagnostic: DiagnosticService,readonly bluetooth: BluetoothService,readonly i18n: I18nService,private readonly activity: ActivityService) {}
  async ionViewWillEnter(): Promise<void> { await this.activity.track(this.i18n.t('Diagnose wird geladen …'),()=>this.diagnostic.load()); }
  refresh(event: RefresherCustomEvent): Promise<void> { return this.activity.refresh(event,()=>this.diagnostic.load()); }
  async copy(): Promise<void> {
    const text = this.diagnostic.entries$.value.map(e=>`${new Date(e.at).toISOString()} ${e.type} ${e.deviceId ?? ''}: ${e.detail}`).join('\n');
    await navigator.clipboard.writeText(text);
  }
}
