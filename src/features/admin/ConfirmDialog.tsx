import type { ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { FormError } from '../../components/ui/Field';
import { useSave } from './useSave';

interface Props {
  title: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onDone: () => void;
  onClose: () => void;
  children: ReactNode;
}

export function ConfirmDialog({ title, confirmLabel, onConfirm, onDone, onClose, children }: Props) {
  const { busy, failure, save } = useSave();
  return (
    <Dialog title={title} onClose={onClose} locked={busy}>
      <p className="mb-6 text-lg [overflow-wrap:anywhere]">{children}</p>
      <FormError>{failure}</FormError>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Button variant="secondary" data-autofocus disabled={busy} onClick={onClose}>
          Voltar
        </Button>
        <Button variant="danger" busy={busy} onClick={() => save(onConfirm, onDone)}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
