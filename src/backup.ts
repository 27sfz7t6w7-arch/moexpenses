import { CATEGORIES, type Expense } from './types';
import { blobToDataURL, dataURLToBlob } from './image';
import { getAllExpenses, putMany } from './db';
import { todayISO } from './format';

interface BackupFile {
  app: 'MoExpenses';
  version: 1;
  exportedAt: string;
  expenses: (Omit<Expense, 'receipt'> & { receipt: string | null })[];
}

export async function createBackup(): Promise<{ blob: Blob; filename: string; count: number }> {
  const all = await getAllExpenses();
  const expenses = await Promise.all(
    all.map(async (e) => ({ ...e, receipt: e.receipt ? await blobToDataURL(e.receipt) : null })),
  );
  const data: BackupFile = { app: 'MoExpenses', version: 1, exportedAt: new Date().toISOString(), expenses };
  return {
    blob: new Blob([JSON.stringify(data)], { type: 'application/json' }),
    filename: `MoExpenses-sauvegarde-${todayISO()}.json`,
    count: all.length,
  };
}

export async function restoreBackup(file: File): Promise<number> {
  let data: BackupFile;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error("Ce fichier n'est pas une sauvegarde MoExpenses valide.");
  }
  if (data?.app !== 'MoExpenses' || !Array.isArray(data.expenses)) {
    throw new Error("Ce fichier n'est pas une sauvegarde MoExpenses valide.");
  }
  const list: Expense[] = [];
  for (const e of data.expenses) {
    if (typeof e.id !== 'string' || typeof e.amountCents !== 'number' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) continue;
    list.push({
      id: e.id,
      amountCents: Math.round(e.amountCents),
      date: e.date,
      merchant: String(e.merchant ?? ''),
      projectCode: String(e.projectCode ?? ''),
      category: (CATEGORIES as readonly string[]).includes(e.category) ? e.category : 'Divers',
      note: String(e.note ?? ''),
      receipt: typeof e.receipt === 'string' && e.receipt.startsWith('data:image/') ? await dataURLToBlob(e.receipt) : null,
      createdAt: Number(e.createdAt) || Date.now(),
      updatedAt: Number(e.updatedAt) || Date.now(),
    });
  }
  await putMany(list);
  return list.length;
}
