import { openDB, type IDBPDatabase } from 'idb';
import type { Expense, MonthState } from './types';

let dbPromise: Promise<IDBPDatabase> | null = null;

function db() {
  if (!dbPromise) {
    dbPromise = openDB('moexpenses', 2, {
      upgrade(d, oldVersion) {
        if (oldVersion < 1) {
          const store = d.createObjectStore('expenses', { keyPath: 'id' });
          store.createIndex('date', 'date');
        }
        if (oldVersion < 2) d.createObjectStore('months', { keyPath: 'month' });
      },
    });
  }
  return dbPromise;
}

export async function getAllExpenses(): Promise<Expense[]> {
  const all = (await (await db()).getAll('expenses')) as Expense[];
  return all.sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

export async function putExpense(e: Expense) {
  await (await db()).put('expenses', e);
}

export async function deleteExpense(id: string) {
  await (await db()).delete('expenses', id);
}

export async function putMany(list: Expense[]) {
  const tx = (await db()).transaction('expenses', 'readwrite');
  await Promise.all([...list.map((e) => tx.store.put(e)), tx.done]);
}

export async function getAllMonthStates(): Promise<MonthState[]> {
  return (await (await db()).getAll('months')) as MonthState[];
}

export async function putMonthState(m: MonthState) {
  await (await db()).put('months', m);
}

export async function putManyMonthStates(list: MonthState[]) {
  const tx = (await db()).transaction('months', 'readwrite');
  await Promise.all([...list.map((m) => tx.store.put(m)), tx.done]);
}

/** Demande à Safari de ne pas effacer les données (surtout utile une fois l'app installée) */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
