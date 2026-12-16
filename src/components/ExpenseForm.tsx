import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { CATEGORIES, type Category, type Expense } from '../types';
import { centsToInput, formatDayLong, formatMoney, parseAmount, todayISO, uuid } from '../format';
import { downscaleImage } from '../image';
import { recognizeReceipt } from '../ocr';
import { CategoryIcon, IconCamera, IconPhoto, IconTrash } from '../icons';
import { Sheet } from './Sheet';

interface Props {
  expense: Expense | null;
  currency: string;
  onSave: (e: Expense) => void;
  onDelete: (e: Expense) => void;
  onClose: () => void;
  announce: (msg: string) => void;
}

export function ExpenseForm({ expense, currency, onSave, onDelete, onClose, announce }: Props) {
  const [amount, setAmount] = useState(expense ? centsToInput(expense.amountCents) : '');
  const [date, setDate] = useState(expense?.date ?? todayISO());
  const [merchant, setMerchant] = useState(expense?.merchant ?? '');
  const [project, setProject] = useState(expense ? expense.projectCode.replace(/^PR/, '') : '');
  const [category, setCategory] = useState<Category>(expense?.category ?? 'Divers');
  const [note, setNote] = useState(expense?.note ?? '');
  const [receipt, setReceipt] = useState<Blob | null>(expense?.receipt ?? null);
  const [error, setError] = useState('');
  const [scanStatus, setScanStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const [ocrText, setOcrText] = useState('');

  const scanInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const receiptURL = useMemo(() => (receipt ? URL.createObjectURL(receipt) : null), [receipt]);
  useEffect(() => () => { if (receiptURL) URL.revokeObjectURL(receiptURL); }, [receiptURL]);

  const save = () => {
    const cents = parseAmount(amount);
    if (cents === null || cents <= 0) {
      setError('Saisis un montant valide, par exemple 12,50.');
      amountRef.current?.focus();
      return;
    }
    if (!date) {
      setError('Choisis une date.');
      return;
    }
    const now = Date.now();
    onSave({
      id: expense?.id ?? uuid(),
      amountCents: cents,
      date,
      merchant: merchant.trim(),
      projectCode: project ? `PR${project}` : '',
      category,
      note: note.trim(),
      receipt,
      createdAt: expense?.createdAt ?? now,
      updatedAt: now,
    });
  };

  const remove = () => {
    if (expense && confirm('Supprimer cette dépense ? Cette action est définitive.')) onDelete(expense);
  };

  const onPhotoPicked = async (file: File | undefined, withOCR: boolean) => {
    if (!file) return;
    setBusy(true);
    try {
      const img = await downscaleImage(file);
      setReceipt(img);
      if (!withOCR) {
        announce('Photo du reçu ajoutée.');
        return;
      }
      setScanStatus('Analyse du reçu…');
      const ocrImg = await downscaleImage(file, 2200, 0.92, true);
      const result = await recognizeReceipt(ocrImg, (p) => setScanStatus(`Analyse du reçu… ${Math.round(p * 100)} %`));
      setOcrText(result.text);
      const found: string[] = [];
      if (result.amountCents) {
        setAmount(centsToInput(result.amountCents));
        found.push(`montant ${formatMoney(result.amountCents, currency)}`);
      }
      if (result.date) {
        setDate(result.date);
        found.push(`date ${formatDayLong(result.date)}`);
      }
      if (result.amountCents && !result.date) found.push('date non trouvée, à saisir');
      const msg = found.length
        ? `Reçu analysé : ${found.join(', ')}. Vérifie les champs avant d'enregistrer.`
        : "Aucun montant ni date détecté. La photo est jointe, saisis les champs à la main.";
      setScanStatus(msg);
      announce(msg);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      const msg = navigator.onLine
        ? `L'analyse du reçu a échoué (${detail}). La photo est jointe, saisis les champs à la main.`
        : "Le scan n'est pas encore disponible hors ligne. Ouvre l'app une fois connecté pour le préparer.";
      setScanStatus(msg);
      announce(msg);
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      title={expense ? 'Modifier la dépense' : 'Nouvelle dépense'}
      onClose={onClose}
      leading={<button type="button" class="bar-btn" onClick={onClose}>Annuler</button>}
      trailing={<button type="button" class="bar-btn strong" onClick={save} disabled={busy}>Enregistrer</button>}
    >
      <form
        class="form"
        onSubmit={(ev) => {
          ev.preventDefault();
          save();
        }}
        noValidate
      >
        <div class="field amount-field">
          <label for="f-amount">Montant ({currency})</label>
          <input
            ref={amountRef}
            id="f-amount"
            class="amount-input"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={amount}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? 'f-error' : undefined}
            onInput={(e) => {
              setAmount(e.currentTarget.value);
              setError('');
            }}
          />
          {error && (
            <p id="f-error" class="error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div class="card">
          <div class="field">
            <label for="f-date">Date</label>
            <input id="f-date" type="date" value={date} required onInput={(e) => setDate(e.currentTarget.value)} />
          </div>
          <div class="field">
            <label for="f-merchant">Client / Partenaire</label>
            <input
              id="f-merchant"
              type="text"
              autoComplete="organization"
              value={merchant}
              onInput={(e) => setMerchant(e.currentTarget.value)}
            />
          </div>
          <div class="field">
            <label for="f-project">Projet</label>
            <div class="prefixed">
              <span class="prefix" aria-hidden="true">PR</span>
              <input
                id="f-project"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="0000"
                aria-describedby="f-project-hint"
                value={project}
                onInput={(e) => {
                  const v = e.currentTarget.value.replace(/\D/g, '');
                  e.currentTarget.value = v;
                  setProject(v);
                }}
              />
            </div>
            <p id="f-project-hint" class="hint">Chiffres uniquement, le préfixe PR est ajouté automatiquement.</p>
          </div>
        </div>

        <fieldset class="card segmented">
          <legend>Catégorie</legend>
          <div class="segments">
            {CATEGORIES.map((c) => (
              <label class={'segment' + (category === c ? ' selected' : '')} key={c}>
                <input
                  type="radio"
                  name="category"
                  value={c}
                  checked={category === c}
                  onChange={() => setCategory(c)}
                />
                <CategoryIcon category={c} />
                <span>{c}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div class="card">
          <div class="field">
            <label for="f-note">Note</label>
            <textarea id="f-note" rows={3} value={note} onInput={(e) => setNote(e.currentTarget.value)} />
          </div>
        </div>

        <section class="card" aria-labelledby="f-receipt-title">
          <h3 id="f-receipt-title" class="card-title">Reçu</h3>
          <div class="btn-stack">
            <button type="button" class="btn primary" disabled={busy} onClick={() => scanInput.current?.click()}>
              <IconCamera />
              <span>Scanner un reçu (appareil photo)</span>
            </button>
            <button type="button" class="btn" disabled={busy} onClick={() => photoInput.current?.click()}>
              <IconPhoto />
              <span>Scanner depuis mes photos</span>
            </button>
          </div>
          <input
            ref={scanInput}
            type="file"
            accept="image/*"
            capture="environment"
            class="visually-hidden"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              onPhotoPicked(e.currentTarget.files?.[0], true);
              e.currentTarget.value = '';
            }}
          />
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            class="visually-hidden"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              onPhotoPicked(e.currentTarget.files?.[0], true);
              e.currentTarget.value = '';
            }}
          />
          <p class="status" role="status" aria-live="polite">
            {busy && <span class="spinner" aria-hidden="true" />}
            {scanStatus}
          </p>
          {ocrText && (
            <details class="ocr-text">
              <summary>Voir le texte lu par le scan</summary>
              <pre>{ocrText}</pre>
            </details>
          )}
          {receiptURL && (
            <div class="receipt-preview">
              <button type="button" class="receipt-thumb" onClick={() => setShowPhoto(true)} aria-label="Agrandir la photo du reçu">
                <img src={receiptURL} alt="" />
              </button>
              <button
                type="button"
                class="btn subtle"
                onClick={() => {
                  setReceipt(null);
                  setScanStatus('');
                  setOcrText('');
                  announce('Photo du reçu retirée.');
                }}
              >
                Retirer la photo
              </button>
            </div>
          )}
        </section>

        {expense && (
          <button type="button" class="btn danger" onClick={remove}>
            <IconTrash />
            <span>Supprimer la dépense</span>
          </button>
        )}

        <button type="submit" class="visually-hidden" tabIndex={-1} aria-hidden="true">
          Enregistrer
        </button>
      </form>

      {showPhoto && receiptURL && (
        <Sheet
          title="Photo du reçu"
          onClose={() => setShowPhoto(false)}
          trailing={<button type="button" class="bar-btn strong" onClick={() => setShowPhoto(false)}>Fermer</button>}
        >
          <img class="receipt-full" src={receiptURL} alt={`Reçu${merchant ? ' ' + merchant : ''}`} />
        </Sheet>
      )}
    </Sheet>
  );
}
