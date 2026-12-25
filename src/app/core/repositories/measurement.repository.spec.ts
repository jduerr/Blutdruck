import { describe, expect, it, vi } from 'vitest';
import { MeasurementRepository } from './measurement.repository';
import { DatabaseService } from '../services/database.service';
import { Measurement } from '../models/measurement.model';
describe('SQLite-Messungsrepository',()=>{
  it('speichert parameterisiert und lädt die gespeicherte Messung wieder',async()=>{
    const stored = {id:'id-1',timestamp:123,systolic:148,diastolic:88,pulse:76} as Measurement;
    const run = vi.fn().mockResolvedValue({});
    const query = vi.fn().mockResolvedValue({values:[stored]});
    const database = {db:vi.fn().mockResolvedValue({run,query})} as unknown as DatabaseService;
    const repo = new MeasurementRepository(database);
    await repo.save(stored);
    expect(run.mock.calls[0][0]).toContain('VALUES (');
    expect(run.mock.calls[0][0]).toContain('?');
    expect(run.mock.calls[0][1][0]).toBe('id-1');
    expect(await repo.get('id-1')).toEqual(stored);
    expect(query).toHaveBeenCalledWith('SELECT * FROM measurements WHERE id=?',['id-1']);
  });
});
