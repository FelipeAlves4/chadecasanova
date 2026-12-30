import { doc, onSnapshot, serverTimestamp, setDoc, type Firestore, type Unsubscribe } from 'firebase/firestore';
import { eventDocSchema, type EventSettings } from '../lib/schemas';
import type { Live } from './gifts';

/** Usado até a anfitriã salvar as informações pela primeira vez. */
export const DEFAULT_EVENT: EventSettings = {
  hosts: '',
  title: 'Chá de casa nova',
  message: 'Que bom ter você aqui. Escolha um presente da lista, deixe seu nome e pronto.',
  date: null,
  coverImageUrl: null,
};

export function watchEvent(
  db: Firestore,
  next: (live: Live<EventSettings>) => void,
  error: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'event'),
    { includeMetadataChanges: true },
    (snapshot) => {
      const parsed = eventDocSchema.safeParse(snapshot.data());
      next({ data: parsed.success ? parsed.data : DEFAULT_EVENT, fromCache: snapshot.metadata.fromCache });
    },
    error,
  );
}

export async function saveEvent(db: Firestore, input: EventSettings): Promise<void> {
  await setDoc(doc(db, 'settings', 'event'), { ...input, updatedAt: serverTimestamp() });
}
