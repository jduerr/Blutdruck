import { describe, expect, it, vi } from 'vitest';
import { Measurement } from '../models/measurement.model';
import { DatabaseService } from './database.service';
import { MeasurementRepository } from '../repositories/measurement.repository';
import { ProfileRepository } from '../repositories/profile.repository';
import { MeasurementService } from './measurement.service';
import { MedmImportService, parseMedmCsv } from './medm-import.service';

const HEADER = '"Datum","Zeit","Sys","Dia","Puls","Position","Arm","Quelle"\r\n';
const ROW = '"2026-12-01","08:23","121","79","72","sitzend","Linker Arm","Manuell"';

function harness() {
  const saved = new Map<string,Measurement>();
  const db = {beginTransaction:vi.fn(),commitTransaction:vi.fn(),rollbackTransaction:vi.fn()};
  const repo = {
    get:vi.fn(async (id:string) => saved.get(id) ?? null),
    save:vi.fn(async (m:Measurement) => { saved.set(m.id,m); })
  };
  const measurements = {refresh:vi.fn()};
  const service = new MedmImportService(
    {db:vi.fn().mockResolvedValue(db)} as unknown as DatabaseService,
    repo as unknown as MeasurementRepository,
    {all:vi.fn().mockResolvedValue([{id:'person-a',name:'Alex'},{id:'person-b',name:'B'}])} as unknown as ProfileRepository,
    measurements as unknown as MeasurementService
  );
  return {service,repo,db,measurements,saved};
}

describe('MedM BP CSV-Import', () => {
  it('liest UTF-8-BOM, CSV-Anführungszeichen und lokale Uhrzeit ohne Werte zu erfinden', () => {
    const readings = parseMedmCsv(`\uFEFF${HEADER}${ROW}\r\n"2026-12-02","19:04","130","84","76","stehend","Rechter Arm","MedM ""BP"""`);
    expect(readings).toHaveLength(2);
    expect(readings[0]).toMatchObject({systolic:121,diastolic:79,pulse:72,position:'sitzend',arm:'Linker Arm',origin:'Manuell'});
    expect(new Date(readings[0].timestamp).getHours()).toBe(8);
    expect(readings[1].origin).toBe('MedM "BP"');
  });

  it('weist unbekannte Spalten, ungültige Zeilen, Kalenderdaten und Werte zurück', () => {
    expect(() => parseMedmCsv('Datum,Zeit,Sys\n2026-12-01,08:00,120')).toThrow('Spalten');
    expect(() => parseMedmCsv(HEADER + ROW.replace('2026-12-01','2026-02-30'))).toThrow('Datum');
    expect(() => parseMedmCsv(HEADER + ROW.replace('"121"','"0"'))).toThrow('Messwerte');
    expect(() => parseMedmCsv(HEADER + ROW + '\n"unvollständig"')).toThrow('Zeile');
    expect(() => parseMedmCsv(HEADER + ROW.replace('"Manuell"','"nicht geschlossen'))).toThrow('CSV-Format');
  });

  it('importiert erst nach Profilwahl atomar, idempotent und ohne Health-Sync', async () => {
    const readings = parseMedmCsv(HEADER + ROW + '\n' + ROW.replace('08:23','19:04'));
    const {service,repo,db,measurements,saved} = harness();
    await expect(service.import(readings,'')).rejects.toThrow('Zielprofil');
    expect(db.beginTransaction).not.toHaveBeenCalled();
    expect(await service.import(readings,'person-a')).toEqual({imported:2,skipped:0});
    expect(db.commitTransaction).toHaveBeenCalledOnce();
    expect(measurements.refresh).toHaveBeenCalledOnce();
    expect([...saved.values()][0]).toMatchObject({
      source:'medm',profileId:'person-a',deviceName:'MedM BP',
      systolic:121,diastolic:79,pulse:72,bloodPressureSyncStatus:'disabled',heartRateSyncStatus:'disabled'
    });
    expect([...saved.values()][0].note).toContain('Linker Arm');
    expect(repo.save).toHaveBeenCalledWith(expect.anything(),false);
    expect(await service.import(readings,'person-a')).toEqual({imported:0,skipped:2});
    expect(await service.import(readings,'person-b')).toEqual({imported:0,skipped:2});
  });

  it('rollt einen fehlgeschlagenen Schreibvorgang zurück', async () => {
    const {service,repo,db,measurements} = harness();
    repo.save.mockRejectedValueOnce(new Error('SQLite-Fehler'));
    await expect(service.import(parseMedmCsv(HEADER + ROW),'person-a')).rejects.toThrow('SQLite-Fehler');
    expect(db.rollbackTransaction).toHaveBeenCalledOnce();
    expect(measurements.refresh).not.toHaveBeenCalled();
  });
});
