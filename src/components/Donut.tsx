import type { Category } from '../types';

export const CATEGORY_COLORS: Record<Category, string> = {
  Transport: 'var(--red)',
  Repas: 'var(--charcoal-chart)',
  Divers: 'var(--grey-chart)',
};

/** Graphique décoratif : les mêmes chiffres sont donnés en texte juste en dessous. */
export function Donut({ data }: { data: { category: Category; cents: number }[] }) {
  const total = data.reduce((a, d) => a + d.cents, 0);
  if (!total) return null;
  const r = 40;
  const C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg class="donut" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--separator)" stroke-width="16" />
      {data.map((d) => {
        const len = (d.cents / total) * C;
        const el = (
          <circle
            key={d.category}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={CATEGORY_COLORS[d.category]}
            stroke-width="16"
            stroke-dasharray={`${len} ${C - len}`}
            stroke-dashoffset={-offset}
            transform="rotate(-90 50 50)"
          />
        );
        offset += len;
        return el;
      })}
    </svg>
  );
}
