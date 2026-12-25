import { Injectable } from '@angular/core';
import { HealthConnectAdapter } from '../adapters/health-connect-adapter';
import { Measurement } from '../models/measurement.model';
import type { HealthSample } from '@capgo/capacitor-health';
@Injectable({providedIn:'root'})
export class HealthConnectService {
  constructor(private readonly adapter: HealthConnectAdapter) {}
  available(): Promise<boolean> { return this.adapter.available(); }
  authorized(): Promise<boolean> { return this.adapter.authorized(); }
  request(): Promise<boolean> { return this.adapter.request(); }
  readAuthorized(): Promise<boolean> { return this.adapter.readAuthorized(); }
  requestRead(): Promise<boolean> { return this.adapter.requestRead(); }
  readBloodPressure(startDate: string, endDate: string): Promise<HealthSample[]> { return this.adapter.readBloodPressure(startDate,endDate); }
  write(measurement: Measurement, kind: 'bloodPressure' | 'heartRate'): Promise<void> { return this.adapter.write(measurement,kind); }
}
