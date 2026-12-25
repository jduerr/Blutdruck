import { DatabaseSync } from 'node:sqlite';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileRepository } from '../repositories/profile.repository';
import { DatabaseService } from './database.service';
import { ProfileSetupService } from './profile-setup.service';

vi.mock('@capacitor/preferences', () => ({ Preferences: { get: vi.fn(), set: vi.fn() } }));

describe('Profil-Ersteinrichtung', () => {
  let sqlite: DatabaseSync;
  let repo: ProfileRepository;
  let setup: ProfileSetupService;

  beforeEach(() => {
    let completed: string | null = null;
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.mocked(Preferences.get).mockImplementation(async () => ({ value: completed }));
    vi.mocked(Preferences.set).mockImplementation(async ({ value }) => { completed = value; });
    sqlite = new DatabaseSync(':memory:');
    sqlite.exec('CREATE TABLE profiles (id TEXT PRIMARY KEY, name TEXT NOT NULL, isDefault INTEGER NOT NULL DEFAULT 0)');
    const database = {
      db: async () => ({
        query: async (sql: string) => ({ values: sqlite.prepare(sql).all() }),
        run: async (sql: string, values: string[]) => sqlite.prepare(sql).run(...values)
      })
    } as unknown as DatabaseService;
    repo = new ProfileRepository(database);
    setup = new ProfileSetupService(repo);
  });

  afterEach(() => {
    sqlite.close();
    vi.restoreAllMocks();
  });

  it('legt genau ein Standardprofil an und fragt nach einem späteren Löschen nicht erneut', async () => {
    expect(await setup.isRequired()).toBe(true);
    await expect(setup.complete('  ')).rejects.toThrow();
    expect(await repo.all()).toEqual([]);
    await setup.complete('  Alex  ');
    expect(await repo.all()).toEqual([{ id: expect.any(String), name: 'Alex', isDefault: true }]);

    sqlite.exec('DELETE FROM profiles');
    expect(await new ProfileSetupService(repo).isRequired()).toBe(false);
  });

  it('überspringt den Assistenten für vorhandene Profile, ohne sie zu ändern', async () => {
    sqlite.exec("INSERT INTO profiles VALUES ('existing', 'Alex', 0)");
    expect(await setup.isRequired()).toBe(false);
    expect(await repo.all()).toEqual([{ id: 'existing', name: 'Alex', isDefault: false }]);
  });

  it('legt beim Wiederholen nach einem Preferences-Fehler kein doppeltes Profil an', async () => {
    vi.mocked(Preferences.set).mockRejectedValueOnce(new Error('Preferences unavailable'));
    await expect(setup.complete('Alex')).rejects.toThrow();
    const [saved] = await repo.all();
    await setup.complete('Alex S.');
    expect(await repo.all()).toEqual([{ ...saved, name: 'Alex S.' }]);
    expect(await new ProfileSetupService(repo).isRequired()).toBe(false);
  });

  it('überspringt den Assistenten im Browser ohne SQLite-Zugriff', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
    const list = vi.spyOn(repo, 'all');
    expect(await setup.isRequired()).toBe(false);
    expect(list).not.toHaveBeenCalled();
  });
});
