import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { Expense, Settings } from './types';
import { deleteExpense, getAllExpenses, putExpense } from './db';
import { loadSettings, monthKey, saveSettings, todayISO } from './format';
import { IconGear, IconList, IconPie } from './icons';
import { ExpenseList } from './components/ExpenseList';
import { ExpenseForm } from './components/ExpenseForm';
import { Report } from './components/Report';
import { ExportDialog } from './components/ExportDialog';
import { SettingsView } from './components/SettingsView';

type Tab = 'list' | 'report' | 'settings';
type Editing = { expense: Expense | null } | null;

const TABS: { id: Tab; label: string; Icon: typeof IconList }[] = [
  { id: 'list', label: 'Dépenses', Icon: IconList },
  { id: 'report', label: 'Rapport', Icon: IconPie },
  { id: 'settings', label: 'Réglages', Icon: IconGear },
];

export function App() {
  const [tab, setTab] = useState<Tab>('list');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [exporting, setExporting] = useState(false);
  const [settings, setSettingsState] = useState<Settings>(loadSettings);
  const [month, setMonth] = useState(monthKey(todayISO()));
  const [announcement, setAnnouncement] = useState('');
  const [toast, setToast] = useState('');
  const mainRef = useRef<HTMLElement>(null);
  const toastTimer = useRef<number>(0);

  const reload = useCallback(async () => {
    setExpenses(await getAllExpenses());
    setLoaded(true);
  }, []);

  useEffect(() => {
    reload();
  }, []);

  const setSettings = (s: Settings) => {
    setSettingsState(s);
    saveSettings(s);
  };

  /** Annonce VoiceOver + petit bandeau visible */
  const announce = (msg: string, visible = false) => {
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(msg));
    if (visible) {
      setToast(msg);
      clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(''), 3000);
    }
  };

  const switchTab = (t: Tab) => {
    setTab(t);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => (mainRef.current?.querySelector('h1') as HTMLElement | null)?.focus());
  };

  const onSave = async (e: Expense) => {
    const isNew = !editing?.expense;
    await putExpense(e);
    await reload();
    setEditing(null);
    announce(isNew ? 'Dépense ajoutée.' : 'Dépense modifiée.', true);
  };

  const onDelete = async (e: Expense) => {
    await deleteExpense(e.id);
    await reload();
    setEditing(null);
    announce('Dépense supprimée.', true);
  };

  const monthExpenses = expenses.filter((e) => monthKey(e.date) === month);

  return (
    <div class="app">
      <a href="#main" class="skip-link">
        Aller au contenu
      </a>
      <main id="main" ref={mainRef} class="main" aria-busy={!loaded}>
        {tab === 'list' && (
          <ExpenseList
            expenses={expenses}
            currency={settings.currency}
            onAdd={() => setEditing({ expense: null })}
            onOpen={(e) => setEditing({ expense: e })}
          />
        )}
        {tab === 'report' && (
          <Report
            expenses={expenses}
            currency={settings.currency}
            month={month}
            setMonth={setMonth}
            onExport={() => setExporting(true)}
            onOpen={(e) => setEditing({ expense: e })}
          />
        )}
        {tab === 'settings' && (
          <SettingsView settings={settings} setSettings={setSettings} count={expenses.length} reload={reload} announce={announce} />
        )}
      </main>

      <nav class="tabbar" aria-label="Navigation principale">
        {TABS.map(({ id, label, Icon }) => (
          <button
            type="button"
            key={id}
            class={'tab' + (tab === id ? ' active' : '')}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => switchTab(id)}
          >
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {editing && (
        <ExpenseForm
          expense={editing.expense}
          currency={settings.currency}
          onSave={onSave}
          onDelete={onDelete}
          onClose={() => setEditing(null)}
          announce={announce}
        />
      )}
      {exporting && (
        <ExportDialog
          month={month}
          expenses={monthExpenses}
          settings={settings}
          setSettings={setSettings}
          onClose={() => setExporting(false)}
          announce={announce}
        />
      )}

      <div class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
      {toast && (
        <div class="toast" aria-hidden="true">
          {toast}
        </div>
      )}
    </div>
  );
}
