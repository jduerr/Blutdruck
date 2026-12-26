import '@angular/compiler';
import { convertToParamMap, ActivatedRoute, Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { describe, expect, it, vi } from 'vitest';
import { Measurement } from '../../core/models/measurement.model';
import { MeasurementRepository } from '../../core/repositories/measurement.repository';
import { ProfileRepository } from '../../core/repositories/profile.repository';
import { MeasurementService } from '../../core/services/measurement.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ActivityService } from '../../core/services/activity.service';
import { MeasurementDetailPage } from './measurement-detail.page';

describe('Messungsdetail', () => {
  it('zeigt die asynchron geladene Messung bereits beim ersten Öffnen und lädt beim erneuten Öffnen neu', async () => {
    let resolve!: (measurement: Measurement | null) => void;
    const get = vi.fn().mockImplementation(() => new Promise<Measurement | null>(done => { resolve = done; }));
    const route = { snapshot: { paramMap: convertToParamMap({ id: 'm1' }) } } as ActivatedRoute;
    const activity = {
      track: vi.fn().mockImplementation((_label: string, work: () => Promise<void>) => work())
    } as unknown as ActivityService;
    const page = new MeasurementDetailPage(
      route, {} as Router, { get } as unknown as MeasurementRepository,
      {} as MeasurementService, {} as AlertController,
      { t: (key: string) => key } as I18nService, activity,
      { all: vi.fn().mockResolvedValue([{ id: 'p1', name: 'Alex' }]) } as unknown as ProfileRepository
    );

    const firstLoad = page.ionViewWillEnter();
    expect(page.measurement()).toBeNull();
    expect(page.loading()).toBe(true);
    resolve({ id: 'm1', note: 'Erster Wert', systolic: 120, profileId: 'p1' } as Measurement);
    await firstLoad;
    expect(get).toHaveBeenCalledWith('m1');
    expect(page.measurement()?.systolic).toBe(120);
    expect(page.note).toBe('Erster Wert');
    expect(page.profileName()).toBe('Alex');
    expect(page.loading()).toBe(false);

    const secondLoad = page.ionViewWillEnter();
    expect(page.measurement()).toBeNull();
    resolve({ id: 'm1', note: 'Aktualisiert', systolic: 125, profileId: null } as Measurement);
    await secondLoad;
    expect(page.measurement()?.systolic).toBe(125);
    expect(page.note).toBe('Aktualisiert');
    expect(page.profileName()).toBe('Nicht zugeordnet');
  });

  it('zeigt die Messung auch bei fehlgeschlagenem Profilnamen-Lookup und unterscheidet Ladefehler von fehlenden Datensätzen', async () => {
    const get = vi.fn().mockResolvedValueOnce({ id: 'm2', profileId: 'p2' } as Measurement)
      .mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('SQLite nicht erreichbar'));
    const page = new MeasurementDetailPage(
      { snapshot: { paramMap: convertToParamMap({ id: 'm2' }) } } as ActivatedRoute,
      {} as Router, { get } as unknown as MeasurementRepository,
      {} as MeasurementService, {} as AlertController,
      { t: (key: string) => key } as I18nService,
      { track: vi.fn().mockImplementation((_label: string, work: () => Promise<void>) => work()) } as unknown as ActivityService,
      { all: vi.fn().mockRejectedValue(new Error('Profil nicht lesbar')) } as unknown as ProfileRepository
    );

    await page.ionViewWillEnter();
    expect(page.measurement()?.id).toBe('m2');
    expect(page.profileName()).toBe('p2');
    expect(page.loadFailed()).toBe(false);

    await page.ionViewWillEnter();
    expect(page.measurement()).toBeNull();
    expect(page.loading()).toBe(false);
    expect(page.loadFailed()).toBe(false);

    await page.ionViewWillEnter();
    expect(page.measurement()).toBeNull();
    expect(page.loading()).toBe(false);
    expect(page.loadFailed()).toBe(true);
  });
});
