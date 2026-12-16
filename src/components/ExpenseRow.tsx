import type { Expense } from '../types';
import { formatDayLong, formatMoney } from '../format';
import { CategoryIcon, IconReceipt } from '../icons';

export function ExpenseRow({ e, currency, onOpen }: { e: Expense; currency: string; onOpen: (e: Expense) => void }) {
  const title = e.merchant || e.category;
  const money = formatMoney(e.amountCents, currency);
  const day = formatDayLong(e.date);
  const label = [
    title,
    money,
    day,
    e.merchant ? e.category : null,
    e.projectCode ? `projet ${e.projectCode}` : null,
    e.receipt ? 'reçu joint' : null,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <li>
      <button type="button" class="row" onClick={() => onOpen(e)} aria-label={`${label}. Modifier`}>
        <span class="row-icon" aria-hidden="true">
          <CategoryIcon category={e.category} />
        </span>
        <span class="row-main">
          <span class="row-title">{title}</span>
          <span class="row-sub">
            {day}
            {e.projectCode ? ` · ${e.projectCode}` : ''}
            {e.receipt ? (
              <span class="row-receipt">
                {' · '}
                <IconReceipt size={14} />
              </span>
            ) : null}
          </span>
        </span>
        <span class="row-amount">{money}</span>
      </button>
    </li>
  );
}
