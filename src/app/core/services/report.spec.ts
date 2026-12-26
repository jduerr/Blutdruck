import { describe, expect, it } from 'vitest';
import { PDFDict, PDFDocument, PDFName } from 'pdf-lib';
import { readFileSync, writeFileSync } from 'node:fs';
import { Measurement } from '../models/measurement.model';
import { ReportService } from './report.service';
import { HomeBloodPressureService } from './home-blood-pressure.service';
import { LANGUAGES } from '../i18n/translations';

const row = (n: number) => ({
  measurement: {
    id: `m-${n}`, timestamp: Date.UTC(2026,0,1)+n*86400000,
    systolic: 120+n%10,diastolic:80+n%5,pulse:70+n%8,
    note:n%3===0 ? 'Notiz: Übung' : null
  } as Measurement,
  device:'SAMICO BP',profile:'Persönlich'
});

describe('DIN-A4-Messbericht',()=>{
  const report = new ReportService(new HomeBloodPressureService());
  it('erzeugt ein lesbares A4-PDF auch ohne Messungen',async()=>{
    const bytes = await report.create([],'Alle Messungen',new Date('2026-01-01T12:00:00Z'));
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28,1);
    expect(pdf.getPage(0).getHeight()).toBeCloseTo(841.89,1);
    expect(pdf.getTitle()).toContain('Messbericht');
  });
  it('bricht lange Messverläufe über mehrere Seiten um',async()=>{
    const bytes = await report.create(Array.from({length:64},(_,i)=>row(i)),
      'Zeitraum: Alle',new Date('2026-03-01T12:00:00Z'),readFileSync('src/assets/icon.png'));
    if (process.env['REPORT_PREVIEW'] === '1') writeFileSync('/tmp/opencode/samico-report-preview.pdf',bytes);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThan(1);
    expect(pdf.getPages().every(page=>page.getWidth()===595.28)).toBe(true);
    expect(pdf.getPages().every(page=>{
      const images = page.node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict);
      return (images?.keys().length ?? 0) > 0;
    })).toBe(true);
  });
  it('zeichnet auch für eine einzelne Messung ein Diagramm mit Icon',async()=>{
    const pdf = await PDFDocument.load(await report.create([row(0)],'Eine Messung',
      new Date('2026-01-02T12:00:00Z'),readFileSync('src/assets/icon.png')));
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPage(0).node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict)?.keys().length).toBeGreaterThan(0);
  });
  it('bettet eine Unicode-Schrift für tschechische PDF-Texte und Notizen ein',async()=>{
    const bytes = await report.create([{...row(0),measurement:{...row(0).measurement,note:'Příliš žluťoučký kůň'}}],
      'Všechna měření',new Date('2026-01-02T12:00:00Z'),readFileSync('src/assets/icon.png'),'cs',{
        regular:readFileSync('src/assets/fonts/NotoSans-Regular.ttf'),
        bold:readFileSync('src/assets/fonts/NotoSans-Bold.ttf')
      });
    if (process.env['REPORT_PREVIEW'] === '1') writeFileSync('/tmp/opencode/samico-report-cs.pdf',bytes);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getTitle()).toContain('Zpráva o měření');
  });
  it('erzeugt in allen sechs Sprachen einen A4-Bericht mit Icon und Unicode-Schrift',async()=>{
    const fonts = {regular:readFileSync('src/assets/fonts/NotoSans-Regular.ttf'),bold:readFileSync('src/assets/fonts/NotoSans-Bold.ttf')};
    for (const language of LANGUAGES) {
      const bytes = await report.create([row(0)],'Test',
        new Date('2026-01-02T12:00:00Z'),readFileSync('src/assets/icon.png'),language.code,fonts);
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getPageCount()).toBe(1);
      expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28,1);
      expect(pdf.getPage(0).node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict)?.keys().length).toBeGreaterThan(0);
    }
  });
  it('fügt nur bei sieben ausreichenden BLE-Tagen eine orientierende Seite je Profil hinzu',async()=>{
    const measurements = Array.from({length:7},(_,day)=>[8,8,19,19].map((hour,i)=>({
      ...row(day*4+i),
      measurement:{...row(day*4+i).measurement,id:`reading-${day}-${i}`,profileId:'a',source:'BLE' as const,
        timestamp:new Date(2026,0,1+day,hour,i%2).getTime()}
    }))).flat();
    const bytes = await report.create(measurements,'Profil a',new Date('2026-01-08T12:00:00Z'));
    if (process.env['REPORT_PREVIEW'] === '1') writeFileSync('/tmp/opencode/samico-home-assessment-preview.pdf',bytes);
    const pdf = await PDFDocument.load(bytes);
    const incomplete = await PDFDocument.load(await report.create(measurements.slice(0,-1),'Profil a',new Date('2026-01-08T12:00:00Z')));
    expect(pdf.getPageCount()).toBe(incomplete.getPageCount()+1);
  });
});
