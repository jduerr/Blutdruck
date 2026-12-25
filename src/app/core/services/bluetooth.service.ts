import { Injectable } from '@angular/core';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { BleClient } from '@capacitor-community/bluetooth-le';
import { BehaviorSubject } from 'rxjs';
import { BATTERY_LEVEL, BATTERY_SERVICE, SAMICO_NOTIFY, SAMICO_SERVICE } from '../constants/bluetooth.constants';
import { DeviceConnection, BluetoothState } from '../models/bluetooth-state.model';
import { Device } from '../models/device.model';
import { DeviceRepository } from '../repositories/device.repository';
import { MeasurementService } from './measurement.service';
import { SamicoProtocolService, hex } from './samico-protocol.service';
import { DiagnosticService } from './diagnostic.service';
import { SettingsService } from './settings.service';
import { SyncService } from './sync.service';

@Injectable({ providedIn: 'root' })
export class BluetoothService {
  readonly labels: Record<BluetoothState,string> = {
    off:'Bluetooth ausgeschaltet',permission:'Berechtigung erforderlich',scanning:'Suche nach Messgerät',
    found:'Gerät gefunden',connecting:'Verbinde',connected:'Verbunden',waiting:'Warte auf Messung',
    received:'Messung empfangen',disconnected:'Verbindung getrennt',retry:'Erneuter Verbindungsversuch',paused:'Automatik pausiert'
  };
  readonly status$ = new BehaviorSubject<BluetoothState>('paused');
  readonly connections$ = new BehaviorSubject<DeviceConnection[]>([]);
  readonly received$ = new BehaviorSubject<number | null>(null);
  private readonly connecting = new Set<string>();
  private readonly active = new Map<string, number>();
  private known = new Map<string, Device>();
  private scanning = false;
  private running = false;
  private initialized = false;
  private session = 0;
  private failures = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private scanTimer?: ReturnType<typeof setTimeout>;
  private foreground = true;
  private listenerAdded = false;
  constructor(
    private readonly settings: SettingsService, private readonly devices: DeviceRepository,
    private readonly measurements: MeasurementService, private readonly protocol: SamicoProtocolService,
    private readonly diagnostic: DiagnosticService, private readonly sync: SyncService
  ) {}
  async start(): Promise<void> {
    if (!Capacitor.isNativePlatform()) { this.status$.next('paused'); return; }
    if (this.running) return;
    this.running = true;
    if (!this.listenerAdded) {
      this.listenerAdded = true;
      await App.addListener('appStateChange', state => {
        this.foreground = state.isActive;
        if (!state.isActive) { void this.stopScan(); clearTimeout(this.timer); }
        else { this.initialized = false; void this.cycle(); }
      });
    }
    await this.cycle();
  }
  async pause(): Promise<void> {
    this.running = false;
    clearTimeout(this.timer);
    await this.stopScan();
    for (const id of this.active.keys()) {
      this.active.delete(id);
      try { await BleClient.stopNotifications(id, SAMICO_SERVICE, SAMICO_NOTIFY); } catch { /* disconnected */ }
      try { await BleClient.disconnect(id); } catch { /* disconnected */ }
    }
    this.connections$.next([]);
    this.status$.next('paused');
  }
  async resume(): Promise<void> { this.running = false; await this.start(); }
  async search(): Promise<void> {
    clearTimeout(this.timer);
    await this.stopScan();
    this.failures = 0;
    this.running = true;
    await this.cycle();
  }
  private schedule(error = false): void {
    if (!this.running || !this.foreground) return;
    if (error) this.failures = Math.min(this.failures + 1, 5);
    else this.failures = 0;
    const delay = Math.min(120000, this.settings.value.scanIntervalSeconds * 1000 * (error ? 2 ** (this.failures - 1) : 1));
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.cycle(), delay);
  }
  private async cycle(): Promise<void> {
    if (!this.running || !this.foreground || this.scanning || !this.settings.value.autoConnect) return;
    try {
      if (!this.initialized) { await BleClient.initialize({ androidNeverForLocation: true }); this.initialized = true; }
      if (!await BleClient.isEnabled()) { this.status$.next('off'); this.schedule(true); return; }
      this.known = new Map((await this.devices.all()).map(device => [device.id, device]));
      this.status$.next('scanning');
      this.scanning = true;
      // No service-only filter: FFF0 may not be advertised; names and known IDs are checked before GATT verification.
      await BleClient.requestLEScan({ allowDuplicates: false }, result => {
        const id = result.device.deviceId;
        const name = result.device.name ?? this.known.get(id)?.name ?? '';
        if (!name.toUpperCase().startsWith('SAMICO BP') && !this.known.has(id)) return;
        if (this.settings.value.knownOnly && !this.known.has(id)) return;
        void this.connect(id, name);
      });
      this.scanTimer = setTimeout(() => {
        void this.stopScan().then(() => this.schedule());
      }, 10000);
    } catch (error) {
      this.scanning = false;
      this.status$.next(String(error).toLowerCase().includes('permission') ? 'permission' : 'retry');
      this.diagnostic.add('BLE-Fehler', String(error));
      this.schedule(true);
    }
  }
  private async stopScan(): Promise<void> {
    clearTimeout(this.scanTimer);
    if (!this.scanning) return;
    this.scanning = false;
    try { await BleClient.stopLEScan(); } catch { /* Scan may already have stopped on Bluetooth deactivation */ }
  }
  private setDevice(id: string, name: string, state: BluetoothState, battery: number | null = null): void {
    const next = this.connections$.value.filter(device => device.id !== id);
    this.connections$.next([...next, { id, name, state, battery }]);
    this.status$.next(state);
  }
  private async connect(id: string, name: string): Promise<void> {
    if (this.connecting.has(id) || this.active.has(id) || !this.running) return;
    this.connecting.add(id);
    this.setDevice(id, name, 'found');
    const session = ++this.session;
    try {
      this.setDevice(id, name, 'connecting');
      await BleClient.connect(id, () => void this.disconnected(id, name, session), { timeout: 12000 });
      const services = await BleClient.getServices(id);
      const service = services.find(item => item.uuid.toLowerCase() === SAMICO_SERVICE);
      if (!service?.characteristics.some(item => item.uuid.toLowerCase() === SAMICO_NOTIFY && item.properties.notify)) {
        throw new Error('FFF0/FFF4-Notify nicht vorhanden – kein kompatibles Messgerät');
      }
      this.diagnostic.add('GATT', services.map(s => `${s.uuid}: ${s.characteristics.map(c => c.uuid).join(',')}`).join('; '), id);
      this.active.set(id, session);
      const previous = this.known.get(id);
      const device: Device = { id, name, alias: previous?.alias ?? null, profileId: previous?.profileId ?? null, lastSeen: Date.now(), battery: null };
      await this.devices.save(device);
      this.known.set(id, device);
      this.setDevice(id, name, 'connected');
      if (services.some(item => item.uuid.toLowerCase() === BATTERY_SERVICE)) {
        try {
          const value = await BleClient.read(id, BATTERY_SERVICE, BATTERY_LEVEL);
          device.battery = value.getUint8(0);
          this.setDevice(id, name, 'connected', device.battery);
        } catch { /* battery optional */ }
      }
      await BleClient.startNotifications(id, SAMICO_SERVICE, SAMICO_NOTIFY, data => void this.onPacket(data, device, session));
      this.setDevice(id, name, 'waiting', device.battery);
    } catch (error) {
      this.active.delete(id);
      this.diagnostic.add('Verbindung', String(error), id);
      this.setDevice(id, name, 'retry');
      try { await BleClient.disconnect(id); } catch { /* already disconnected */ }
      if (this.settings.value.reconnect) this.schedule(true);
    } finally { this.connecting.delete(id); }
  }
  private async onPacket(data: DataView, device: Device, session: number): Promise<void> {
    if (this.active.get(device.id) !== session) return;
    const packet = this.protocol.decode(data);
    if (!packet) { this.diagnostic.add('Unbekanntes Paket', hex(data), device.id); return; }
    try {
      const saved = await this.measurements.receive(packet, device.id, device.alias ?? device.name, device.profileId, session);
      if (saved) {
        void this.sync.enqueue(saved).catch(error => this.diagnostic.add('Sync-Warteschlange', String(error), device.id));
        this.received$.next(Date.now());
        this.setDevice(device.id, device.name, 'received', device.battery);
        this.diagnostic.add('Messung', `SYS ${packet.systolic}, DIA ${packet.diastolic}, Puls ${packet.pulse}; Rohdaten ${packet.rawHex}`, device.id);
      }
    } catch (error) { this.diagnostic.add('Speicherung fehlgeschlagen', String(error), device.id); }
  }
  private async disconnected(id: string, name: string, session: number): Promise<void> {
    if (this.active.get(id) !== session) return;
    this.active.delete(id);
    try { await BleClient.stopNotifications(id, SAMICO_SERVICE, SAMICO_NOTIFY); } catch { /* already disconnected */ }
    this.setDevice(id, name, 'disconnected');
    this.diagnostic.add('Getrennt', 'Verbindung beendet', id);
    if (this.settings.value.reconnect) this.schedule(true);
  }
}
