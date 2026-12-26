import { describe, expect, it, vi } from 'vitest';
import type { HealthSample } from '@capgo/capacitor-health';
import { HealthImportService } from './health-import.service';
import { HealthConnectService } from './health-connect.service';
import { MeasurementRepository } from '../repositories/measurement.repository';
import { MeasurementService } from './measurement.service';

function harness(samples: HealthSample[]) {
  const health = {
    available:vi.fn().mockResolvedValue(true),
    readAuthorized:vi.fn().mockResolvedValue(true),
    readBloodPressure:vi.fn().mockResolvedValue(samples)
  };
  const repo = {importedIdExists:vi.fn().mockResolvedValue(false)};
  const measurements = {add:vi.fn().mockResolvedValue({})};
  const service = new HealthImportService(health as unknown as HealthConnectService,
    repo as unknown as MeasurementRepository, measurements as unknown as MeasurementService);
  return {service,health,repo,measurements};
}

describe('Health Connect blood-pressure import', () => {
  it('stores only external valid records, without inventing a pulse or re-export status', async () => {
    const date = new Date(Date.now()-86400000).toISOString();
    const sample: HealthSample = {dataType:'bloodPressure',value:125,unit:'mmHg',
      systolic:125,diastolic:82,startDate:date,endDate:date,platformId:'record-1',sourceId:'org.example.source'};
    const {service,repo,measurements} = harness([
      sample, {...sample,platformId:'self',sourceId:'de.whilecoffee.bpressurenewgenmedicalsamico'},
      {...sample,platformId:undefined}
    ]);
    expect(await service.importRecent('profile-1')).toEqual({imported:1,skipped:2,own:1,existing:0,invalid:1});
    expect(measurements.add).toHaveBeenCalledWith(expect.objectContaining({
      source:'healthConnect',profileId:'profile-1',pulse:null,healthConnectBloodPressureId:'record-1'
    }));
    expect(repo.importedIdExists).toHaveBeenCalledTimes(1);
    repo.importedIdExists.mockResolvedValue(true);
    expect(await service.importRecent('profile-1')).toEqual({imported:0,skipped:3,own:1,existing:1,invalid:1});
  });
  it('counts valid external records separately from already imported and own records', async () => {
    const date = new Date(Date.now()-86400000).toISOString();
    const sample: HealthSample = {dataType:'bloodPressure',value:128,unit:'mmHg',
      systolic:128,diastolic:84,startDate:date,endDate:date,platformId:'external-1',
      sourceId:'com.google.android.apps.fitness',sourceName:'Google Fit'};
    const {service,repo,measurements} = harness([
      sample, {...sample,platformId:'existing-1',sourceId:'com.samsung.android.app.shealth'},
      {...sample,platformId:'own-1',sourceId:'de.whilecoffee.bpressurenewgenmedicalsamico'}
    ]);
    repo.importedIdExists.mockImplementation(async (id:string) => id === 'existing-1');
    expect(await service.importRecent('profile-1')).toEqual({imported:1,skipped:2,own:1,existing:1,invalid:0});
    expect(measurements.add).toHaveBeenCalledOnce();
    expect(measurements.add).toHaveBeenCalledWith(expect.objectContaining({
      source:'healthConnect',profileId:'profile-1',deviceName:'Google Fit',
      systolic:128,diastolic:84,pulse:null,healthConnectBloodPressureId:'external-1'
    }));
    expect(repo.importedIdExists).toHaveBeenCalledTimes(2);
  });
  it('requires an explicitly chosen profile and read permission', async () => {
    const {service,health,measurements} = harness([]);
    await expect(service.importRecent('')).rejects.toThrow('Profil');
    health.readAuthorized.mockResolvedValue(false);
    await expect(service.importRecent('profile-1')).rejects.toThrow('Leseberechtigung');
    expect(measurements.add).not.toHaveBeenCalled();
  });
});
