import { afterEach, describe, expect, it, vi } from 'vitest';
import { BleClient } from '@capacitor-community/bluetooth-le';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { BluetoothService } from './bluetooth.service';
import { SettingsService } from './settings.service';
import { DeviceRepository } from '../repositories/device.repository';
import { MeasurementService } from './measurement.service';
import { SamicoProtocolService } from './samico-protocol.service';
import { DiagnosticService } from './diagnostic.service';
import { SyncService } from './sync.service';
import { SAMICO_NOTIFY, SAMICO_SERVICE } from '../constants/bluetooth.constants';

vi.mock('@capacitor/app',()=>({App:{addListener:vi.fn().mockResolvedValue({remove:vi.fn()})}}));
vi.mock('@capacitor-community/bluetooth-le',()=>({BleClient:{
  initialize:vi.fn(),isEnabled:vi.fn(),requestLEScan:vi.fn(),stopLEScan:vi.fn(),
  connect:vi.fn(),disconnect:vi.fn(),getServices:vi.fn(),startNotifications:vi.fn(),stopNotifications:vi.fn()
}}));
afterEach(() => { vi.restoreAllMocks(); vi.clearAllMocks(); vi.useRealTimers(); });
describe('BLE-Verbindungssteuerung', () => {
  function setup() {
    vi.spyOn(Capacitor,'isNativePlatform').mockReturnValue(true);
    vi.spyOn(BleClient,'initialize').mockResolvedValue();
    vi.spyOn(BleClient,'isEnabled').mockResolvedValue(true);
    const scan = vi.spyOn(BleClient,'requestLEScan').mockResolvedValue();
    vi.spyOn(BleClient,'stopLEScan').mockResolvedValue();
    const connect = vi.spyOn(BleClient,'connect').mockResolvedValue();
    vi.spyOn(BleClient,'disconnect').mockResolvedValue();
    vi.spyOn(BleClient,'getServices').mockResolvedValue([{uuid:SAMICO_SERVICE,characteristics:[{uuid:SAMICO_NOTIFY,properties:{notify:true}}]}] as never);
    const notify = vi.spyOn(BleClient,'startNotifications').mockResolvedValue();
    vi.spyOn(BleClient,'stopNotifications').mockResolvedValue();
    const devices = {all:vi.fn().mockResolvedValue([]),save:vi.fn().mockResolvedValue(undefined)} as unknown as DeviceRepository;
    const settings = {value:{autoConnect:true,reconnect:true,scanIntervalSeconds:1,knownOnly:false}} as SettingsService;
    const measurements = {receive:vi.fn().mockResolvedValue(null)} as unknown as MeasurementService;
    const protocol = {decode:vi.fn().mockReturnValue(null)} as unknown as SamicoProtocolService;
    const diagnostic = {add:vi.fn()} as unknown as DiagnosticService;
    const sync = {enqueue:vi.fn()} as unknown as SyncService;
    return {service:new BluetoothService(settings,devices,measurements,protocol,diagnostic,sync),scan,connect,notify};
  }
  it('verbindet zwei SAMICO-Geräte unabhängig und nicht zweimal dasselbe', async () => {
    const h = setup(); await h.service.start();
    const callback = h.scan.mock.calls[0][1];
    callback({device:{deviceId:'id-1',name:'SAMICO BP'}} as never);
    callback({device:{deviceId:'id-1',name:'SAMICO BP'}} as never);
    callback({device:{deviceId:'id-2',name:'SAMICO BP 2'}} as never);
    await vi.waitFor(()=>expect(h.notify).toHaveBeenCalledTimes(2));
    expect(h.connect).toHaveBeenCalledTimes(2);
    expect(h.service.connections$.value).toHaveLength(2);
    await h.service.pause();
  });
  it('kehrt nach Abbruch zur Suche zurück', async () => {
    const h = setup(); await h.service.start();
    h.scan.mock.calls[0][1]({device:{deviceId:'id-1',name:'SAMICO BP'}} as never);
    await vi.waitFor(()=>expect(h.notify).toHaveBeenCalledTimes(1));
    const onDisconnect = h.connect.mock.calls[0][1];
    onDisconnect?.('id-1');
    await vi.waitFor(()=>expect(h.service.connections$.value[0]?.state).toBe('disconnected'));
    await h.service.search();
    expect(h.scan).toHaveBeenCalledTimes(2);
    await h.service.pause();
  });
});
