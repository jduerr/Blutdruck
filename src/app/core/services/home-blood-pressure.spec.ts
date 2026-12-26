import { describe, expect, it } from 'vitest';
import { Measurement } from '../models/measurement.model';
import { HomeBloodPressureService } from './home-blood-pressure.service';

function week(systolic = 130, diastolic = 80, profileId = 'person-a'): Measurement[] {
  return Array.from({ length: 7 }, (_, day) => [8, 8, 19, 19].map((hour, i) => ({
    id: `${day}-${i}`, profileId, source: 'BLE',
    timestamp: new Date(2026, 11, 1 + day, hour, i % 2).getTime(),
    systolic, diastolic
  } as Measurement))).flat();
}

describe('Siebentage-Heimmittel als Orientierung', () => {
  const service = new HomeBloodPressureService();

  it('bewertet nur den Mittelwert von sieben aufeinanderfolgenden Tagen', () => {
    const data = week(120, 80);
    expect(service.assess(data,'person-a')).toMatchObject({
      count:28,systolic:120,diastolic:80,range:'belowReference'
    });
    expect(service.assess(week(134,85),'person-a')?.range).toBe('atOrAboveReference');
    expect(service.assess(week(135,70),'person-a')?.range).toBe('atOrAboveReference');
    expect(service.assess(week(134,84),'person-a')?.range).toBe('belowReference');
  });

  it('nutzt den höheren Einzelwert nicht als Klassifikation und mischt weder Profile noch Quellen', () => {
    const data = week();
    data[0] = {...data[0], systolic: 180};
    expect(service.assess(data,'person-a')?.range).toBe('belowReference');
    expect(service.assess([...data,...week(180,110,'person-b')],'person-a')?.range).toBe('belowReference');
    expect(service.assess(data,'person-b')).toBeNull();
    expect(service.assess(week().map(m=>({...m,source:'manual'})),'person-a')).toBeNull();
    expect(service.assess(week().map(m=>({...m,source:'healthConnect'})),'person-a')).toBeNull();
    expect(service.assess(week().map(m=>({...m,source:'medm'})),'person-a')).toBeNull();
    expect(service.assess(data,'')).toBeNull();
  });

  it('zeigt bei Lücken und fehlenden Morgen-/Abendwerten keine Einordnung', () => {
    const data = week();
    expect(service.assess(data.slice(0,-1),'person-a')).toBeNull();
    expect(service.assess(data.filter(m=>new Date(m.timestamp).getDate() !== 4),'person-a')).toBeNull();
    expect(service.assess([{...data[0],systolic:200}],'person-a')).toBeNull();
  });
});
