import type { Firestore, Unsubscribe } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../lib/errors';
import { firebase } from '../lib/firebase';
import type { EventSettings, Gift } from '../lib/schemas';
import { watchEvent } from '../services/event';
import { watchGifts, type Live } from '../services/gifts';

type Watch<T> = (db: Firestore, next: (live: Live<T>) => void, error: (error: unknown) => void) => Unsubscribe;

export interface LiveState<T> {
  /** undefined enquanto o servidor não respondeu nenhuma vez. */
  data: T | undefined;
  /** Mostrando a última versão conhecida, sem conexão com o servidor. */
  offline: boolean;
  error: string | null;
  retry: () => void;
}

function useLive<T>(watch: Watch<T>): LiveState<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Omit<LiveState<T>, 'retry'>>({ data: undefined, offline: false, error: null });

  useEffect(
    () =>
      watch(
        firebase().db,
        ({ data, fromCache }) =>
          setState((previous) => {
            if (!fromCache) return { data, offline: false, error: null };
            // Sem servidor, um resultado vazio não quer dizer "lista vazia".
            if (previous.data === undefined) {
              return navigator.onLine ? previous : { ...previous, offline: true, error: errorMessage({ code: 'unavailable' }) };
            }
            return { data, offline: true, error: null };
          }),
        (error) => setState((previous) => ({ ...previous, error: errorMessage(error) })),
      ),
    [watch, attempt],
  );

  // Se nada chegar em 12 segundos, avisa em vez de carregar para sempre.
  const waiting = state.data === undefined && state.error === null;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(
      () => setState((previous) => ({ ...previous, error: errorMessage({ code: 'unavailable' }) })),
      12_000,
    );
    return () => clearTimeout(timer);
  }, [waiting]);

  const retry = useCallback(() => {
    setState((previous) => ({ ...previous, error: null }));
    setAttempt((current) => current + 1);
  }, []);

  return { ...state, retry };
}

export const useGifts = () => useLive<Gift[]>(watchGifts);
export const useEvent = () => useLive<EventSettings>(watchEvent);
