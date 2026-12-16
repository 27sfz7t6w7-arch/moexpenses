import { CATEGORIES, type Expense, type MonthState, type MonthStatus } from '../types';
import { formatMoney, monthKey, monthLabel, shiftMonth } from '../format';
import { CategoryIcon, IconChevronLeft, IconChevronRight, IconShare } from '../icons';
import { CATEGORY_COLORS, Donut } from './Donut';
import { ExpenseRow } from './ExpenseRow';
import { MonthStatusControl, StatusBadge } from './Status';

interface Props {
  expenses: Expense[];
  currency: string;
  month: string;
  setMonth: (m: string) => void;
  onExport: () => void;
  onOpen: (e: Expense) => void;
  monthState?: MonthState;
  onStatus: (s: MonthStatus) => void;
}

export function Report({ expenses, currency, month, setMonth, onExport, onOpen, monthState, onStatus }: Props) {
  const status = monthState?.status ?? 'pending';
  const list = expenses.filter((e) => monthKey(e.date) === month);
  const total = list.reduce((a, e) => a + e.amountCents, 0);
  const byCat = CATEGORIES.map((c) => ({
    category: c,
    cents: list.filter((e) => e.category === c).reduce((a, e) => a + e.amountCents, 0),
  })).filter((d) => d.cents > 0);

  return (
    <>
      <header class="page-header">
        <h1>Rapport mensuel</h1>
      </header>

      <div class="month-picker card">
        <button type="button" class="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label={`Mois précédent, ${monthLabel(shiftMonth(month, -1))}`}>
          <IconChevronLeft />
        </button>
        <p class="month-label" aria-live="polite">
          {monthLabel(month)}
          {list.length > 0 && (
            <>
              <span class="visually-hidden">, statut </span>
              <StatusBadge status={status} />
            </>
          )}
        </p>
        <button type="button" class="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label={`Mois suivant, ${monthLabel(shiftMonth(month, 1))}`}>
          <IconChevronRight />
        </button>
      </div>

      <section class="card total-card" aria-labelledby="r-total">
        <h2 id="r-total" class="card-title">Total du mois</h2>
        <p class="big-total">{formatMoney(total, currency)}</p>
        <button type="button" class="btn primary" onClick={onExport} disabled={list.length === 0}>
          <IconShare />
          <span>Exporter (PDF ou CSV)</span>
        </button>
      </section>

      {list.length > 0 && (
        <MonthStatusControl
          status={status}
          depositedAt={monthState?.depositedAt}
          reimbursedAt={monthState?.reimbursedAt}
          onChange={onStatus}
        />
      )}

      {byCat.length > 0 && (
        <section class="card" aria-labelledby="r-cat">
          <h2 id="r-cat" class="card-title">Répartition par catégorie</h2>
          <div class="breakdown">
            <Donut data={byCat} />
            <ul class="legend" role="list">
              {byCat.map((d) => (
                <li key={d.category}>
                  <span class="swatch" style={{ background: CATEGORY_COLORS[d.category] }} aria-hidden="true" />
                  <CategoryIcon category={d.category} size={20} />
                  <span class="legend-name">{d.category}</span>
                  <span class="legend-value">
                    {formatMoney(d.cents, currency)}
                    <span class="legend-pct"> ({Math.round((d.cents / total) * 100)} %)</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section class="group" aria-labelledby="r-list">
        <h2 id="r-list" class="group-header">
          <span>Dépenses du mois</span>
          <span class="group-total">{list.length}</span>
        </h2>
        {list.length === 0 ? (
          <p class="card muted">Aucune dépense ce mois-ci.</p>
        ) : (
          <ul class="list" role="list">
            {list.map((e) => (
              <ExpenseRow key={e.id} e={e} currency={currency} onOpen={onOpen} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
