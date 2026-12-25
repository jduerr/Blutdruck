import { describe, expect, it } from 'vitest';
import { PDFDict, PDFDocument, PDFName } from 'pdf-lib';
import { readFileSync, writeFileSync } from 'node:fs';
import { Measurement } from '../models/measurement.model';
import { ReportService } from './report.service';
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
  it('erzeugt ein lesbares A4-PDF auch ohne Messungen',async()=>{
    const bytes = await new ReportService().create([],'Alle Messungen',new Date('2026-01-01T12:00:00Z'));
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28,1);
    expect(pdf.getPage(0).getHeight()).toBeCloseTo(841.89,1);
    expect(pdf.getTitle()).toContain('Messbericht');
  });
  it('bricht lange Messverläufe über mehrere Seiten um',async()=>{
    const bytes = await new ReportService().create(Array.from({length:64},(_,i)=>row(i)),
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
    const pdf = await PDFDocument.load(await new ReportService().create([row(0)],'Eine Messung',
      new Date('2026-01-02T12:00:00Z'),readFileSync('src/assets/icon.png')));
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPage(0).node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict)?.keys().length).toBeGreaterThan(0);
  });
  it('bettet eine Unicode-Schrift für tschechische PDF-Texte und Notizen ein',async()=>{
    const bytes = await new ReportService().create([{...row(0),measurement:{...row(0).measurement,note:'Příliš žluťoučký kůň'}}],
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
      const bytes = await new ReportService().create([row(0)],'Test',
        new Date('2026-01-02T12:00:00Z'),readFileSync('src/assets/icon.png'),language.code,fonts);
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getPageCount()).toBe(1);
      expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28,1);
      expect(pdf.getPage(0).node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict)?.keys().length).toBeGreaterThan(0);
    }
  });
});
