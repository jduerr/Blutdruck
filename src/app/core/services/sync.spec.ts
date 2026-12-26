import { describe, expect, it, vi } from 'vitest';
import { SyncService } from './sync.service';
import { Measurement } from '../models/measurement.model';
import { DatabaseService } from './database.service';
import { HealthConnectService } from './health-connect.service';
import { MeasurementRepository } from '../repositories/measurement.repository';
import { SettingsService } from './settings.service';
import { DiagnosticService } from './diagnostic.service';
import { ActivityService } from './activity.service';
import { I18nService } from '../i18n/i18n.service';

function harness(profileId: string | null) {
  const run = vi.fn().mockResolvedValue({});
  const query = vi.fn().mockResolvedValue({values:[{count:0}]});
  const db = {db:vi.fn().mockResolvedValue({run,query})} as unknown as DatabaseService;
  const write = vi.fn().mockResolvedValue(undefined);
  const health = {available:vi.fn().mockResolvedValue(true),authorized:vi.fn().mockResolvedValue(true),write} as unknown as HealthConnectService;
  const get = vi.fn().mockResolvedValue(null);
  const repo = {get,all:vi.fn().mockResolvedValue([]),syncStatus:vi.fn().mockResolvedValue(undefined)} as unknown as MeasurementRepository;
  const settings = {value:{healthEnabled:true,healthProfileId:profileId}} as SettingsService;
  const diagnostic = {add:vi.fn()} as unknown as DiagnosticService;
  const activity = {start:vi.fn().mockReturnValue({update:vi.fn(),finish:vi.fn()})} as unknown as ActivityService;
  const i18n = {t:(key:string)=>key} as I18nService;
  return {sync:new SyncService(db,health,repo,settings,diagnostic,activity,i18n),run,query,write,get,repo,health};
}
describe('Health-Connect-Queue', () => {
  it('ignoriert Messungen anderer oder fehlender Profile', async () => {
    const h = harness('person-a');
    await h.sync.enqueue({id:'m1',profileId:'person-b'} as Measurement);
    await h.sync.enqueue({id:'m2',profileId:null} as Measurement);
    expect(h.run).not.toHaveBeenCalled();
    expect(h.write).not.toHaveBeenCalled();
  });
  it('führt Druck und Puls als getrennte Queue-Einträge', async () => {
    const h = harness('person-a');
    // Prevent immediate processing: permission is checked separately.
    h.query.mockResolvedValue({values:[{count:2}]});
    await h.sync.enqueue({id:'m1',profileId:'person-a'} as Measurement);
    expect(h.run).toHaveBeenCalledTimes(2);
    expect(h.run.mock.calls.map(call=>call[1][1])).toEqual(['bloodPressure','heartRate']);
  });
  it('verwirft fremde Queue-Einträge bei Profilwechsel vor dem Schreiben', async () => {
    const h = harness('person-a');
    h.query.mockResolvedValue({values:[{measurementId:'m1',kind:'bloodPressure',attempts:0}]});
    h.get.mockResolvedValue({id:'m1',profileId:'person-b'} as Measurement);
    await h.sync.process();
    expect(h.write).not.toHaveBeenCalled();
    expect(h.run).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM sync_queue'),['m1','bloodPressure']);
  });
  it('importierte Health-Connect-Werte weder beim Erfassen noch beim Nachholen exportiert', async () => {
    const h = harness('person-a');
    const imported = {id:'m-health',profileId:'person-a',source:'healthConnect'} as Measurement;
    await h.sync.enqueue(imported);
    vi.mocked(h.repo.all).mockResolvedValue([imported]);
    await h.sync.queueExisting();
    expect(h.write).not.toHaveBeenCalled();
    expect(h.run).not.toHaveBeenCalledWith(expect.stringContaining('INSERT'),expect.anything());
    h.query.mockResolvedValue({values:[{measurementId:'m-health',kind:'bloodPressure',attempts:0}]});
    h.get.mockResolvedValue(imported);
    await h.sync.process();
    expect(h.write).not.toHaveBeenCalled();
    expect(h.run).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM sync_queue'),['m-health','bloodPressure']);
  });
  it('importierte MedM-CSV-Werte weder sofort noch beim Nachholen an Health Connect sendet', async () => {
    const h = harness('person-a');
    const imported = {id:'m-medm',profileId:'person-a',source:'medm'} as Measurement;
    await h.sync.enqueue(imported);
    vi.mocked(h.repo.all).mockResolvedValue([imported]);
    await h.sync.queueExisting();
    expect(h.write).not.toHaveBeenCalled();
    expect(h.run).not.toHaveBeenCalledWith(expect.stringContaining('INSERT'),expect.anything());
    h.query.mockResolvedValue({values:[{measurementId:'m-medm',kind:'bloodPressure',attempts:0}]});
    h.get.mockResolvedValue(imported);
    await h.sync.process();
    expect(h.write).not.toHaveBeenCalled();
    expect(h.run).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM sync_queue'),['m-medm','bloodPressure']);
  });
  it('meldet fehlende Schreibrechte statt eine leere Synchronisierung als erfolgreich auszugeben', async () => {
    const h = harness('person-a');
    vi.mocked(h.health.authorized).mockResolvedValue(false);
    expect(await h.sync.process()).toEqual({processed:0,succeeded:0,failed:0,remaining:0,blocked:'permission'});
    expect(h.write).not.toHaveBeenCalled();
  });
});
