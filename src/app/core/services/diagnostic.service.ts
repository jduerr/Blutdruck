import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Preferences } from '@capacitor/preferences';
export interface DiagnosticEvent { at: number; deviceId?: string; type: string; detail: string; }
@Injectable({ providedIn: 'root' })
export class DiagnosticService {
  readonly entries$ = new BehaviorSubject<DiagnosticEvent[]>([]);
  async load(): Promise<void> {
    const stored = await Preferences.get({key:'diagnostics'});
    if (stored.value) {
      try {
        const entries: unknown = JSON.parse(stored.value);
        if (Array.isArray(entries)) this.entries$.next((entries as DiagnosticEvent[]).slice(0,200));
      } catch { /* damaged log ignored */ }
    }
  }
  add(type: string, detail: string, deviceId?: string): void {
    this.entries$.next([{ at: Date.now(), type, detail, deviceId }, ...this.entries$.value].slice(0, 200));
    void Preferences.set({key:'diagnostics',value:JSON.stringify(this.entries$.value)});
  }
  clear(): void { this.entries$.next([]); void Preferences.remove({key:'diagnostics'}); }
}
