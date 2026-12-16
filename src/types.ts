export const CATEGORIES = ['Transport', 'Repas', 'Divers'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Expense {
  id: string;
  /** Montant en centimes (entier) pour éviter les erreurs d'arrondi */
  amountCents: number;
  /** Date au format AAAA-MM-JJ (jour local) */
  date: string;
  merchant: string;
  projectCode: string;
  category: Category;
  note: string;
  receipt: Blob | null;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  employeeName: string;
  approverName: string;
  approverTitle: string;
  currency: string;
}

export const STATUSES = ['pending', 'deposited', 'reimbursed'] as const;
export type MonthStatus = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<MonthStatus, string> = {
  pending: 'Pending',
  deposited: 'Déposé',
  reimbursed: 'Remboursé',
};

export interface MonthState {
  /** "AAAA-MM" */
  month: string;
  status: MonthStatus;
  updatedAt: number;
  depositedAt?: number;
  reimbursedAt?: number;
}
