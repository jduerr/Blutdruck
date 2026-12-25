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
    expect(await service.importRecent('profile-1')).toEqual({imported:1,skipped:2});
    expect(measurements.add).toHaveBeenCalledWith(expect.objectContaining({
      source:'healthConnect',profileId:'profile-1',pulse:null,healthConnectBloodPressureId:'record-1'
    }));
    expect(repo.importedIdExists).toHaveBeenCalledTimes(1);
    repo.importedIdExists.mockResolvedValue(true);
    expect(await service.importRecent('profile-1')).toEqual({imported:0,skipped:3});
  });
  it('requires an explicitly chosen profile and read permission', async () => {
    const {service,health,measurements} = harness([]);
    await expect(service.importRecent('')).rejects.toThrow('Profil');
    health.readAuthorized.mockResolvedValue(false);
    await expect(service.importRecent('profile-1')).rejects.toThrow('Leseberechtigung');
    expect(measurements.add).not.toHaveBeenCalled();
  });
});
