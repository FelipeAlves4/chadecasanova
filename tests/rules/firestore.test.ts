import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  addDoc, collection, deleteField, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc, type Firestore,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { GiftInput } from '../../src/lib/schemas';
import { isAdmin } from '../../src/services/admin';
import { DEFAULT_EVENT, saveEvent, watchEvent } from '../../src/services/event';
import {
  AlreadyReservedError, cancelReservation, createGifts, deleteGift, GiftRemovedError, renameCategory, reserveGift, updateGift, watchGifts,
} from '../../src/services/gifts';

let env: RulesTestEnvironment;
// O contexto devolve a API antiga, aceita pelas funções modulares.
const asDb = (db: unknown) => db as Firestore;
const guest = () => asDb(env.unauthenticatedContext().firestore());
const admin = () => asDb(env.authenticatedContext('admin').firestore());
const outsider = () => asDb(env.authenticatedContext('intruso').firestore());

const input: GiftInput = { name: 'Cafeteira', category: 'Cozinha', description: '', imageUrl: null, purchaseUrl: null };
const stored = { ...input, reservedBy: null, reservedAt: null, order: 1, createdAt: Timestamp.now(), updatedAt: Timestamp.now() };
const reservation = (reservedBy: unknown) => ({ reservedBy, reservedAt: serverTimestamp(), updatedAt: serverTimestamp() });

async function read(path: string) {
  let data: Record<string, unknown> | undefined;
  await env.withSecurityRulesDisabled(async (context) => {
    data = (await getDoc(doc(asDb(context.firestore()), path))).data();
  });
  return data;
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-cha',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = asDb(context.firestore());
    await Promise.all([
      setDoc(doc(db, 'gifts/livre'), stored),
      setDoc(doc(db, 'gifts/reservado'), { ...stored, reservedBy: 'Ana', reservedAt: Timestamp.now() }),
      setDoc(doc(db, 'settings/event'), { ...DEFAULT_EVENT, hosts: 'Marina', updatedAt: Timestamp.now() }),
      setDoc(doc(db, 'admins/admin'), { email: 'a@example.com' }),
    ]);
  });
});

describe('reserva pelo convidado', () => {
  it('reserva um presente disponível', async () => {
    await expect(reserveGift(guest(), 'livre', '  Beto   Lima ')).resolves.toBe('Beto Lima');
    expect(await read('gifts/livre')).toMatchObject({ reservedBy: 'Beto Lima', reservedAt: expect.any(Timestamp) });
  });

  it('permite vários presentes para a mesma pessoa', async () => {
    await createGifts(admin(), [input], 5);
    const { docs } = await getDocs(collection(guest(), 'gifts'));
    const free = docs.filter((item) => item.get('reservedBy') === null);
    expect(free).toHaveLength(2);
    for (const item of free) await reserveGift(guest(), item.id, 'Beto');
  });

  it('recusa reserva duplicada e informa quem reservou', async () => {
    await expect(reserveGift(guest(), 'reservado', 'Beto')).rejects.toMatchObject({ name: 'AlreadyReservedError', reservedBy: 'Ana' });
    expect(await read('gifts/reservado')).toMatchObject({ reservedBy: 'Ana' });
  });

  it('avisa quando o presente foi excluído', async () => {
    await expect(reserveGift(guest(), 'nao-existe', 'Beto')).rejects.toBeInstanceOf(GiftRemovedError);
  });

  it('com 8 pessoas ao mesmo tempo, só uma consegue', async () => {
    const people = Array.from({ length: 8 }, (_, index) => `Convidado ${index + 1}`);
    const results = await Promise.allSettled(people.map((name) => reserveGift(guest(), 'livre', name)));
    const winners = results.filter((result) => result.status === 'fulfilled');
    expect(winners).toHaveLength(1);
    for (const result of results) {
      if (result.status === 'rejected') expect(result.reason).toBeInstanceOf(AlreadyReservedError);
    }
    expect((await read('gifts/livre'))?.reservedBy).toBe(winners[0]?.value);
  });
});

describe('regras contra quem ignora o site', () => {
  it.each([
    ['vazio', ''], ['só espaços', '   '], ['com espaço na ponta', ' Ana'], ['de uma letra', 'A'],
    ['longo demais', 'x'.repeat(61)], ['com quebra de linha', 'Ana\nMaria'], ['que não é texto', 42], ['nulo', null],
  ])('recusa nome %s', async (_label, name) => {
    await assertFails(updateDoc(doc(guest(), 'gifts/livre'), reservation(name)));
  });
  it('aceita nome no limite', () => assertSucceeds(updateDoc(doc(guest(), 'gifts/livre'), reservation('x'.repeat(60)))));

  it('não deixa sobrescrever nem cancelar reserva', async () => {
    await assertFails(updateDoc(doc(guest(), 'gifts/reservado'), reservation('Beto')));
    await assertFails(cancelReservation(guest(), 'reservado'));
    await assertFails(updateDoc(doc(guest(), 'gifts/reservado'), { reservedBy: deleteField() }));
  });
  it.each([
    ['nome', { name: 'Outro' }], ['imagem', { imageUrl: 'https://x.com/a.jpg' }], ['categoria', { category: 'X' }],
    ['ordem', { order: 9 }], ['campo novo', { extra: true }],
  ])('não deixa mudar %s junto com a reserva', async (_label, change) => {
    await assertFails(updateDoc(doc(guest(), 'gifts/livre'), { ...reservation('Beto'), ...change }));
    await assertFails(updateDoc(doc(guest(), 'gifts/livre'), change));
  });
  it('não aceita data forjada', () =>
    assertFails(updateDoc(doc(guest(), 'gifts/livre'), { ...reservation('Beto'), reservedAt: Timestamp.fromMillis(0) })));
});

describe.each([['convidado', guest], ['usuário autenticado sem autorização', outsider]])('%s não administra', (_label, db) => {
  it('lê a lista e o evento', async () => {
    await assertSucceeds(getDocs(collection(db(), 'gifts')));
    await assertSucceeds(getDoc(doc(db(), 'settings/event')));
  });
  it('não cria, edita nem exclui', async () => {
    await assertFails(createGifts(db(), [input], 1));
    await assertFails(updateGift(db(), 'livre', input));
    await assertFails(deleteGift(db(), 'livre'));
    await assertFails(cancelReservation(db(), 'reservado'));
    await assertFails(saveEvent(db(), DEFAULT_EVENT));
  });
  it('não vê nem altera administradores', async () => {
    await assertFails(getDocs(collection(db(), 'admins')));
    await assertFails(getDoc(doc(db(), 'admins/admin')));
    await assertFails(setDoc(doc(db(), 'admins/intruso'), { email: 'x' }));
  });
  it('não grava em outras coleções', async () => {
    await assertFails(addDoc(collection(db(), 'outra'), { a: 1 }));
    await assertFails(setDoc(doc(db(), 'settings/outro'), { a: 1 }));
  });
});

describe('administrador', () => {
  it('é reconhecido pela coleção admins', async () => {
    expect(await isAdmin(admin(), 'admin')).toBe(true);
    expect(await isAdmin(outsider(), 'intruso')).toBe(false);
  });
  it('não promove outras contas pelo site', () => assertFails(setDoc(doc(admin(), 'admins/intruso'), { email: 'x' })));

  it('cancela a reserva e o presente volta a ficar disponível', async () => {
    await cancelReservation(admin(), 'reservado');
    expect(await read('gifts/reservado')).toMatchObject({ reservedBy: null, reservedAt: null });
    await expect(reserveGift(guest(), 'reservado', 'Beto')).resolves.toBe('Beto');
  });
  it('edita sem perder a reserva', async () => {
    await updateGift(admin(), 'reservado', { ...input, name: 'Cafeteira italiana' });
    expect(await read('gifts/reservado')).toMatchObject({ name: 'Cafeteira italiana', reservedBy: 'Ana' });
  });
  it('cadastra 200 presentes de uma vez, renomeia a categoria e exclui', async () => {
    await createGifts(admin(), Array.from({ length: 200 }, (_, index) => ({ ...input, name: `Item ${index}` })), 10);
    const { docs } = await getDocs(collection(guest(), 'gifts'));
    expect(docs).toHaveLength(202);
    await renameCategory(admin(), docs.map(({ id }) => id), 'Copa');
    expect(await read('gifts/livre')).toMatchObject({ category: 'Copa' });
    await deleteGift(admin(), 'livre');
    expect(await read('gifts/livre')).toBeUndefined();
  });
  it('também tem os dados validados', async () => {
    await assertFails(updateGift(admin(), 'livre', { ...input, name: '' }));
    await assertFails(updateGift(admin(), 'livre', { ...input, name: 'x'.repeat(81) }));
    await assertFails(updateGift(admin(), 'livre', { ...input, purchaseUrl: 'javascript:alert(1)' }));
    await assertFails(updateGift(admin(), 'livre', { ...input, imageUrl: 'http://x.com/a.jpg' }));
    await assertFails(updateDoc(doc(admin(), 'gifts/livre'), { extra: 1, updatedAt: serverTimestamp() }));
    await assertFails(saveEvent(admin(), { ...DEFAULT_EVENT, hosts: '' }));
    await assertFails(saveEvent(admin(), { ...DEFAULT_EVENT, hosts: 'Marina', date: 'amanhã' }));
  });
});

describe('tempo real e persistência', () => {
  it('outro convidado recebe a reserva sem recarregar', async () => {
    const seen = new Promise<string>((resolve, reject) => {
      const stop = watchGifts(guest(), ({ data }) => {
        const name = data.find((gift) => gift.id === 'livre')?.reservedBy;
        if (name) {
          stop();
          resolve(name);
        }
      }, reject);
    });
    await reserveGift(guest(), 'livre', 'Beto');
    await expect(seen).resolves.toBe('Beto');
  });
  it('as informações do evento salvas chegam à página pública', async () => {
    const settings = { hosts: 'Lia', title: 'Casa da Lia', message: 'Oi', date: '2027-05-01', coverImageUrl: 'https://x.com/a.jpg' };
    await saveEvent(admin(), settings);
    const received = await new Promise((resolve, reject) => {
      const stop = watchEvent(guest(), ({ data, fromCache }) => {
        if (fromCache) return;
        stop();
        resolve(data);
      }, reject);
    });
    expect(received).toEqual(settings);
  });
});
