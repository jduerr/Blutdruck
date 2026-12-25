import { Pipe, PipeTransform } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';

@Pipe({name:'t',standalone:false,pure:false})
export class TranslatePipe implements PipeTransform {
  constructor(private readonly i18n: I18nService) {}
  transform(key: string, vars?: Record<string,string|number>): string { return this.i18n.t(key,vars); }
}
