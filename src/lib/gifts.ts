import { cleanLine, LIMITS, type Gift } from './schemas';

export type StatusFilter = 'all' | 'available' | 'reserved';
export interface GiftFilters {
  status: StatusFilter;
  category: string | null;
  search: string;
}
export const NO_FILTERS: GiftFilters = { status: 'all', category: null, search: '' };

export const SUGGESTED_CATEGORIES = [
  'Cozinha',
  'Eletrodomésticos',
  'Mesa posta',
  'Cama e banho',
  'Decoração',
  'Organização',
];

/** Minúsculas e sem acentos: "Edredom" e "edredóm" se encontram. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function filterGifts(gifts: Gift[], { status, category, search }: GiftFilters): Gift[] {
  const term = normalize(search);
  return gifts.filter(
    (gift) =>
      (status === 'all' || (status === 'reserved') === (gift.reservedBy !== null)) &&
      (category === null || gift.category === category) &&
      normalize(gift.name).includes(term),
  );
}

export function listCategories(gifts: Gift[]): string[] {
  return [...new Set(gifts.map((gift) => gift.category))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function giftStats(gifts: Gift[]) {
  const total = gifts.length;
  const reserved = gifts.filter((gift) => gift.reservedBy !== null).length;
  return {
    total,
    reserved,
    available: total - reserved,
    percent: total === 0 ? 0 : Math.round((reserved / total) * 100),
  };
}

export interface BulkList {
  names: string[];
  repeated: string[];
  tooLong: string[];
}

/** Um presente por linha. Aceita listas coladas com "-", "•" ou "1." no início. */
export function parseBulkList(text: string, existingNames: string[]): BulkList {
  const seen = new Set(existingNames.map(normalize));
  const result: BulkList = { names: [], repeated: [], tooLong: [] };
  for (const raw of text.split(/\r?\n/)) {
    const name = cleanLine(raw.replace(/^\s*(?:[-*•–]\s*|\d+[.)]\s+)/u, ''));
    if (!name) continue;
    if (name.length > LIMITS.giftName) result.tooLong.push(name);
    else if (seen.has(normalize(name))) result.repeated.push(name);
    else {
      seen.add(normalize(name));
      result.names.push(name);
    }
  }
  return result;
}
