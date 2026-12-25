import { describe, expect, it } from 'vitest';
import { DuplicateGuard } from './measurement.service';
import { filterPeriod, summarize } from './statistics.service';
import type { Measurement } from '../models/measurement.model';
const m = (timestamp: number): Measurement => ({ timestamp } as Measurement);
describe('Duplikate und lokale Statistik', () => {
  it('entfernt Duplikate pro Gerät, Sitzung und Zeitfenster', () => {
    const guard = new DuplicateGuard();
    expect(guard.accept('a','ABC',1,1000,12000)).toBe(true);
    expect(guard.accept('a','ABC',1,2000,12000)).toBe(false);
    expect(guard.accept('b','ABC',1,2000,12000)).toBe(true);
    expect(guard.accept('a','ABC',2,2000,12000)).toBe(true);
    expect(guard.accept('a','ABC',1,15000,12000)).toBe(true);
  });
  it('berechnet arithmetischen Durchschnitt ohne Rundung', () => {
    expect(summarize([148,120,125])).toEqual({average:131,min:120,max:148,count:3});
    expect(summarize([])).toBeNull();
  });
  it('filtert letzte Messungen und Tagesfenster', () => {
    const now = new Date(2026,0,10,12).getTime();
    const list = [m(now-8*86400000),m(now-1000),m(now-2*86400000),m(now-4*86400000)];
    expect(filterPeriod(list,'last3',now).map(x=>x.timestamp)).toEqual([now-1000,now-2*86400000,now-4*86400000]);
    expect(filterPeriod(list,'7d',now)).toHaveLength(3);
    expect(filterPeriod(list,'today',now)).toHaveLength(1);
  });
});
