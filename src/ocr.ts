import type { Worker } from 'tesseract.js';
import { toISODate } from './format';

export interface ScanResult {
  amountCents: number | null;
  date: string | null;
}

const assetBase = () => new URL('tesseract/', document.baseURI).href;

let workerPromise: Promise<Worker> | null = null;
let progressCb: ((p: number) => void) | null = null;

async function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      const base = assetBase();
      return createWorker('fra', 1, {
        workerPath: base + 'worker.min.js',
        corePath: base,
        langPath: base.replace(/\/$/, ''),
        workerBlobURL: false,
        logger: (m: { status: string; progress: number }) => {
          if (m.status === 'recognizing text') progressCb?.(m.progress);
        },
      });
    })().catch((e) => {
      workerPromise = null;
      throw e;
    });
  }
  return workerPromise;
}

/** Télécharge le moteur OCR en arrière-plan pour qu'il marche ensuite hors ligne. */
export async function preloadOCR(): Promise<void> {
  if (localStorage.getItem('moexpenses.ocrReady') === '1') return;
  await getWorker();
  localStorage.setItem('moexpenses.ocrReady', '1');
}

export async function recognizeReceipt(image: Blob, onProgress?: (p: number) => void): Promise<ScanResult> {
  const worker = await getWorker();
  localStorage.setItem('moexpenses.ocrReady', '1');
  progressCb = onProgress ?? null;
  try {
    const { data } = await worker.recognize(image);
    const lines = data.text.split('\n').map((l) => l.trim()).filter(Boolean);
    return { amountCents: extractAmount(lines), date: extractDate(lines) };
  } finally {
    progressCb = null;
  }
}

// ——— Extraction (même logique que l'app iOS, adaptée aux reçus français) ———

const AMOUNT_RE = /(?<![\d,.])(\d{1,3}(?:[  .]\d{3})+|\d{1,6})\s?[.,]\s?(\d{2})(?!\d)/g;

function amountsIn(line: string): number[] {
  const out: number[] = [];
  for (const m of line.matchAll(AMOUNT_RE)) {
    const units = parseInt(m[1].replace(/[  .]/g, ''), 10);
    out.push(units * 100 + parseInt(m[2], 10));
  }
  return out;
}

export function extractAmount(lines: string[]): number | null {
  const keywords = ['total', 'montant', 'à payer', 'a payer', 'net à payer', 'ttc', 'somme due'];
  const exclude = ['tva', 'sous-total', 'sous total', 'rendu', 'monnaie'];
  const candidates: number[] = [];
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (keywords.some((k) => lower.includes(k)) && !exclude.some((k) => lower.includes(k))) {
      candidates.push(...amountsIn(line));
    }
  }
  if (candidates.length) return Math.max(...candidates);
  const all = lines.flatMap(amountsIn);
  return all.length ? Math.max(...all) : null;
}

const MONTHS: Record<string, number> = {
  janv: 1, jan: 1, fevr: 2, fev: 2, feb: 2, mars: 3, mar: 3, avr: 4, apr: 4, mai: 5, may: 5,
  juin: 6, jun: 6, juil: 7, jul: 7, aout: 8, aug: 8, sept: 9, sep: 9, oct: 10, nov: 11, dec: 12,
};

function validDate(y: number, m: number, d: number): string | null {
  if (y < 100) y += 2000;
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(y, m - 1, d);
  if (date.getMonth() !== m - 1) return null;
  // pas plus de 2 jours dans le futur
  if (date.getTime() > Date.now() + 2 * 86400000) return null;
  return toISODate(date);
}

export function extractDate(lines: string[]): string | null {
  for (const line of lines) {
    const norm = line.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    let m = norm.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
    if (m) {
      const r = validDate(+m[1], +m[2], +m[3]);
      if (r) return r;
    }
    m = norm.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/);
    if (m) {
      const r = validDate(+m[3], +m[2], +m[1]);
      if (r) return r;
    }
    m = norm.match(/\b(\d{1,2})(?:er)?\s+([a-z]{3,9})\.?\s+(\d{4}|\d{2})\b/);
    if (m) {
      const key = Object.keys(MONTHS).find((k) => m![2].startsWith(k));
      if (key) {
        const r = validDate(+m[3], MONTHS[key], +m[1]);
        if (r) return r;
      }
    }
  }
  return null;
}
