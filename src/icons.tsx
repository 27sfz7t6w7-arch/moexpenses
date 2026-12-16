import type { Category } from './types';

type P = { size?: number; class?: string };

const base = (size = 24, cls = '') => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round' as const,
  'stroke-linejoin': 'round' as const,
  'aria-hidden': 'true' as const,
  focusable: 'false' as const,
  class: 'icon ' + cls,
});

export const IconList = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" fill="currentColor" /><circle cx="4.5" cy="12" r="1" fill="currentColor" /><circle cx="4.5" cy="18" r="1" fill="currentColor" /></svg>
);
export const IconPie = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M12 3a9 9 0 1 0 9 9h-9z" /><path d="M15 3.5A9 9 0 0 1 20.5 9H15z" /></svg>
);
export const IconGear = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
);
export const IconPlus = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconCar = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M5 17H3v-5l2-5h14l2 5v5h-2" /><path d="M3 12h18" /><circle cx="7.5" cy="17" r="2" /><circle cx="16.5" cy="17" r="2" /><path d="M9.5 17h5" /></svg>
);
export const IconFork = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M7 3v7a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3M9 12v9M17 21V3c-2 1-3 4-3 7v3h3" /></svg>
);
export const IconDots = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><circle cx="12" cy="12" r="9" /><circle cx="8" cy="12" r="0.8" fill="currentColor" /><circle cx="12" cy="12" r="0.8" fill="currentColor" /><circle cx="16" cy="12" r="0.8" fill="currentColor" /></svg>
);
export const IconCamera = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.5" /></svg>
);
export const IconPhoto = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m21 16-5-5-9 9" /></svg>
);
export const IconChevronLeft = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="m15 18-6-6 6-6" /></svg>
);
export const IconChevronRight = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="m9 18 6-6-6-6" /></svg>
);
export const IconShare = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M12 3v12M8 7l4-4 4 4" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
);
export const IconTrash = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);
export const IconReceipt = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" /><path d="M9 8h6M9 12h6M9 16h3" /></svg>
);

export const IconClock = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
export const IconSend = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><path d="M21 3 10 14" /><path d="m21 3-7 18-4-7-7-4z" /></svg>
);
export const IconCheck = ({ size, class: c }: P) => (
  <svg {...base(size, c)}><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></svg>
);

export function CategoryIcon({ category, size }: { category: Category; size?: number }) {
  if (category === 'Transport') return <IconCar size={size} />;
  if (category === 'Repas') return <IconFork size={size} />;
  return <IconDots size={size} />;
}
