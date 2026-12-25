import { Pipe, PipeTransform } from '@angular/core';
import { SettingsService } from '../../core/services/settings.service';
import { I18nService } from '../../core/i18n/i18n.service';
@Pipe({name:'measurementDate',standalone:false,pure:false})
export class MeasurementDatePipe implements PipeTransform {
  constructor(private readonly settings: SettingsService,private readonly i18n: I18nService) {}
  transform(value: number | null, withTime = true): string {
    if (value === null) return '–';
    const iso = this.settings.value.dateFormat === 'yyyy-MM-dd';
    if (iso) {
      const date = new Date(value);
      const day = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
      return day + (withTime ? ` ${this.i18n.date(value,{hour:'2-digit',minute:'2-digit',hour12:!this.settings.value.hour24})}` : '');
    }
    return this.i18n.date(value,withTime ? {year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:!this.settings.value.hour24} : {year:'numeric',month:'2-digit',day:'2-digit'});
  }
}
