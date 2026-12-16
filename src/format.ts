import type { Settings } from './types';

const SETTINGS_KEY = 'moexpenses.settings';

export const CURRENCIES = [
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'MAD', label: 'Dirham marocain (MAD)' },
  { code: 'USD', label: 'Dollar américain ($)' },
  { code: 'GBP', label: 'Livre sterling (£)' },
  { code: 'CHF', label: 'Franc suisse (CHF)' },
  { code: 'CAD', label: 'Dollar canadien (CA$)' },
  { code: 'XOF', label: 'Franc CFA (XOF)' },
];

export function loadSettings(): Settings {
  const defaults: Settings = { employeeName: '', approverName: '', approverTitle: '', currency: 'EUR' };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

/** Remplace les espaces fines insécables (non supportées par les polices PDF) */
const plainSpaces = (s: string) => s.replace(/[  ]/g, ' ');

export function formatMoney(cents: number, currency: string): string {
  return plainSpaces(
    new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(cents / 100),
  );
}

/** 1234.5 -> "1 234,50" (PDF) ; grouping=false -> "1234,50" (CSV / Excel) */
export function amountString(cents: number, grouping = true): string {
  return plainSpaces(
    new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      useGrouping: grouping,
    }).format(cents / 100),
  );
}

/** "12,5" / "12.50" / "1 234,56" -> centimes, ou null si invalide */
export function parseAmount(text: string): number | null {
  const cleaned = text.replace(/[\s  ]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  return Math.round(parseFloat(cleaned) * 100);
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}

export function todayISO(): string {
  const d = new Date();
  return toISODate(d);
}

export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** "2026-12" */
export function monthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  const s = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return toISODate(d).slice(0, 7);
}

export function formatDayLong(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(parseISODate(iso));
}

export function formatDayShort(iso: string): string {
  return plainSpaces(new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short' }).format(parseISODate(iso)));
}

/** "05 déc. 26" comme dans l'export CSV de l'app iOS */
export function formatDayCSV(iso: string): string {
  return plainSpaces(
    new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' }).format(parseISODate(iso)),
  );
}

export function uuid(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2);
}
