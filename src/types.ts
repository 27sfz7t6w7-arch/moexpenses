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
