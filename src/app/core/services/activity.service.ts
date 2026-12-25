import { Injectable } from '@angular/core';
import { ToastController } from '@ionic/angular';
import { BehaviorSubject } from 'rxjs';
import { I18nService } from '../i18n/i18n.service';

export interface ActivityState { label: string; current?: number; total?: number; }
export interface ActivityHandle {
  update(label: string, current?: number, total?: number): void;
  finish(): void;
}

@Injectable({ providedIn: 'root' })
export class ActivityService {
  readonly active$ = new BehaviorSubject<ActivityState | null>(null);
  private readonly tasks = new Map<symbol, ActivityState>();
  constructor(private readonly toasts: ToastController, private readonly i18n: I18nService) {}

  start(label: string): ActivityHandle {
    const id = Symbol();
    this.tasks.set(id,{label});
    this.publish();
    let finished = false;
    return {
      update:(text,current,total) => {
        if (finished) return;
        this.tasks.set(id,{label:text,current,total});
        this.publish();
      },
      finish:() => {
        if (finished) return;
        finished = true;
        this.tasks.delete(id);
        this.publish();
      }
    };
  }
  async track<T>(label: string, work: () => Promise<T>): Promise<T> {
    const task = this.start(label);
    try { return await work(); }
    finally { task.finish(); }
  }
  async refresh(event: {target: {complete(): Promise<void>}}, work: () => Promise<void>): Promise<void> {
    try {
      await this.track(this.i18n.t('Daten werden aktualisiert …'),work);
      await this.toast(this.i18n.t('Daten aktualisiert.'),'success');
    } catch (error) {
      await this.toast(`${this.i18n.t('Aktualisierung fehlgeschlagen')}: ${String(error)}`,'danger');
    } finally { await event.target.complete(); }
  }
  async toast(message: string, color: 'success' | 'danger' | 'warning' = 'success'): Promise<void> {
    const toast = await this.toasts.create({message,duration:2800,color,position:'bottom'});
    await toast.present();
  }
  private publish(): void {
    this.active$.next([...this.tasks.values()].at(-1) ?? null);
  }
}
