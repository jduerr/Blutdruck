import { Injectable } from '@angular/core';
export interface SamicoMeasurement { systolic: number; diastolic: number; pulse: number; header: number; unknown: number; rawHex: string; }
export function hex(data: DataView): string {
  return Array.from(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
    .map(byte => byte.toString(16).padStart(2, '0').toUpperCase()).join('-');
}
export function decodeSamico(data: DataView): SamicoMeasurement | null {
  if (data.byteLength !== 10) return null;
  const systolic = data.getUint16(2, true);
  const diastolic = data.getUint16(4, true);
  const pulse = data.getUint16(8, true);
  if (systolic < 40 || systolic > 300 || diastolic < 20 || diastolic > 200 || pulse < 20 || pulse > 250 || diastolic > systolic) return null;
  return { header: data.getUint16(0, true), systolic, diastolic, unknown: data.getUint16(6, true), pulse, rawHex: hex(data) };
}
@Injectable({ providedIn: 'root' })
export class SamicoProtocolService { decode(data: DataView): SamicoMeasurement | null { return decodeSamico(data); } }
