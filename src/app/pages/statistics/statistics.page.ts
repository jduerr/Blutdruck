import { Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import Chart from 'chart.js/auto';
import { Measurement } from '../../core/models/measurement.model';
import { Period } from '../../core/models/settings.model';
import { MeasurementService } from '../../core/services/measurement.service';
import { SettingsService } from '../../core/services/settings.service';
import { StatisticsService, Summary } from '../../core/services/statistics.service';
import { HomeBloodPressureService, HomeBloodPressureAssessment } from '../../core/services/home-blood-pressure.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { RefresherCustomEvent } from '@ionic/angular';
import { ActivityService } from '../../core/services/activity.service';
@Component({ selector: 'app-statistics', templateUrl: './statistics.page.html', styleUrls: ['./statistics.page.scss'], standalone: false })
export class StatisticsPage implements OnDestroy {
  @ViewChild('bpChart') bpCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('pulseChart') pulseCanvas?: ElementRef<HTMLCanvasElement>;
  period: Period = 'last3'; from = ''; to = ''; deviceId = ''; profileId = '';
  private charts: Chart[] = [];
  readonly periods: Array<{value:Period;label:string}> = [
    {value:'last3',label:'Letzte 3'}, {value:'last5',label:'Letzte 5'}, {value:'last10',label:'Letzte 10'},
    {value:'today',label:'Heute'}, {value:'7d',label:'7 Tage'}, {value:'14d',label:'14 Tage'},
    {value:'30d',label:'30 Tage'}, {value:'90d',label:'90 Tage'}, {value:'all',label:'Gesamt'}, {value:'custom',label:'Benutzerdefiniert'}
  ];
  constructor(readonly measurements: MeasurementService, private readonly settings: SettingsService, private readonly statistics: StatisticsService,
    readonly i18n: I18nService, private readonly activity: ActivityService, private readonly homePressure: HomeBloodPressureService) {}
  async ionViewWillEnter(): Promise<void> {
    this.period = this.settings.value.period;
    try { await this.activity.track(this.i18n.t('Auswertung wird geladen …'),()=>this.measurements.refresh()); } catch { /* browser */ }
    setTimeout(() => this.draw());
  }
  refresh(event: RefresherCustomEvent): Promise<void> {
    return this.activity.refresh(event,async()=>{ await this.measurements.refresh(); this.draw(); });
  }
  get selected(): Measurement[] {
    const subset = this.measurements.measurements$.value.filter(m => (!this.deviceId || m.deviceId === this.deviceId) && (!this.profileId || m.profileId === this.profileId));
    return this.statistics.filter(subset,this.period,Date.now(),this.from ? new Date(this.from).getTime() : undefined,this.to ? new Date(this.to).getTime() + 86399999 : undefined);
  }
  get devices(): Array<{id:string;name:string}> {
    return [...new Map(this.measurements.measurements$.value.filter(m=>m.deviceId).map(m=>[m.deviceId!,{id:m.deviceId!,name:m.deviceName ?? m.deviceId!}])).values()];
  }
  get profiles(): string[] { return [...new Set(this.measurements.measurements$.value.map(m=>m.profileId).filter((id):id is string=>Boolean(id)))]; }
  get homeAssessment(): HomeBloodPressureAssessment | null {
    if (!this.profileId) return null;
    return this.homePressure.assess(this.measurements.measurements$.value.filter(m => !this.deviceId || m.deviceId === this.deviceId),this.profileId);
  }
  summary(field: 'systolic' | 'diastolic' | 'pulse'): Summary | null {
    return this.statistics.summarize(this.selected.map(m => m[field]).filter((value):value is number=>value !== null));
  }
  timeOfDay(field: 'systolic' | 'diastolic', evening: boolean): Summary | null {
    return this.statistics.summarize(this.selected.filter(m => { const hour = new Date(m.timestamp).getHours(); return evening ? hour >= 18 : hour < 12; }).map(m => m[field]));
  }
  async change(): Promise<void> { this.draw(); }
  draw(): void {
    this.charts.forEach(chart => chart.destroy()); this.charts = [];
    if (!this.selected.length || !this.bpCanvas || !this.pulseCanvas) return;
    const list = [...this.selected].reverse();
    const labels = list.map(m => this.i18n.date(m.timestamp,{dateStyle:'short',timeStyle:'short'}));
    const rootStyle = getComputedStyle(document.documentElement);
    const color = rootStyle.getPropertyValue('--ion-text-color').trim() || '#fcf4f2';
    const systolicColor = rootStyle.getPropertyValue('--app-systolic').trim();
    const diastolicColor = rootStyle.getPropertyValue('--app-diastolic').trim();
    const pulseColor = rootStyle.getPropertyValue('--app-pulse').trim();
    const light = rootStyle.colorScheme === 'light';
    const options = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color } } },
      scales: { x: { ticks: { color, maxTicksLimit: 5 }, grid: { color: light ? '#e9d8d2' : '#53404a' } },
        y: { ticks: { color }, grid: { color: light ? '#e9d8d2' : '#53404a' } } } };
    this.charts.push(new Chart(this.bpCanvas.nativeElement,{type:'line',data:{labels,datasets:[
      {label:'SYS',data:list.map(m=>m.systolic),borderColor:systolicColor,backgroundColor:systolicColor,borderWidth:2.5,tension:.2},
      {label:'DIA',data:list.map(m=>m.diastolic),borderColor:diastolicColor,backgroundColor:diastolicColor,borderWidth:2.5,tension:.2}
    ]},options}));
    this.charts.push(new Chart(this.pulseCanvas.nativeElement,{type:'line',data:{labels,datasets:[
      {label:this.i18n.t('Puls'),data:list.map(m=>m.pulse),borderColor:pulseColor,backgroundColor:pulseColor,borderWidth:2.5,tension:.2}
    ]},options}));
  }
  ngOnDestroy(): void { this.charts.forEach(chart=>chart.destroy()); }
}
