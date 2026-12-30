import { describe, expect, it } from 'vitest';
import { eventInputSchema, fieldErrors, giftInputSchema, guestNameSchema } from '../../src/lib/schemas';

describe('nome do convidado', () => {
  it('remove espaços extras e caracteres invisíveis', () => {
    expect(guestNameSchema.parse('  Ana \n  Paula\u200b ')).toBe('Ana Paula');
  });
  it('aceita acentos, apóstrofos e nomes de casal', () => {
    for (const name of ["Joana D'Ávila", 'José & Zé', 'Íris', 'Bo']) expect(guestNameSchema.parse(name)).toBe(name);
  });
  it.each(['', '   ', 'A', '\u200b\u200b\u200b', '123', '...', 'x'.repeat(61)])('recusa %j', (name) => {
    expect(guestNameSchema.safeParse(name).success).toBe(false);
  });
  it('aceita exatamente 60 caracteres', () => {
    expect(guestNameSchema.safeParse('x'.repeat(60)).success).toBe(true);
  });
});

describe('presente', () => {
  const base = { name: 'Cafeteira', category: 'Cozinha', description: '', imageUrl: '', purchaseUrl: '' };

  it('transforma links vazios em null e completa https://', () => {
    expect(giftInputSchema.parse(base)).toMatchObject({ imageUrl: null, purchaseUrl: null });
    expect(giftInputSchema.parse({ ...base, purchaseUrl: 'www.loja.com.br/item' }).purchaseUrl).toBe('https://www.loja.com.br/item');
  });
  it.each(['javascript:alert(1)', 'data:text/html,oi', 'não é link', 'https://'])('recusa o link %j', (purchaseUrl) => {
    expect(giftInputSchema.safeParse({ ...base, purchaseUrl }).success).toBe(false);
  });
  it('exige https nas imagens', () => {
    expect(giftInputSchema.safeParse({ ...base, imageUrl: 'http://loja.com/a.jpg' }).success).toBe(false);
  });
  it('associa cada erro ao seu campo', () => {
    const result = giftInputSchema.safeParse({ ...base, name: ' ', category: '' });
    expect(result.success).toBe(false);
    if (!result.success) expect(Object.keys(fieldErrors(result.error)).sort()).toEqual(['category', 'name']);
  });
});

describe('evento', () => {
  const base = { hosts: 'Marina', title: 'Chá', message: '', date: '', coverImageUrl: '' };
  it('aceita evento sem data', () => expect(eventInputSchema.parse(base).date).toBeNull());
  it('recusa datas inexistentes', () => expect(eventInputSchema.safeParse({ ...base, date: '2027-02-31' }).success).toBe(false));
});
