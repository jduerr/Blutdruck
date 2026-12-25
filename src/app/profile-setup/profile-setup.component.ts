import { Component, EventEmitter, Output, signal } from '@angular/core';
import { ProfileSetupService } from '../core/services/profile-setup.service';

@Component({
  selector: 'app-profile-setup',
  templateUrl: './profile-setup.component.html',
  styleUrls: ['./profile-setup.component.scss'],
  standalone: false
})
export class ProfileSetupComponent {
  @Output() readonly completed = new EventEmitter<void>();
  editing = false;
  name = '';
  readonly saving = signal(false);
  readonly saveFailed = signal(false);

  constructor(private readonly setup: ProfileSetupService) {}

  async save(): Promise<void> {
    if (this.saving() || !this.name.trim()) return;

    this.saving.set(true);
    this.saveFailed.set(false);
    try {
      await this.setup.complete(this.name);
      this.completed.emit();
    } catch {
      this.saveFailed.set(true);
    } finally {
      this.saving.set(false);
    }
  }
}
