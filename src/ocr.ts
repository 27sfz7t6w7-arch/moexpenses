import type { Worker } from 'tesseract.js';
import { toISODate } from './format';

export interface ScanResult {
  amountCents: number | null;
  date: string | null;
  text: string;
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
    return { amountCents: extractAmount(lines), date: extractDate(lines), text: lines.join('\n') };
  } finally {
    progressCb = null;
  }
}

// ——— Extraction (même logique que l'app iOS, adaptée aux reçus français) ———

const AMOUNT_RE = /(?<![\d,.])(\d{1,3}(?:[  .]\d{3})+|\d{1,6})\s?[.,]\s?(\d{2})(?!\d|[./\-]\d)/g;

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

const MONTHS: [string, number][] = [
  ['janv', 1], ['jan', 1], ['fevr', 2], ['fev', 2], ['feb', 2], ['mars', 3], ['mar', 3], ['avr', 4], ['apr', 4],
  ['mai', 5], ['may', 5], ['juin', 6], ['jun', 6], ['juil', 7], ['jul', 7], ['aout', 8], ['aug', 8],
  ['sept', 9], ['sep', 9], ['oct', 10], ['nov', 11], ['dec', 12],
];

function validDate(y: number, m: number, d: number): string | null {
  if (y < 100) y += 2000;
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(y, m - 1, d);
  if (date.getMonth() !== m - 1) return null;
  // pas plus de 2 jours dans le futur, ni plus de 3 ans dans le passé
  if (date.getTime() > Date.now() + 2 * 86400000) return null;
  if (date.getTime() < Date.now() - 3 * 365 * 86400000) return null;
  return toISODate(date);
}

/** Corrige les confusions fréquentes de l'OCR dans les zones de chiffres. */
function normalizeLine(line: string): string {
  let s = line.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  s = s.replace(/[|\\]/g, '/');
  // O/o -> 0, l/i/I -> 1 quand ils sont collés à des chiffres ou séparateurs de date
  for (let i = 0; i < 2; i++) {
    s = s.replace(/(?<=[\d/.\-])[o](?=[\d/.\-])|(?<=\d)[o]|[o](?=\d)/g, '0');
    s = s.replace(/(?<=[\d/.\-])[li](?=[\d/.\-])/g, '1');
  }
  return s;
}

const SEP = String.raw`\s?[-/.:,_~]{1,3}\s?`;
const RE_YMD = new RegExp(String.raw`(?<!\d)(20\d{2})${SEP}(\d{1,2})${SEP}(\d{1,2})(?!\d)`);
// jour/mois/année ; l'année sur 4 chiffres peut être collée à l'heure (ex. 14/12/202613:42)
const RE_DMY4 = new RegExp(String.raw`(?<!\d)(\d{1,2})${SEP}(\d{1,2})${SEP}(20\d{2})`);
const RE_DMY2 = new RegExp(String.raw`(?<!\d)(\d{1,2})${SEP}(\d{1,2})${SEP}(\d{2})(?!\d)`);
const RE_TEXT = /(?<!\d)(\d{1,2})(?:er)?[\s.\-/]*([a-z]{3,9})\.?[\s.\-/]*(20\d{2}|\d{2})(?!\d)/;
// format compact 14122026 précédé de « date »
const RE_COMPACT = /date\D{0,6}(\d{2})(\d{2})(20\d{2})(?!\d)/;

function dateInLine(raw: string): string | null {
  const s = normalizeLine(raw);
  let m = s.match(RE_YMD);
  if (m) {
    const r = validDate(+m[1], +m[2], +m[3]);
    if (r) return r;
  }
  for (const re of [RE_DMY4, RE_DMY2]) {
    const all = s.matchAll(new RegExp(re.source, 'g'));
    for (const x of all) {
      const r = validDate(+x[3], +x[2], +x[1]);
      if (r) return r;
    }
  }
  m = s.match(RE_TEXT);
  if (m) {
    const key = MONTHS.find(([k]) => m![2].startsWith(k));
    if (key) {
      const r = validDate(+m[3], key[1], +m[1]);
      if (r) return r;
    }
  }
  m = s.match(RE_COMPACT);
  if (m) {
    const r = validDate(+m[3], +m[2], +m[1]);
    if (r) return r;
  }
  return null;
}

/**
 * Les tickets de notes de frais sont récents : une date de plus de 6 mois vient souvent
 * d'un chiffre mal lu dans l'année (6 lu 5, par ex.). On garde alors le jour et le mois
 * et on prend leur occurrence la plus récente.
 */
function fixStaleYear(iso: string | null): string | null {
  if (!iso) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const limit = Date.now() - 183 * 86400000;
  if (new Date(y, m - 1, d).getTime() >= limit) return iso;
  const now = new Date();
  for (const year of [now.getFullYear(), now.getFullYear() - 1]) {
    const r = validDate(year, m, d);
    if (r && new Date(year, m - 1, d).getTime() >= limit) return r;
  }
  return iso;
}

export function extractDate(lines: string[]): string | null {
  return fixStaleYear(findDate(lines));
}

function findDate(lines: string[]): string | null {
  // D'abord les lignes qui parlent de date, puis toutes les lignes, puis deux lignes accolées
  const hinted = lines.filter((l) => /date|le\s|\bdu\b/i.test(l));
  for (const l of [...hinted, ...lines]) {
    const r = dateInLine(l);
    if (r) return r;
  }
  for (let i = 0; i < lines.length - 1; i++) {
    const r = dateInLine(lines[i] + ' ' + lines[i + 1]);
    if (r) return r;
  }
  return null;
}
