import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface DialogProps {
  title: string;
  onClose: () => void;
  /** Impede fechar no meio de uma gravação. */
  locked?: boolean;
  wide?: boolean;
  children: ReactNode;
}

/** <dialog> nativo: prende o foco, fecha com Esc e devolve o foco ao sair. */
export function Dialog({ title, onClose, locked = false, wide = false, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!locked) onClose();
      }}
      onClose={() => {
        // O navegador pode forçar o fechamento (Esc repetido); mantém o estado igual ao da tela.
        if (ref.current && !ref.current.open) onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !locked) onClose();
      }}
      className={`animate-surgir text-tinta bg-branco m-auto max-h-[min(92dvh,52rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl p-0 backdrop:bg-tinta/55 ${wide ? 'max-w-xl' : 'max-w-md'}`}
    >
      <div className="p-6 sm:p-8">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-2xl leading-tight [overflow-wrap:anywhere]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={locked}
            aria-label="Fechar"
            className="hover:bg-salvia-100 -mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-lg disabled:opacity-40"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
