import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { ProfileRepository } from '../repositories/profile.repository';

const COMPLETED_KEY = 'profileSetupCompleted';

@Injectable({ providedIn: 'root' })
export class ProfileSetupService {
  private draftId?: string;

  constructor(private readonly profiles: ProfileRepository) {}

  async isRequired(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return false;
    const { value } = await Preferences.get({ key: COMPLETED_KEY });
    if (value === 'true') return false;
    if (!(await this.profiles.all()).length) return true;

    await this.markCompleted();
    return false;
  }

  async complete(name: string): Promise<void> {
    const trimmedName = name.trim();
    if (!trimmedName) throw new Error('Profile name is required');

    this.draftId ??= crypto.randomUUID();
    await this.profiles.saveFirstDefault(this.draftId, trimmedName);
    await this.markCompleted();
  }

  private markCompleted(): Promise<void> {
    return Preferences.set({ key: COMPLETED_KEY, value: 'true' });
  }
}
