import type { Expense, MonthState, MonthStatus } from '../types';
import { formatMoney, monthKey, monthLabel } from '../format';
import { IconChevronRight, IconPlus, IconReceipt } from '../icons';
import { statusOf, summarizeMonths } from '../months';
import { StatusBadge, StatusSummary } from './Status';
import { ExpenseRow } from './ExpenseRow';

interface Props {
  expenses: Expense[];
  currency: string;
  onAdd: () => void;
  onOpen: (e: Expense) => void;
  states: Map<string, MonthState>;
  onPickStatus: (s: MonthStatus) => void;
  onOpenMonth: (m: string) => void;
}

export function ExpenseList({ expenses, currency, onAdd, onOpen, states, onPickStatus, onOpenMonth }: Props) {
  const groups = new Map<string, Expense[]>();
  for (const e of expenses) {
    const k = monthKey(e.date);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(e);
  }
  const keys = [...groups.keys()].sort().reverse();

  return (
    <>
      <header class="page-header">
        <h1>Notes de frais</h1>
      </header>

      <StatusSummary months={summarizeMonths(expenses, states)} currency={currency} onPick={onPickStatus} />

      {expenses.length === 0 ? (
        <div class="empty">
          <IconReceipt size={48} />
          <h2>Aucune dépense</h2>
          <p>Ajoute ta première dépense avec le bouton « Ajouter ».</p>
        </div>
      ) : (
        keys.map((k) => {
          const list = groups.get(k)!;
          const total = list.reduce((a, e) => a + e.amountCents, 0);
          const id = `month-${k}`;
          return (
            <section class="group" aria-labelledby={id} key={k}>
              <h2 class="group-header" id={id}>
                <button type="button" class="group-link" onClick={() => onOpenMonth(k)}>
                  <span class="group-name">
                    {monthLabel(k)}
                    <span class="visually-hidden">, statut </span>
                    <StatusBadge status={statusOf(k, states)} />
                  </span>
                  <span class="group-total">
                    <span class="visually-hidden">, total </span>
                    {formatMoney(total, currency)}
                    <span class="visually-hidden">. Voir le rapport du mois</span>
                    <IconChevronRight size={16} />
                  </span>
                </button>
              </h2>
              <ul class="list" role="list">
                {list.map((e) => (
                  <ExpenseRow key={e.id} e={e} currency={currency} onOpen={onOpen} />
                ))}
              </ul>
            </section>
          );
        })
      )}

      <button type="button" class="fab" onClick={onAdd}>
        <IconPlus />
        <span>Ajouter</span>
      </button>
    </>
  );
}
