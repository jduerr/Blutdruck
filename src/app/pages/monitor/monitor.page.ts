import { Component, OnInit } from '@angular/core';
import { RefresherCustomEvent } from '@ionic/angular';
import { BluetoothService } from '../../core/services/bluetooth.service';
import { MeasurementService } from '../../core/services/measurement.service';
import { environment } from '../../../environments/environment';
import { I18nService } from '../../core/i18n/i18n.service';
import { ActivityService } from '../../core/services/activity.service';
@Component({ selector: 'app-monitor', templateUrl: './monitor.page.html', styleUrls: ['./monitor.page.scss'], standalone: false })
export class MonitorPage implements OnInit {
  readonly development = !environment.production;
  simulation: {systolic:number;diastolic:number;pulse:number} | null = null;
  constructor(readonly bluetooth: BluetoothService, readonly measurements: MeasurementService, private readonly activity: ActivityService, private readonly i18n: I18nService) {}
  async ngOnInit(): Promise<void> {
    this.bluetooth.received$.subscribe(async at => {
      if (at) await this.activity.toast(this.i18n.t('Messung gespeichert'));
    });
  }
  async ionViewWillEnter(): Promise<void> {
    try { await this.activity.track(this.i18n.t('Messungen werden geladen …'),()=>this.measurements.refresh()); }
    catch { /* browser simulation has no productive DB */ }
  }
  refresh(event: RefresherCustomEvent): Promise<void> {
    return this.activity.refresh(event,()=>this.measurements.refresh());
  }
  async toggle(): Promise<void> { if (this.bluetooth.status$.value === 'paused') await this.bluetooth.resume(); else await this.bluetooth.pause(); }
  simulate(): void {
    if (!this.development) return;
    this.simulation = { systolic: 120, diastolic: 80, pulse: 70 };
  }
}
