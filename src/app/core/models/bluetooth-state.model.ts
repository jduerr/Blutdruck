export type BluetoothState = 'off' | 'permission' | 'scanning' | 'found' | 'connecting' | 'connected' | 'waiting' | 'received' | 'disconnected' | 'retry' | 'paused';
export interface DeviceConnection { id: string; name: string; state: BluetoothState; battery: number | null; }
