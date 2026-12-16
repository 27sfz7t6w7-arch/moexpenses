import type { Expense } from '../types';
import { formatMoney, monthKey, monthLabel } from '../format';
import { IconPlus, IconReceipt } from '../icons';
import { ExpenseRow } from './ExpenseRow';

interface Props {
  expenses: Expense[];
  currency: string;
  onAdd: () => void;
  onOpen: (e: Expense) => void;
}

export function ExpenseList({ expenses, currency, onAdd, onOpen }: Props) {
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
                <span>{monthLabel(k)}</span>
                <span class="group-total">
                  <span class="visually-hidden">, total </span>
                  {formatMoney(total, currency)}
                </span>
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
