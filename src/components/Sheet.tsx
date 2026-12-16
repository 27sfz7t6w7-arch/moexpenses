import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

interface Props {
  title: string;
  onClose: () => void;
  /** Bouton à gauche (ex. Annuler) */
  leading?: ComponentChildren;
  /** Bouton à droite (ex. Enregistrer) */
  trailing?: ComponentChildren;
  children: ComponentChildren;
  wide?: boolean;
}

let counter = 0;

/** Feuille modale accessible basée sur <dialog> (piège de focus, touche Échap, VoiceOver). */
export function Sheet({ title, onClose, leading, trailing, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const idRef = useRef(`sheet-title-${++counter}`);

  useEffect(() => {
    const dlg = ref.current!;
    const opener = document.activeElement as HTMLElement | null;
    if (!dlg.open) dlg.showModal();
    // Place le focus sur le titre pour que VoiceOver annonce la feuille
    (dlg.querySelector('h2') as HTMLElement | null)?.focus();
    const onCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    dlg.addEventListener('cancel', onCancel);
    document.documentElement.classList.add('modal-open');
    return () => {
      dlg.removeEventListener('cancel', onCancel);
      if (dlg.open) dlg.close();
      if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('modal-open');
      opener?.focus?.();
    };
  }, []);

  return (
    <dialog ref={ref} class="sheet" aria-labelledby={idRef.current}>
      <header class="sheet-bar">
        <div class="sheet-bar-side">{leading}</div>
        <h2 id={idRef.current} class="sheet-title" tabIndex={-1}>
          {title}
        </h2>
        <div class="sheet-bar-side end">{trailing}</div>
      </header>
      <div class="sheet-body">{children}</div>
    </dialog>
  );
}
