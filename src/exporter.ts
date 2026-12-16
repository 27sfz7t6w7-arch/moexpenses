import { CATEGORIES, type Expense, type Settings } from './types';
import { amountString, formatDayCSV, formatDayShort, monthLabel } from './format';
import { blobToDataURL } from './image';

const byDateAsc = (a: Expense, b: Expense) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt);

function csvEscape(v: string): string {
  return /[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function fileBaseName(month: string) {
  return `Notes_de_frais_${month}`;
}

export function generateCSV(month: string, expenses: Expense[], s: Settings): Blob {
  const header = ['Date', 'Client/Partenaire', 'Projet', ...CATEGORIES, 'Commentaire', 'Total'];
  const lines = [header.join(';')];
  let total = 0;
  for (const e of [...expenses].sort(byDateAsc)) {
    const row = [formatDayCSV(e.date), csvEscape(e.merchant), csvEscape(e.projectCode)];
    for (const c of CATEGORIES) row.push(c === e.category ? amountString(e.amountCents, false) : '');
    row.push(csvEscape(e.note), amountString(e.amountCents, false));
    lines.push(row.join(';'));
    total += e.amountCents;
  }
  lines.push('');
  lines.push('Total du mois' + ';'.repeat(header.length - 1) + amountString(total, false));
  lines.push('');
  lines.push('Signatures:');
  lines.push(csvEscape(s.employeeName));
  if (s.approverName) lines.push(csvEscape([s.approverName, s.approverTitle].filter(Boolean).join(' - ')));
  // BOM pour qu'Excel lise correctement les accents
  return new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
}

let logoCache: { data: string; w: number; h: number } | null | undefined;
async function loadLogo() {
  if (logoCache !== undefined) return logoCache;
  try {
    const blob = await (await fetch(new URL('logo-pdf.png', document.baseURI))).blob();
    const data = await blobToDataURL(blob);
    const dims = await new Promise<{ w: number; h: number }>((res, rej) => {
      const i = new Image();
      i.onload = () => res({ w: i.naturalWidth, h: i.naturalHeight });
      i.onerror = rej;
      i.src = data;
    });
    logoCache = { data, ...dims };
  } catch {
    logoCache = null;
  }
  return logoCache;
}

export async function generatePDF(month: string, expenses: Expense[], s: Settings): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const left = 40;

  const titles = ['Date', 'Client/Partenaire', 'Projet', ...CATEGORIES, 'Commentaire', 'Total'];
  const widths = [58, 140, 62, ...CATEGORIES.map(() => 62), 210, 66]; // largeur utile A4 paysage : 762 pt
  const tableW = widths.reduce((a, b) => a + b, 0);
  const numericFrom = 3; // colonnes montants alignées à droite

  const fit = (text: string, w: number) => {
    if (doc.getTextWidth(text) <= w) return text;
    let t = text;
    while (t.length && doc.getTextWidth(t + '…') > w) t = t.slice(0, -1);
    return t + '…';
  };

  const isNumCol = (i: number) => i >= numericFrom && i !== titles.length - 2;

  /** En-tête : une seule ligne */
  const drawRow = (values: string[], y: number) => {
    let x = left;
    values.forEach((v, i) => {
      const w = widths[i] - 6;
      const txt = fit(v, w);
      if (isNumCol(i)) doc.text(txt, x + w, y, { align: 'right' });
      else doc.text(txt, x + 3, y);
      x += widths[i];
    });
  };

  const LINE_H = 11;
  const PAD = 6;
  /** Les textes longs (client, projet, commentaire) passent à la ligne ; renvoie la hauteur de la ligne. */
  const layoutRow = (values: string[]) => {
    const cells = values.map((v, i) =>
      isNumCol(i) || !v ? [v] : (doc.splitTextToSize(v, widths[i] - 6) as string[]),
    );
    const height = Math.max(...cells.map((c) => c.length)) * LINE_H + PAD;
    return { cells, height };
  };
  const drawCells = (cells: string[][], y: number) => {
    let x = left;
    cells.forEach((lines, i) => {
      const w = widths[i] - 6;
      lines.forEach((line, k) => {
        const ly = y + PAD / 2 + 8 + k * LINE_H;
        if (isNumCol(i)) doc.text(line, x + w, ly, { align: 'right' });
        else doc.text(line, x + 3, ly);
      });
      x += widths[i];
    });
  };

  const drawHeader = (y: number) => {
    doc.setFillColor(230, 20, 30); // #E6141E
    doc.rect(left, y, tableW, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    drawRow(titles, y + 13.5);
    doc.setTextColor(43, 43, 46);
    return y + 20;
  };

  let y = 40;
  const logo = await loadLogo();
  if (logo) {
    const lw = 160;
    const lh = (lw * logo.h) / logo.w;
    doc.addImage(logo.data, 'PNG', left, y, lw, lh);
    y += lh + 22;
  }

  doc.setTextColor(43, 43, 46);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(`Notes de frais de ${s.employeeName || '—'}`, left, y + 4);
  y += 24;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(90, 90, 95);
  doc.text(monthLabel(month), left, y);
  y += 20;

  y = drawHeader(y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  let total = 0;
  const sorted = [...expenses].sort(byDateAsc);
  sorted.forEach((e, idx) => {
    const row = [formatDayShort(e.date), e.merchant, e.projectCode];
    for (const c of CATEGORIES) row.push(c === e.category ? amountString(e.amountCents) : '');
    row.push(e.note.replace(/\s+/g, ' ').trim(), amountString(e.amountCents));
    const { cells, height } = layoutRow(row);
    if (y + height > pageH - 40) {
      doc.addPage();
      y = drawHeader(40);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(244, 244, 245);
      doc.rect(left, y, tableW, height, 'F');
    }
    drawCells(cells, y);
    y += height;
    total += e.amountCents;
  });

  doc.setDrawColor(43, 43, 46);
  doc.setLineWidth(0.8);
  doc.line(left, y + 2, left + tableW, y + 2);

  if (y > pageH - 140) {
    doc.addPage();
    y = 40;
  }
  y += 24;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Total du mois : ${amountString(total)} ${s.currency}`, left, y);
  y += 44;
  doc.setFontSize(11);
  doc.text('Signatures :', left, y);
  y += 30;
  doc.setFont('helvetica', 'normal');
  doc.text(s.employeeName, left, y);
  if (s.approverName) {
    doc.setFont('helvetica', 'bold');
    doc.text(s.approverName, pageW - 250, y);
    if (s.approverTitle) {
      doc.setFont('helvetica', 'normal');
      doc.text(s.approverTitle, pageW - 250, y + 16);
    }
  }

  return doc.output('blob');
}

/** Ouvre la feuille de partage iOS (Mail, Fichiers…) ; sinon télécharge le fichier. */
export async function shareOrDownload(blob: Blob, filename: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'downloaded';
}
