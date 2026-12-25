import { afterEach,describe,expect,it,vi } from 'vitest';
import { Preferences } from '@capacitor/preferences';
import { SettingsService } from './settings.service';

vi.mock('@capacitor/preferences',()=>({Preferences:{get:vi.fn(),set:vi.fn()}}));
afterEach(()=>vi.unstubAllGlobals());

describe('Spracheinstellung',()=>{
  it('startet auf Deutsch und speichert einen Sprachwechsel lokal',async()=>{
    const root = {lang:'de',classList:{toggle:vi.fn()}};
    vi.stubGlobal('document',{documentElement:root});
    vi.mocked(Preferences.get).mockResolvedValueOnce({value:null});
    vi.mocked(Preferences.set).mockResolvedValue(undefined);
    const settings = new SettingsService();
    await settings.load();
    expect(settings.value.language).toBe('de');
    await settings.update({language:'es'});
    expect(root.lang).toBe('es');
    expect(JSON.parse(vi.mocked(Preferences.set).mock.lastCall?.[0].value ?? '{}').language).toBe('es');
  });
  it('lädt die gespeicherte Sprache und weist unbekannte Codes zurück',async()=>{
    const root = {lang:'de',classList:{toggle:vi.fn()}};
    vi.stubGlobal('document',{documentElement:root});
    vi.mocked(Preferences.get).mockResolvedValueOnce({value:'{"language":"fr"}'});
    const settings = new SettingsService();
    await settings.load();
    expect(settings.value.language).toBe('fr');
    expect(root.lang).toBe('fr');
    vi.mocked(Preferences.get).mockResolvedValueOnce({value:'{"language":"xx"}'});
    await settings.load();
    expect(settings.value.language).toBe('de');
  });
});
