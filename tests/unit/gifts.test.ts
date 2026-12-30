import { describe, expect, it } from 'vitest';
import { formatEventDate } from '../../src/lib/format';
import { filterGifts, giftStats, listCategories, NO_FILTERS, parseBulkList } from '../../src/lib/gifts';
import type { Gift } from '../../src/lib/schemas';

const gift = (name: string, category: string, reservedBy: string | null = null): Gift => ({
  id: name, name, category, reservedBy, description: '', imageUrl: null, purchaseUrl: null, reservedAt: null, order: 1,
});
const gifts = [gift('Cafeteira', 'Cozinha'), gift('Edredom', 'Cama', 'Ana'), gift('Utensílios', 'Cozinha', 'Bia')];
const names = (list: Gift[]) => list.map(({ name }) => name);

describe('filtros e busca', () => {
  it('filtra por situação', () => {
    expect(names(filterGifts(gifts, { ...NO_FILTERS, status: 'available' }))).toEqual(['Cafeteira']);
    expect(names(filterGifts(gifts, { ...NO_FILTERS, status: 'reserved' }))).toEqual(['Edredom', 'Utensílios']);
    expect(filterGifts(gifts, NO_FILTERS)).toHaveLength(3);
  });
  it('combina categoria e situação', () => {
    expect(names(filterGifts(gifts, { ...NO_FILTERS, category: 'Cozinha', status: 'reserved' }))).toEqual(['Utensílios']);
  });
  it('busca sem diferenciar acentos e maiúsculas', () => {
    expect(names(filterGifts(gifts, { ...NO_FILTERS, search: ' UTENSILIOS ' }))).toEqual(['Utensílios']);
  });
  it('lista categorias sem repetição', () => expect(listCategories(gifts)).toEqual(['Cama', 'Cozinha']));
});

describe('resumo', () => {
  it('calcula totais e percentual', () => {
    expect(giftStats(gifts)).toEqual({ total: 3, reserved: 2, available: 1, percent: 67 });
    expect(giftStats([]).percent).toBe(0);
  });
});

describe('cadastro em lote', () => {
  it('limpa marcadores e ignora repetidos', () => {
    const result = parseBulkList('- Cafeteira\r\n\n• Copos\n1. Pratos\n2) copos\n  Air   fryer ', ['cafeteira']);
    expect(result.names).toEqual(['Copos', 'Pratos', 'Air fryer']);
    expect(result.repeated).toEqual(['Cafeteira', 'copos']);
  });
  it('preserva números que fazem parte do nome', () => {
    expect(parseBulkList('6 taças\n2.5 litros de tinta', []).names).toEqual(['6 taças', '2.5 litros de tinta']);
  });
  it('separa nomes longos demais', () => expect(parseBulkList('x'.repeat(81), []).tooLong).toHaveLength(1));
});

it('formata a data sem trocar o dia pelo fuso', () => {
  expect(formatEventDate('2027-03-20')).toBe('sábado, 20 de março de 2027');
});
