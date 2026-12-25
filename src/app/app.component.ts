import { Component, OnInit, signal } from '@angular/core';
import { SettingsService } from './core/services/settings.service';
import { BluetoothService } from './core/services/bluetooth.service';
import { SyncService } from './core/services/sync.service';
import { Capacitor } from '@capacitor/core';
import { DiagnosticService } from './core/services/diagnostic.service';
import { ActivityService } from './core/services/activity.service';
import { ProfileSetupService } from './core/services/profile-setup.service';

@Component({ selector: 'app-root', templateUrl: './app.component.html', styleUrls: ['./app.component.scss'], standalone: false })
export class AppComponent implements OnInit {
  readonly startup = signal<'loading' | 'setup' | 'ready' | 'error'>('loading');

  constructor(private readonly settings: SettingsService, private readonly bluetooth: BluetoothService, private readonly sync: SyncService,
    private readonly diagnostic: DiagnosticService, readonly activity: ActivityService, private readonly profileSetup: ProfileSetupService) {}

  async ngOnInit(): Promise<void> {
    await this.initialize();
  }

  async initialize(): Promise<void> {
    this.startup.set('loading');
    try {
      await this.settings.load();
      await this.diagnostic.load();
      if (await this.profileSetup.isRequired()) {
        this.startup.set('setup');
        return;
      }
    } catch {
      this.startup.set('error');
      return;
    }
    this.startMonitoring();
  }

  startMonitoring(): void {
    this.startup.set('ready');
    void this.bluetooth.start();
    if (Capacitor.isNativePlatform() && this.settings.value.healthEnabled)
      void this.sync.process().catch(error=>this.diagnostic.add('Health Connect',String(error)));
  }
}
