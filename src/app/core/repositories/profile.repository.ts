import { Injectable } from '@angular/core';
import { DatabaseService } from '../services/database.service';
import { Profile } from '../models/profile.model';
@Injectable({ providedIn: 'root' })
export class ProfileRepository {
  constructor(private readonly database: DatabaseService) {}
  async all(): Promise<Profile[]> {
    const result = await (await this.database.db()).query('SELECT * FROM profiles ORDER BY name');
    return ((result.values ?? []) as unknown as Array<Omit<Profile,'isDefault'> & {isDefault:number}>).map(row => ({...row,isDefault: Boolean(row.isDefault)}));
  }
  async save(profile: Profile, transaction = true): Promise<void> {
    const db = await this.database.db();
    await db.run('INSERT INTO profiles(id,name,isDefault) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,isDefault=excluded.isDefault',[profile.id,profile.name,Number(profile.isDefault)],transaction);
  }
  async saveFirstDefault(id: string, name: string): Promise<void> {
    const db = await this.database.db();
    await db.run(
      `INSERT INTO profiles(id,name,isDefault)
       SELECT ?,?,1 WHERE NOT EXISTS (SELECT 1 FROM profiles WHERE id <> ?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name`,
      [id, name, id]
    );
  }
  async setDefault(id: string): Promise<void> {
    const db = await this.database.db();
    await db.run('UPDATE profiles SET isDefault=0');
    await db.run('UPDATE profiles SET isDefault=1 WHERE id=?',[id]);
  }
  async delete(id: string): Promise<void> {
    const db = await this.database.db();
    await db.run('UPDATE devices SET profileId=NULL WHERE profileId=?',[id]);
    await db.run('UPDATE measurements SET profileId=NULL,bloodPressureSyncStatus="disabled",heartRateSyncStatus="disabled" WHERE profileId=?',[id]);
    await db.run('DELETE FROM sync_queue WHERE measurementId IN (SELECT id FROM measurements WHERE profileId IS NULL)');
    await db.run('DELETE FROM profiles WHERE id=?',[id]);
  }
}
