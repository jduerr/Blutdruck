import { Injectable } from '@angular/core';
import { Health, type HealthSample } from '@capgo/capacitor-health';
import { Capacitor } from '@capacitor/core';
import { Measurement } from '../models/measurement.model';

@Injectable({ providedIn: 'root' })
export class HealthConnectAdapter {
  // Health Connect exists only on Android. On iOS the plugin would address HealthKit,
  // which is neither implemented nor tested here; availability therefore stays false there.
  private readonly androidOnly = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  async available(): Promise<boolean> {
    if (!this.androidOnly) return false;
    return (await Health.isAvailable()).available;
  }
  async authorized(): Promise<boolean> {
    if (!this.androidOnly) return false;
    const result = await Health.checkAuthorization({read:[],write:['bloodPressure','heartRate']});
    return result.writeAuthorized.includes('bloodPressure') && result.writeAuthorized.includes('heartRate');
  }
  async request(): Promise<boolean> {
    if (!this.androidOnly) return false;
    const result = await Health.requestAuthorization({read:[],write:['bloodPressure','heartRate']});
    return result.writeAuthorized.includes('bloodPressure') && result.writeAuthorized.includes('heartRate');
  }
  async readAuthorized(): Promise<boolean> {
    if (!this.androidOnly) return false;
    return (await Health.checkAuthorization({read:['bloodPressure'],write:[]}))
      .readAuthorized.includes('bloodPressure');
  }
  async requestRead(): Promise<boolean> {
    if (!this.androidOnly) return false;
    return (await Health.requestAuthorization({read:['bloodPressure'],write:[]}))
      .readAuthorized.includes('bloodPressure');
  }
  async readBloodPressure(startDate: string, endDate: string): Promise<HealthSample[]> {
    if (!this.androidOnly) throw new Error('Health Connect ist nur auf Android verfügbar.');
    return (await Health.readSamples({dataType:'bloodPressure',startDate,endDate,limit:0})).samples;
  }
  async write(measurement: Measurement, kind: 'bloodPressure' | 'heartRate'): Promise<void> {
    if (!this.androidOnly) throw new Error('Health Connect ist nur auf Android verfügbar.');
    const startDate = new Date(measurement.timestamp).toISOString();
    if (kind === 'bloodPressure') await Health.saveSample({
      dataType:'bloodPressure',value:measurement.systolic,systolic:measurement.systolic,diastolic:measurement.diastolic,startDate,endDate:startDate
    });
    else {
      if (measurement.pulse === null) throw new Error('Kein Puls vorhanden.');
      await Health.saveSample({dataType:'heartRate',value:measurement.pulse,startDate,endDate:startDate});
    }
  }
}
