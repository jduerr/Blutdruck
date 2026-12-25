import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { BehaviorSubject } from 'rxjs';
import { DEFAULT_SETTINGS, Settings } from '../models/settings.model';
import { supportedLanguage } from '../i18n/translations';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly value$ = new BehaviorSubject<Settings>({ ...DEFAULT_SETTINGS });
  get value(): Settings { return this.value$.value; }
  async load(): Promise<void> {
    const stored = await Preferences.get({ key: 'settings' });
    if (stored.value) {
      try {
        const parsed = JSON.parse(stored.value) as Partial<Settings>;
        this.value$.next({ ...DEFAULT_SETTINGS, ...parsed, language:supportedLanguage(parsed.language) });
      }
      catch { this.value$.next({ ...DEFAULT_SETTINGS }); }
    }
    this.applyTheme();
  }
  async update(patch: Partial<Settings>): Promise<void> {
    const next = { ...this.value, ...patch };
    this.value$.next(next);
    this.applyTheme();
    await Preferences.set({ key: 'settings', value: JSON.stringify(next) });
  }
  private applyTheme(): void {
    document.documentElement.classList.toggle('theme-dark', this.value.theme === 'dark');
    document.documentElement.classList.toggle('theme-light', this.value.theme === 'light');
    document.documentElement.classList.toggle('theme-system', this.value.theme === 'system');
    document.documentElement.lang = this.value.language;
  }
}
