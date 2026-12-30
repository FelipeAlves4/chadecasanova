import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { errorCode } from '../lib/errors';
import { giftDocSchema, guestNameSchema, type Gift, type GiftInput } from '../lib/schemas';

/** Outra pessoa chegou primeiro. */
export class AlreadyReservedError extends Error {
  readonly reservedBy: string;
  constructor(reservedBy: string) {
    super('Presente já reservado');
    this.name = 'AlreadyReservedError';
    this.reservedBy = reservedBy;
  }
}

/** A anfitriã excluiu o presente enquanto o convidado escolhia. */
export class GiftRemovedError extends Error {
  constructor() {
    super('Presente removido');
    this.name = 'GiftRemovedError';
  }
}

export interface Live<T> {
  data: T;
  /** Verdadeiro quando ainda não houve resposta do servidor. */
  fromCache: boolean;
}

export function watchGifts(
  db: Firestore,
  next: (live: Live<Gift[]>) => void,
  error: (error: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'gifts'), orderBy('order')),
    { includeMetadataChanges: true },
    (snapshot) => {
      const data = snapshot.docs.flatMap((item) => {
        const parsed = giftDocSchema.safeParse(item.data());
        if (parsed.success) return [{ id: item.id, ...parsed.data }];
        console.warn(`Presente ${item.id} ignorado: formato inesperado`, parsed.error.issues);
        return [];
      });
      next({ data, fromCache: snapshot.metadata.fromCache });
    },
    error,
  );
}

/**
 * Reserva atômica. A transação confere se o presente continua livre no momento
 * da gravação e as regras do Firestore repetem a checagem no servidor.
 */
export async function reserveGift(db: Firestore, giftId: string, rawName: string): Promise<string> {
  const name = guestNameSchema.parse(rawName);
  const ref = doc(db, 'gifts', giftId);
  try {
    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(ref);
      if (!snapshot.exists()) throw new GiftRemovedError();
      const current: unknown = snapshot.get('reservedBy');
      if (typeof current === 'string') throw new AlreadyReservedError(current);
      transaction.update(ref, {
        reservedBy: name,
        reservedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    // Em uma disputa, as regras podem recusar antes de a transação tentar de novo.
    if (errorCode(error) === 'permission-denied') {
      // Leitura direta no servidor, sem depender do canal de tempo real.
      const snapshot = await runTransaction(db, (transaction) => transaction.get(ref));
      if (!snapshot.exists()) throw new GiftRemovedError();
      const current: unknown = snapshot.get('reservedBy');
      if (typeof current === 'string') throw new AlreadyReservedError(current);
    }
    throw error;
  }
  return name;
}

export async function createGifts(db: Firestore, inputs: GiftInput[], firstOrder: number): Promise<void> {
  const batch = writeBatch(db);
  inputs.forEach((input, index) => {
    batch.set(doc(collection(db, 'gifts')), {
      ...input,
      reservedBy: null,
      reservedAt: null,
      order: firstOrder + index,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

/** Grava só os campos do formulário; uma reserva feita ao mesmo tempo é preservada. */
export async function updateGift(db: Firestore, giftId: string, input: GiftInput): Promise<void> {
  await updateDoc(doc(db, 'gifts', giftId), { ...input, updatedAt: serverTimestamp() });
}

export async function cancelReservation(db: Firestore, giftId: string): Promise<void> {
  await updateDoc(doc(db, 'gifts', giftId), {
    reservedBy: null,
    reservedAt: null,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteGift(db: Firestore, giftId: string): Promise<void> {
  await deleteDoc(doc(db, 'gifts', giftId));
}

export async function renameCategory(db: Firestore, giftIds: string[], category: string): Promise<void> {
  const batch = writeBatch(db);
  for (const id of giftIds) {
    batch.update(doc(db, 'gifts', id), { category, updatedAt: serverTimestamp() });
  }
  await batch.commit();
}
