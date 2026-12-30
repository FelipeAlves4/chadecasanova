import { useState } from 'react';
import { errorMessage } from '../../lib/errors';

/** Estado comum a toda gravação do painel: ocupado, erro e conclusão. */
export function useSave() {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function save(action: () => Promise<void>, onDone: () => void) {
    // Sem conexão, o Firestore guardaria a escrita e a tela esperaria para sempre.
    if (!navigator.onLine) {
      setFailure(errorMessage({ code: 'unavailable' }));
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      await action();
      onDone();
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return { busy, failure, save };
}
