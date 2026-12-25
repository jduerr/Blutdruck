import { describe,expect,it } from 'vitest';
import { LANGUAGES,missingTranslations,supportedLanguage,translate } from './translations';

describe('App-Sprachen',()=>{
  it('unterstützt Deutsch als Standard und fünf weitere Sprachen',()=>{
    expect(LANGUAGES.map(language=>language.code)).toEqual(['de','en','fr','it','es','cs']);
    expect(supportedLanguage(undefined)).toBe('de');
    expect(supportedLanguage('xx')).toBe('de');
    expect(supportedLanguage('cs')).toBe('cs');
    expect(missingTranslations()).toEqual([]);
  });
  it('übersetzt dynamische Texte und behält unbekannte Fachbegriffe unverändert',()=>{
    expect(translate('cs','Zeitraum: {from} bis {to}',{from:'1. 1.',to:'2. 1.'})).toBe('Období: od 1. 1. do 2. 1.');
    expect(translate('fr','Messung')).toBe('Mesure');
    expect(translate('de','Messung')).toBe('Messung');
    expect(translate('it','SAMICO BP')).toBe('SAMICO BP');
  });
});
