import { Component, OnInit } from '@angular/core';
import { SettingsService } from './core/services/settings.service';
import { BluetoothService } from './core/services/bluetooth.service';
import { SyncService } from './core/services/sync.service';
import { Capacitor } from '@capacitor/core';
import { DiagnosticService } from './core/services/diagnostic.service';
import { ActivityService } from './core/services/activity.service';

@Component({ selector: 'app-root', templateUrl: './app.component.html', styleUrls: ['./app.component.scss'], standalone: false })
export class AppComponent implements OnInit {
  constructor(private readonly settings: SettingsService, private readonly bluetooth: BluetoothService, private readonly sync: SyncService,
    private readonly diagnostic: DiagnosticService, readonly activity: ActivityService) {}
  async ngOnInit(): Promise<void> {
    await this.settings.load();
    await this.diagnostic.load();
    void this.bluetooth.start();
    if (Capacitor.isNativePlatform() && this.settings.value.healthEnabled)
      void this.sync.process().catch(error=>this.diagnostic.add('Health Connect',String(error)));
  }
}
