import { Injectable } from '@angular/core';
import { DatabaseService } from '../services/database.service';
import { Device } from '../models/device.model';
@Injectable({ providedIn: 'root' })
export class DeviceRepository {
  constructor(private readonly database: DatabaseService) {}
  async all(): Promise<Device[]> {
    const result = await (await this.database.db()).query('SELECT * FROM devices ORDER BY lastSeen DESC');
    return (result.values ?? []) as unknown as Device[];
  }
  async save(device: Device, transaction = true): Promise<void> {
    await (await this.database.db()).run('INSERT INTO devices(id,name,alias,profileId,lastSeen,battery) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,alias=excluded.alias,profileId=excluded.profileId,lastSeen=excluded.lastSeen,battery=excluded.battery', [device.id,device.name,device.alias,device.profileId,device.lastSeen,device.battery],transaction);
  }
  async update(id: string, alias: string | null, profileId: string | null): Promise<void> {
    await (await this.database.db()).run('UPDATE devices SET alias=?,profileId=? WHERE id=?',[alias,profileId,id]);
  }
  async delete(id: string): Promise<void> { await (await this.database.db()).run('DELETE FROM devices WHERE id=?',[id]); }
}
