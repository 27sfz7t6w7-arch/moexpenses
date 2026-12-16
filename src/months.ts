import type { Expense, MonthState, MonthStatus } from './types';
import { monthKey } from './format';

export interface MonthSummary {
  month: string;
  totalCents: number;
  count: number;
  status: MonthStatus;
  state?: MonthState;
}

/** Un mois qui contient des dépenses est « Pending » tant qu'on ne l'a pas changé. */
export function summarizeMonths(expenses: Expense[], states: Map<string, MonthState>): MonthSummary[] {
  const map = new Map<string, MonthSummary>();
  for (const e of expenses) {
    const k = monthKey(e.date);
    let m = map.get(k);
    if (!m) {
      const state = states.get(k);
      m = { month: k, totalCents: 0, count: 0, status: state?.status ?? 'pending', state };
      map.set(k, m);
    }
    m.totalCents += e.amountCents;
    m.count += 1;
  }
  return [...map.values()].sort((a, b) => (a.month < b.month ? 1 : -1));
}

export function statusOf(month: string, states: Map<string, MonthState>): MonthStatus {
  return states.get(month)?.status ?? 'pending';
}
