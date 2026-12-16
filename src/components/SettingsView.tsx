import { useEffect, useRef, useState } from 'preact/hooks';
import type { Settings } from '../types';
import { CURRENCIES } from '../format';
import { createBackup, restoreBackup } from '../backup';
import { shareOrDownload } from '../exporter';
import { preloadOCR } from '../ocr';
import { requestPersistence } from '../db';
import { IconShare } from '../icons';

interface Props {
  settings: Settings;
  setSettings: (s: Settings) => void;
  count: number;
  reload: () => Promise<void>;
  announce: (m: string) => void;
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export function SettingsView({ settings, setSettings, count, reload, announce }: Props) {
  const [backupStatus, setBackupStatus] = useState('');
  const [ocrReady, setOcrReady] = useState(localStorage.getItem('moexpenses.ocrReady') === '1');
  const [ocrStatus, setOcrStatus] = useState('');
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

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

  const doBackup = async () => {
    setBackupStatus('Préparation de la sauvegarde…');
    try {
      const { blob, filename, count: n } = await createBackup();
      const res = await shareOrDownload(blob, filename);
      const msg =
        res === 'cancelled'
          ? 'Sauvegarde annulée.'
          : `Sauvegarde créée : ${n} dépense${n > 1 ? 's' : ''}. Range le fichier dans Fichiers ou iCloud Drive.`;
      setBackupStatus(msg);
      announce(msg);
      if (res !== 'cancelled') localStorage.setItem('moexpenses.lastBackup', new Date().toISOString());
    } catch (e) {
      console.error(e);
      setBackupStatus('La sauvegarde a échoué.');
    }
  };

  const doRestore = async (file?: File) => {
    if (!file) return;
    if (!confirm('Restaurer cette sauvegarde ? Les dépenses du fichier seront ajoutées, et celles déjà présentes seront mises à jour.')) return;
    setBackupStatus('Restauration…');
    try {
      const n = await restoreBackup(file);
      await reload();
      const msg = `${n} dépense${n > 1 ? 's' : ''} restaurée${n > 1 ? 's' : ''}.`;
      setBackupStatus(msg);
      announce(msg);
    } catch (e) {
      setBackupStatus((e as Error).message || 'La restauration a échoué.');
    }
  };

  const prepareOCR = async () => {
    setOcrStatus('Téléchargement du moteur de scan (environ 5 Mo)…');
    try {
      await preloadOCR();
      setOcrReady(true);
      setOcrStatus('Le scan de reçus fonctionne maintenant hors ligne.');
      announce('Le scan de reçus fonctionne maintenant hors ligne.');
    } catch {
      setOcrStatus('Téléchargement impossible. Vérifie ta connexion et réessaie.');
    }
  };

  const lastBackup = localStorage.getItem('moexpenses.lastBackup');

  return (
    <>
      <header class="page-header">
        <h1>Réglages</h1>
      </header>

      {!isStandalone() && (
        <section class="card notice" aria-labelledby="s-install">
          <h2 id="s-install" class="card-title">Installer l'app sur l'iPhone</h2>
          <ol class="steps">
            <li>Ouvre cette page dans Safari.</li>
            <li>
              Touche le bouton Partager <IconShare size={18} />.
            </li>
            <li>Choisis « Sur l'écran d'accueil », puis « Ajouter ».</li>
          </ol>
          <p class="hint">Une fois installée, MoExpenses s'ouvre en plein écran et fonctionne sans connexion.</p>
        </section>
      )}

      <section class="card" aria-labelledby="s-me">
        <h2 id="s-me" class="card-title">Mes informations (pour l'export)</h2>
        {field('employeeName', 'Votre nom', 's-name', 'name')}
        {field('approverName', "Nom de l'approbateur (optionnel)", 's-appr-name')}
        {field('approverTitle', "Titre de l'approbateur (optionnel)", 's-appr-title')}
      </section>

      <section class="card" aria-labelledby="s-cur">
        <h2 id="s-cur" class="card-title">Devise</h2>
        <div class="field">
          <label for="s-currency">Devise des montants</label>
          <select id="s-currency" value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.currentTarget.value })}>
            {CURRENCIES.map((c) => (
              <option value={c.code} key={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section class="card" aria-labelledby="s-backup">
        <h2 id="s-backup" class="card-title">Sauvegarde</h2>
        <p class="hint">
          Tes {count} dépense{count > 1 ? 's sont' : ' est'} enregistrée{count > 1 ? 's' : ''} uniquement sur ce téléphone. Fais une
          sauvegarde de temps en temps (photos des reçus comprises).
          {lastBackup ? ` Dernière sauvegarde : ${new Date(lastBackup).toLocaleDateString('fr-FR')}.` : ' Aucune sauvegarde pour le moment.'}
        </p>
        <div class="btn-stack">
          <button type="button" class="btn primary" onClick={doBackup} disabled={count === 0}>
            Créer une sauvegarde
          </button>
          <button type="button" class="btn" onClick={() => fileRef.current?.click()}>
            Restaurer une sauvegarde
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          class="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            doRestore(e.currentTarget.files?.[0]);
            e.currentTarget.value = '';
          }}
        />
        <p class="status" role="status" aria-live="polite">
          {backupStatus}
        </p>
      </section>

      <section class="card" aria-labelledby="s-offline">
        <h2 id="s-offline" class="card-title">Hors ligne</h2>
        <p class="hint">
          {ocrReady ? 'Le scan de reçus est prêt à fonctionner sans connexion.' : "Le moteur de scan n'est pas encore téléchargé."}
          {persisted === true && ' Stockage protégé : Safari ne supprimera pas tes données.'}
        </p>
        {!ocrReady && (
          <button type="button" class="btn" onClick={prepareOCR}>
            Préparer le scan hors ligne
          </button>
        )}
        {persisted === false && (
          <button
            type="button"
            class="btn"
            onClick={async () => {
              const ok = await requestPersistence();
              setPersisted(ok);
              announce(ok ? 'Stockage protégé.' : 'Safari a refusé. Installe l’app sur l’écran d’accueil puis réessaie.');
            }}
          >
            Protéger mes données
          </button>
        )}
        <p class="status" role="status" aria-live="polite">
          {ocrStatus}
        </p>
      </section>

      <p class="footer-note">MoExpenses · version {__APP_VERSION__}</p>
    </>
  );
}
