import { STATUSES, STATUS_LABELS, type MonthStatus } from '../types';
import { formatMoney, monthLabel } from '../format';
import type { MonthSummary } from '../months';
import { IconCheck, IconChevronRight, IconClock, IconSend } from '../icons';
import { Sheet } from './Sheet';

export function StatusIcon({ status, size }: { status: MonthStatus; size?: number }) {
  if (status === 'deposited') return <IconSend size={size} />;
  if (status === 'reimbursed') return <IconCheck size={size} />;
  return <IconClock size={size} />;
}

export function StatusBadge({ status }: { status: MonthStatus }) {
  return (
    <span class={`badge badge-${status}`}>
      <StatusIcon status={status} size={14} />
      {STATUS_LABELS[status]}
    </span>
  );
}

const sum = (list: MonthSummary[]) => list.reduce((a, m) => a + m.totalCents, 0);

/** En haut de l'écran Dépenses : total en attente de remboursement et une tuile par statut. */
export function StatusSummary({
  months,
  currency,
  onPick,
}: {
  months: MonthSummary[];
  currency: string;
  onPick: (s: MonthStatus) => void;
}) {
  if (!months.length) return null;
  const by = (s: MonthStatus) => months.filter((m) => m.status === s);
  const waiting = sum(by('pending')) + sum(by('deposited'));
  return (
    <section class="card summary-card" aria-labelledby="sum-title">
      <h2 id="sum-title" class="card-title">En attente de remboursement</h2>
      <p class="big-total">{formatMoney(waiting, currency)}</p>
      <ul class="status-tiles" role="list">
        {STATUSES.map((s) => {
          const list = by(s);
          const total = sum(list);
          const n = list.length;
          return (
            <li key={s}>
              <button
                type="button"
                class={`status-tile tile-${s}`}
                onClick={() => onPick(s)}
                aria-label={`${STATUS_LABELS[s]} : ${formatMoney(total, currency)}, ${n} mois. Voir les mois`}
              >
                <span class="tile-icon">
                  <StatusIcon status={s} />
                </span>
                <span class="tile-main">
                  <span class="tile-head">{STATUS_LABELS[s]}</span>
                  <span class="tile-count">{n} mois</span>
                </span>
                <span class="tile-total">{formatMoney(total, currency)}</span>
                <IconChevronRight size={18} class="row-chevron" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Liste des mois d'un statut ; un toucher ouvre le détail du mois. */
export function StatusMonthsSheet({
  status,
  months,
  currency,
  onOpenMonth,
  onClose,
}: {
  status: MonthStatus;
  months: MonthSummary[];
  currency: string;
  onOpenMonth: (m: string) => void;
  onClose: () => void;
}) {
  const list = months.filter((m) => m.status === status);
  const total = sum(list);
  return (
    <Sheet
      title={STATUS_LABELS[status]}
      onClose={onClose}
      trailing={<button type="button" class="bar-btn strong" onClick={onClose}>Fermer</button>}
    >
      <p class="summary">
        {list.length} mois · {formatMoney(total, currency)}
      </p>
      {list.length === 0 ? (
        <p class="card muted">Aucun mois dans cet état.</p>
      ) : (
        <ul class="list" role="list">
          {list.map((m) => (
            <li key={m.month}>
              <button
                type="button"
                class="row"
                onClick={() => onOpenMonth(m.month)}
                aria-label={`${monthLabel(m.month)}, ${formatMoney(m.totalCents, currency)}, ${m.count} dépense${m.count > 1 ? 's' : ''}. Voir le détail`}
              >
                <span class={`row-icon status-${m.status}`} aria-hidden="true">
                  <StatusIcon status={m.status} />
                </span>
                <span class="row-main">
                  <span class="row-title">{monthLabel(m.month)}</span>
                  <span class="row-sub">
                    {m.count} dépense{m.count > 1 ? 's' : ''}
                    {statusDate(m)}
                  </span>
                </span>
                <span class="row-amount">{formatMoney(m.totalCents, currency)}</span>
                <IconChevronRight size={18} class="row-chevron" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

function statusDate(m: MonthSummary) {
  const d = m.status === 'deposited' ? m.state?.depositedAt : m.status === 'reimbursed' ? m.state?.reimbursedAt : undefined;
  if (!d) return '';
  const verb = m.status === 'deposited' ? 'déposé le' : 'remboursé le';
  return ` · ${verb} ${new Date(d).toLocaleDateString('fr-FR')}`;
}

/** Dans le rapport du mois : changement manuel du statut. */
export function MonthStatusControl({
  status,
  depositedAt,
  reimbursedAt,
  onChange,
}: {
  status: MonthStatus;
  depositedAt?: number;
  reimbursedAt?: number;
  onChange: (s: MonthStatus) => void;
}) {
  const next: MonthStatus | null = status === 'pending' ? 'deposited' : status === 'deposited' ? 'reimbursed' : null;
  const fmt = (t?: number) => (t ? new Date(t).toLocaleDateString('fr-FR') : null);
  return (
    <section class="card" aria-labelledby="st-title">
      <h2 id="st-title" class="card-title">Statut du mois</h2>
      <fieldset class="stepper">
        <legend class="visually-hidden">Statut du mois</legend>
        {STATUSES.map((s, i) => (
          <label class={`step step-${s}` + (status === s ? ' selected' : '') + (STATUSES.indexOf(status) > i ? ' done' : '')} key={s}>
            <input type="radio" name="month-status" value={s} checked={status === s} onChange={() => onChange(s)} />
            <StatusIcon status={s} size={20} />
            <span>{STATUS_LABELS[s]}</span>
          </label>
        ))}
      </fieldset>
      {(fmt(depositedAt) || fmt(reimbursedAt)) && (
        <p class="hint">
          {fmt(depositedAt) && status !== 'pending' && `Déposé le ${fmt(depositedAt)}. `}
          {fmt(reimbursedAt) && status === 'reimbursed' && `Remboursé le ${fmt(reimbursedAt)}.`}
        </p>
      )}
      {next && (
        <button type="button" class="btn primary step-next" onClick={() => onChange(next)}>
          <StatusIcon status={next} />
          <span>Marquer comme {STATUS_LABELS[next].toLowerCase()}</span>
        </button>
      )}
    </section>
  );
}
