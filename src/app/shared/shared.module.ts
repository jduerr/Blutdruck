import { NgModule } from '@angular/core';
import { CommonModule, registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import localeEn from '@angular/common/locales/en';
import localeFr from '@angular/common/locales/fr';
import localeIt from '@angular/common/locales/it';
import localeEs from '@angular/common/locales/es';
import localeCs from '@angular/common/locales/cs';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { MeasurementDatePipe } from './pipes/measurement-date.pipe';
import { TranslatePipe } from './pipes/translate.pipe';

registerLocaleData(localeDe);
[localeEn,localeFr,localeIt,localeEs,localeCs].forEach(locale=>registerLocaleData(locale));
@NgModule({ declarations:[MeasurementDatePipe,TranslatePipe], imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule], exports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule,MeasurementDatePipe,TranslatePipe] })
export class SharedModule {}
