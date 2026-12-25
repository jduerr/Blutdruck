import { describe, expect, it } from 'vitest';
import { decodeSamico } from './samico-protocol.service';
const packet = [0x0c,0x00,0x94,0x00,0x58,0x00,0x00,0x00,0x4c,0x00];
describe('SAMICO Decoder', () => {
  it('dekodiert die bestätigte reale Messung', () => {
    expect(decodeSamico(new DataView(new Uint8Array(packet).buffer))).toEqual({
      header:12,systolic:148,diastolic:88,unknown:0,pulse:76,rawHex:'0C-00-94-00-58-00-00-00-4C-00'
    });
  });
  it('weist falsche und leere Pakete zurück', () => {
    expect(decodeSamico(new DataView(new ArrayBuffer(0)))).toBeNull();
    expect(decodeSamico(new DataView(new ArrayBuffer(9)))).toBeNull();
  });
  it('interpretiert Little Endian und beachtet ByteOffset', () => {
    const bytes = new Uint8Array([99, ...packet, 77]);
    expect(decodeSamico(new DataView(bytes.buffer,1,10))?.systolic).toBe(148);
    const changed = new Uint8Array(packet); changed[2] = 0x00; changed[3] = 0x01;
    expect(decodeSamico(new DataView(changed.buffer))?.systolic).toBe(256);
  });
});
