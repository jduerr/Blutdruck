import { Injectable } from '@angular/core';
import { AppLanguage } from '../models/settings.model';
import { SettingsService } from '../services/settings.service';
import { translate } from './translations';

@Injectable({providedIn:'root'})
export class I18nService {
  constructor(private readonly settings: SettingsService) {}
  get language(): AppLanguage { return this.settings.value.language; }
  get locale(): string { return {de:'de-DE',en:'en-GB',fr:'fr-FR',it:'it-IT',es:'es-ES',cs:'cs-CZ'}[this.language]; }
  t(key: string, vars: Record<string,string|number> = {}): string { return translate(this.language,key,vars); }
  date(value: number | Date, options: Intl.DateTimeFormatOptions = {dateStyle:'short'}): string {
    return new Intl.DateTimeFormat(this.locale,options).format(value);
  }
  number(value: number, digits = 1): string {
    return new Intl.NumberFormat(this.locale,{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value);
  }
}
