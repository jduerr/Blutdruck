export type Period = 'last3' | 'last5' | 'last10' | 'today' | '7d' | '14d' | '30d' | '90d' | 'all' | 'custom';
export type AppLanguage = 'de' | 'en' | 'fr' | 'it' | 'es' | 'cs';
export interface Settings {
  autoConnect: boolean; reconnect: boolean; scanIntervalSeconds: number; knownOnly: boolean;
  theme: 'system' | 'light' | 'dark'; language: AppLanguage; period: Period; dateFormat: 'dd.MM.yyyy' | 'yyyy-MM-dd'; hour24: boolean;
  healthEnabled: boolean; healthProfileId: string | null; duplicateWindowSeconds: number;
}
export const DEFAULT_SETTINGS: Settings = {
  autoConnect: true, reconnect: true, scanIntervalSeconds: 30, knownOnly: false,
  theme: 'dark', language: 'de', period: 'last3', dateFormat: 'dd.MM.yyyy', hour24: true,
  healthEnabled: false, healthProfileId: null, duplicateWindowSeconds: 12
};
