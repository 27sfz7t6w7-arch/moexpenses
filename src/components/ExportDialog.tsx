import { useState } from 'preact/hooks';
import type { Expense, Settings } from '../types';
import { formatMoney, monthLabel } from '../format';
import { fileBaseName, generateCSV, generatePDF, shareOrDownload } from '../exporter';
import { Sheet } from './Sheet';

interface Props {
  month: string;
  expenses: Expense[];
  settings: Settings;
  setSettings: (s: Settings) => void;
  onClose: () => void;
  announce: (m: string) => void;
}

export function ExportDialog({ month, expenses, settings, setSettings, onClose, announce }: Props) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const total = expenses.reduce((a, e) => a + e.amountCents, 0);

  const run = async (kind: 'pdf' | 'csv') => {
    setBusy(true);
    setStatus(kind === 'pdf' ? 'Création du PDF…' : 'Création du fichier CSV…');
    try {
      const blob = kind === 'pdf' ? await generatePDF(month, expenses, settings) : generateCSV(month, expenses, settings);
      const res = await shareOrDownload(blob, `${fileBaseName(month)}.${kind}`);
      const msg =
        res === 'shared' ? 'Fichier partagé.' : res === 'downloaded' ? 'Fichier téléchargé.' : 'Partage annulé.';
      setStatus(msg);
      announce(msg);
    } catch (e) {
      console.error(e);
      setStatus("L'export a échoué. Réessaie.");
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof Settings, label: string, id: string, autoComplete = 'off') => (
    <div class="field">
      <label for={id}>{label}</label>
      <input
        id={id}
        type="text"
        autoComplete={autoComplete}
        value={settings[key]}
        onInput={(e) => setSettings({ ...settings, [key]: e.currentTarget.value })}
      />
    </div>
  );

  return (
    <Sheet
      title="Export"
      onClose={onClose}
      trailing={<button type="button" class="bar-btn strong" onClick={onClose}>Fermer</button>}
    >
      <div class="form">
        <p class="summary">
          {monthLabel(month)} : {expenses.length} dépense{expenses.length > 1 ? 's' : ''}, {formatMoney(total, settings.currency)}
        </p>
        <section class="card" aria-labelledby="x-me">
          <h3 id="x-me" class="card-title">Vos informations</h3>
          {field('employeeName', 'Votre nom', 'x-name', 'name')}
        </section>
        <section class="card" aria-labelledby="x-appr">
          <h3 id="x-appr" class="card-title">Approbateur (optionnel)</h3>
          {field('approverName', "Nom de l'approbateur", 'x-appr-name')}
          {field('approverTitle', 'Titre (ex : Directeur Général)', 'x-appr-title')}
        </section>
        <div class="btn-stack">
          <button type="button" class="btn primary" disabled={busy} onClick={() => run('pdf')}>
            Exporter en PDF
          </button>
          <button type="button" class="btn" disabled={busy} onClick={() => run('csv')}>
            Exporter en CSV (Excel)
          </button>
        </div>
        <p class="status" role="status" aria-live="polite">
          {busy && <span class="spinner" aria-hidden="true" />}
          {status}
        </p>
      </div>
    </Sheet>
  );
}
