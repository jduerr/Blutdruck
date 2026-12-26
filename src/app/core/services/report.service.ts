import { Injectable } from '@angular/core';
import type { PDFPage, PDFFont, RGB } from 'pdf-lib';
import { Measurement } from '../models/measurement.model';
import { AppLanguage } from '../models/settings.model';
import { translate } from '../i18n/translations';
import { HomeBloodPressureService } from './home-blood-pressure.service';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 42;
const TABLE_BOTTOM = 76;
const CHART_POINTS = 36;

export interface ReportEntry { measurement: Measurement; device: string; profile: string; }
export interface ReportFonts { regular: Uint8Array; bold: Uint8Array; }

// Show actual, evenly spaced measurements; never synthesize intermediate values.
function chartSamples(entries: ReportEntry[]): ReportEntry[] {
  const sorted = [...entries].sort((a,b) => a.measurement.timestamp - b.measurement.timestamp);
  if (sorted.length <= CHART_POINTS) return sorted;
  return Array.from({length:CHART_POINTS},(_,i) => sorted[Math.round(i*(sorted.length-1)/(CHART_POINTS-1))]);
}

@Injectable({ providedIn: 'root' })
export class ReportService {
  constructor(private readonly homePressure: HomeBloodPressureService) {}
  async create(entries: ReportEntry[], description: string, generatedAt = new Date(), iconBytes?: Uint8Array,
    language: AppLanguage = 'de', fontBytes?: ReportFonts): Promise<Uint8Array> {
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
    const pdf = await PDFDocument.create();
    const t = (key: string,vars?: Record<string,string|number>) => translate(language,key,vars);
    const locale = {de:'de-DE',en:'en-GB',fr:'fr-FR',it:'it-IT',es:'es-ES',cs:'cs-CZ'}[language];
    pdf.setTitle(`Samico BP Monitor - ${t('Messbericht')}`);
    pdf.setAuthor('Samico BP Monitor');
    pdf.setSubject(t('Persönlicher Messbericht'));
    const loadAsset = async (path: string): Promise<Uint8Array> => {
      const response = await fetch(new URL(`assets/${path}`,document.baseURI));
      if (!response.ok) throw new Error(t('PDF-Ressource konnte nicht geladen werden.'));
      return new Uint8Array(await response.arrayBuffer());
    };
    const fonts = fontBytes ?? (typeof document === 'undefined' ? undefined : {
      regular: await loadAsset('fonts/NotoSans-Regular.ttf'),bold: await loadAsset('fonts/NotoSans-Bold.ttf')
    });
    if (fonts) {
      const fontkit = (await import('@pdf-lib/fontkit')).default;
      pdf.registerFontkit(fontkit);
    }
    const regular = await pdf.embedFont(fonts?.regular ?? StandardFonts.Helvetica,{subset:Boolean(fonts)});
    const bold = await pdf.embedFont(fonts?.bold ?? StandardFonts.HelveticaBold,{subset:Boolean(fonts)});
    const ink = rgb(.16,.10,.14), muted = rgb(.39,.30,.32), coral = rgb(.64,.23,.22),
      amber = rgb(.54,.30,.10), rose = rgb(.51,.25,.37), pale = rgb(.99,.94,.92),
      grid = rgb(.88,.77,.73), white = rgb(1,1,1);
    // The local asset is shipped with both the web build and the Capacitor app.
    const imageBytes = iconBytes ?? (typeof document === 'undefined' ? undefined : await loadAsset('icon.png'));
    const icon = imageBytes ? await pdf.embedPng(imageBytes) : undefined;
    const data = [...entries].sort((a,b) => b.measurement.timestamp - a.measurement.timestamp);
    let page = pdf.addPage([A4_WIDTH,A4_HEIGHT]);
    let y = A4_HEIGHT - 40;
    const text = (value: string,x: number,baseline: number,size = 10,font: PDFFont = regular,color = ink): void => {
      // Helvetica's WinAnsi encoding handles German umlauts, but not every imported note character.
      const safe = [...value].map(c => {
        try { font.encodeText(c); return c; } catch { return '?'; }
      }).join('');
      page.drawText(safe,{x,y:baseline,size,font,color});
    };
    const fit = (value: string,font: PDFFont,size: number,width: number): string => {
      let out = '';
      for (const char of value) {
        const next = out + char;
        try { if (font.widthOfTextAtSize(next,size) > width) return out.trimEnd() + '...'; }
        catch { continue; }
        out = next;
      }
      return out;
    };
    const top = (continued: boolean): void => {
      page.drawRectangle({x:0,y:A4_HEIGHT-120,width:A4_WIDTH,height:120,color:ink});
      page.drawRectangle({x:0,y:A4_HEIGHT-124,width:A4_WIDTH,height:4,color:coral});
      if (icon) page.drawImage(icon,{x:A4_WIDTH-MARGIN-59,y:A4_HEIGHT-99,width:59,height:59});
      text('SAMICO  /  BP MONITOR',MARGIN,A4_HEIGHT-40,11,bold,rgb(1,.73,.60));
      text(continued ? t('Messbericht · Fortsetzung') : t('Dein Messbericht'),MARGIN,A4_HEIGHT-76,21,bold,white);
      text(t('Erstellt am {date} · {count} Messungen',{date:generatedAt.toLocaleDateString(locale),count:data.length}),MARGIN,A4_HEIGHT-99,9,regular,rgb(.89,.82,.8));
      y = A4_HEIGHT - 154;
    };
    top(false);
    text(fit(description,regular,10,A4_WIDTH-2*MARGIN),MARGIN,y,10,regular,muted);
    y -= 42;
    const card = (label: string,field: 'systolic' | 'diastolic' | 'pulse',x: number): void => {
      const width = (A4_WIDTH-2*MARGIN-20)/3;
      page.drawRectangle({x,y:y-73,width,height:88,color:pale,borderColor:rgb(.88,.77,.73),borderWidth:.8});
      text(fit(label,bold,8,width-22),x+12,y-8,8,bold,field === 'systolic' ? coral : field === 'diastolic' ? amber : rose);
      if (data.length) {
        let min = Infinity, max = -Infinity, sum = 0;
        let count = 0;
        for (const entry of data) {
          const value = entry.measurement[field];
          if (value === null) continue;
          min = Math.min(min,value);
          max = Math.max(max,value);
          sum += value;
          count++;
        }
        if (count) {
          const avg = sum/count;
          text(new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1}).format(avg),x+12,y-40,22,bold,ink);
          text(`${t('Min')} ${min}   ${t('Max')} ${max}`,x+12,y-59,8,regular,muted);
        } else text('–',x+12,y-40,22,bold,ink);
      } else text('–',x+12,y-40,22,bold,ink);
    };
    card(t('SYSTOLISCH · mmHg'),'systolic',MARGIN);
    card(t('DIASTOLISCH · mmHg'),'diastolic',MARGIN+(A4_WIDTH-2*MARGIN-20)/3+10);
    card(t('PULS · /min'),'pulse',MARGIN+2*((A4_WIDTH-2*MARGIN-20)/3+10));
    y -= 119;
    this.drawChart(page,chartSamples(data),data.length,y,regular,bold,{ink,muted,coral,amber,rose,pale,grid},text,t,locale);
    y -= 262;
    // Keep the table heading with its first row on the next page if needed.
    if (data.length && y-28-26-(data[0].measurement.note?.trim() ? 42 : 29) < TABLE_BOTTOM) {
      page = pdf.addPage([A4_WIDTH,A4_HEIGHT]);
      top(true);
    }
    text(t('Messverlauf'),MARGIN,y,15,bold,ink);
    y -= 28;
    const tableHeader = (): void => {
      page.drawRectangle({x:MARGIN,y:y-20,width:A4_WIDTH-2*MARGIN,height:26,color:ink});
      const heads: Array<[string,number,number]> = [['DATUM / UHRZEIT',MARGIN+9,122],['SYS',MARGIN+133,40],['DIA',MARGIN+177,40],['PULS',MARGIN+221,49],['GERÄT',MARGIN+274,121],['PROFIL',MARGIN+400,109]];
      for (const [label,x,width] of heads) text(fit(t(label),bold,7,width),x,y-11,7,bold,white);
      y -= 26;
    };
    tableHeader();
    if (!data.length) { text(t('Im ausgewählten Zeitraum liegen keine Messungen vor.'),MARGIN+10,y-25,10,regular,muted); y -= 49; }
    for (const [index,entry] of data.entries()) {
      const m = entry.measurement;
      const hasNote = Boolean(m.note?.trim());
      const rowHeight = hasNote ? 42 : 29;
      if (y-rowHeight < TABLE_BOTTOM) {
        page = pdf.addPage([A4_WIDTH,A4_HEIGHT]);
        top(true);
        tableHeader();
      }
      if (index % 2 === 0) page.drawRectangle({x:MARGIN,y:y-rowHeight,width:A4_WIDTH-2*MARGIN,height:rowHeight,color:pale});
      const date = new Date(m.timestamp).toLocaleString(locale,{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
      const rowY = y-18;
      text(date,MARGIN+9,rowY,8.5,regular,ink);
      text(String(m.systolic),MARGIN+133,rowY,10,bold,coral);
      text(String(m.diastolic),MARGIN+177,rowY,10,bold,amber);
       text(m.pulse === null ? '–' : String(m.pulse),MARGIN+221,rowY,10,bold,rose);
      text(fit(entry.device,regular,8,116),MARGIN+274,rowY,8,regular,ink);
      text(fit(entry.profile,regular,8,99),MARGIN+400,rowY,8,regular,ink);
      if (hasNote) text(fit(`${t('Notiz')}: ${m.note!.replace(/\s+/g,' ')}`,regular,7.8,A4_WIDTH-2*MARGIN-22),MARGIN+9,y-34,7.8,regular,muted);
      y -= rowHeight;
    }
    // Assess each assigned profile independently; never classify individual
    // measurements or merge readings from different people.
    const assessments = [...new Set(data.map(entry => entry.measurement.profileId).filter((id): id is string => Boolean(id)))]
      .map(profileId => {
        const assessment = this.homePressure.assess(data.map(entry => entry.measurement),profileId);
        const profile = data.find(entry => entry.measurement.profileId === profileId)?.profile ?? profileId;
        return assessment ? {assessment,profile} : null;
      }).filter((value): value is NonNullable<typeof value> => value !== null);
    if (assessments.length) {
      page = pdf.addPage([A4_WIDTH,A4_HEIGHT]);
      top(true);
      text(t('7-Tage-Heimmittel · Orientierung'),MARGIN,y,16,bold,ink);
      y -= 28;
      text(fit(t('Nur Richtwert für Heimmessungen, keine Diagnose.'),regular,9,A4_WIDTH-2*MARGIN),MARGIN,y,9,regular,muted);
      y -= 15;
      text(fit(t('Nur Bluetooth-Werte eines Profils; Messbedingungen und Gerätewerte nicht medizinisch geprüft.'),regular,9,A4_WIDTH-2*MARGIN),MARGIN,y,9,regular,muted);
      y -= 15;
      text(fit(t('7 Tage · pro Tag 2 Messungen vor 12 Uhr und 2 ab 18 Uhr'),regular,9,A4_WIDTH-2*MARGIN),MARGIN,y,9,regular,muted);
      y -= 15;
      text(fit(t('Quelle: Nationale VersorgungsLeitlinie Hypertonie, Kapitel 3'),regular,8,A4_WIDTH-2*MARGIN),MARGIN,y,8,regular,muted);
      y -= 14;
      text('www.nvl-programm.de/themen/hypertonie/version-1/kapitel-3',MARGIN,y,8,regular,muted);
      y -= 30;
      for (const {assessment,profile} of assessments) {
        if (y - 72 < TABLE_BOTTOM) {
          page = pdf.addPage([A4_WIDTH,A4_HEIGHT]);
          top(true);
        }
        page.drawRectangle({x:MARGIN,y:y-63,width:A4_WIDTH-2*MARGIN,height:76,color:pale,borderColor:grid,borderWidth:.8});
        text(fit(profile,bold,11,A4_WIDTH-2*MARGIN-26),MARGIN+12,y-3,11,bold,ink);
        const values = `${new Intl.NumberFormat(locale,{maximumFractionDigits:1,minimumFractionDigits:1}).format(assessment.systolic)} / ${new Intl.NumberFormat(locale,{maximumFractionDigits:1,minimumFractionDigits:1}).format(assessment.diastolic)} mmHg`;
        text(values,MARGIN+12,y-26,15,bold,ink);
        const status = assessment.range === 'atOrAboveReference' ? t('Ab 135/85') : t('Unter 135/85');
        text(fit(status,bold,9,148),A4_WIDTH-MARGIN-160,y-26,9,bold,assessment.range === 'atOrAboveReference' ? coral : muted);
        text(`${new Date(assessment.start).toLocaleDateString(locale)} – ${new Date(assessment.end).toLocaleDateString(locale)} · ${assessment.count} ${t('Messungen')}`,
          MARGIN+12,y-46,8,regular,muted);
        y -= 91;
      }
    }
    for (const [index,current] of pdf.getPages().entries()) {
      current.drawLine({start:{x:MARGIN,y:55},end:{x:A4_WIDTH-MARGIN,y:55},thickness:.8,color:rgb(.86,.76,.73)});
      current.drawText(fit(t('Orientierung · keine Diagnose oder Therapieempfehlung'),regular,8,A4_WIDTH-2*MARGIN-50), {x:MARGIN,y:36,size:8,font:regular,color:muted});
      current.drawText(`${index+1} / ${pdf.getPageCount()}`,{x:A4_WIDTH-MARGIN-31,y:36,size:8,font:regular,color:muted});
    }
    return pdf.save();
  }

  private drawChart(page: PDFPage,samples: ReportEntry[],total: number,top: number,
    regular: PDFFont,bold: PDFFont,colors: Record<'ink'|'muted'|'coral'|'amber'|'rose'|'pale'|'grid',RGB>,
    text: (value:string,x:number,baseline:number,size?:number,font?:PDFFont,color?:RGB)=>void,
    t: (key:string,vars?:Record<string,string|number>)=>string,locale:string): void {
    const { ink,muted,coral,amber,rose,pale,grid } = colors;
    text(t('Dein Verlauf im Überblick'),MARGIN,top,15,bold,ink);
    const boxTop = top-20, boxBottom = boxTop-219;
    page.drawRectangle({x:MARGIN,y:boxBottom,width:A4_WIDTH-2*MARGIN,height:219,
      color:pale,borderColor:grid,borderWidth:.8});
    const legend: Array<[string,RGB,number]> = [['SYS · mmHg',coral,MARGIN+16],['DIA · mmHg',amber,MARGIN+155],['PULS · /min',rose,MARGIN+296]];
    for (const [label,color,x] of legend) {
      page.drawLine({start:{x,y:boxTop-27},end:{x:x+17,y:boxTop-27},thickness:2.6,color});
      page.drawCircle({x:x+8.5,y:boxTop-27,size:2.5,color});
      text(t(label),x+23,boxTop-30,9,bold,ink);
    }
    if (!samples.length) {
      text(t('Noch keine Messungen für ein Verlaufsdiagramm vorhanden.'),MARGIN+18,boxTop-102,10,regular,muted);
      return;
    }
    text('mmHg',MARGIN+9,boxTop-49,7,regular,muted);
    text('/min',MARGIN+9,boxTop-129,7,regular,muted);
    const x0 = MARGIN+51, x1 = A4_WIDTH-MARGIN-18;
    const points = samples.map(e=>e.measurement);
    const date = (timestamp: number) => new Date(timestamp).toLocaleDateString(locale,{day:'2-digit',month:'2-digit',year:'2-digit'});
    const plot = (fields: Array<{key:'systolic'|'diastolic'|'pulse';color:RGB}>,high: number,low: number): void => {
       const values = points.flatMap(m=>fields.map(f=>m[f.key])).filter((value):value is number=>value !== null);
       if (!values.length) return;
      const min = Math.min(...values), max = Math.max(...values);
      const padding = Math.max(4,Math.ceil((max-min)*.12));
      const floor = Math.max(0,min-padding), ceiling = max+padding;
      const xy = (value: number,index: number) => ({
        x: points.length === 1 ? (x0+x1)/2 : x0+index*(x1-x0)/(points.length-1),
        y: low+(value-floor)*(high-low)/(ceiling-floor)
      });
      for (let i=0;i<3;i++) {
        const gy = low+i*(high-low)/2;
        page.drawLine({start:{x:x0,y:gy},end:{x:x1,y:gy},thickness:.6,color:grid});
        text(String(Math.round(floor+i*(ceiling-floor)/2)),MARGIN+9,gy-3,7.5,regular,muted);
      }
      for (const field of fields) {
         const coords = points.map((m,i)=>m[field.key] === null ? null : xy(m[field.key]!,i));
         for (let i=1;i<coords.length;i++) if (coords[i-1] && coords[i])
           page.drawLine({start:coords[i-1]!,end:coords[i]!,thickness:1.75,color:field.color});
         for (const point of coords) if (point) page.drawCircle({x:point.x,y:point.y,size:points.length>20 ? 1.7 : 2.7,color:field.color});
      }
    };
    plot([{key:'systolic',color:coral},{key:'diastolic',color:amber}],boxTop-61,boxTop-119);
    plot([{key:'pulse',color:rose}],boxTop-139,boxTop-177);
    text(date(points[0].timestamp),x0,boxTop-191,8,regular,muted);
    if (points.length > 2) {
      const middle = Math.floor((points.length-1)/2), label = date(points[middle].timestamp);
      text(label,(x0+x1-regular.widthOfTextAtSize(label,8))/2,boxTop-191,8,regular,muted);
    }
    if (points.length > 1) {
      const label = date(points[points.length-1].timestamp);
      text(label,x1-regular.widthOfTextAtSize(label,8),boxTop-191,8,regular,muted);
    }
    const note = total>samples.length ? t('{shown} von {total} Messungen chronologisch ausgewählt · Tabelle vollständig',{shown:samples.length,total}) :
      t('{count} Messungen · Messreihenfolge chronologisch',{count:total});
    text(note,MARGIN+16,boxTop-209,8,regular,muted);
  }
}
