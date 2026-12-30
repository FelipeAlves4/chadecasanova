import { Search } from 'lucide-react';
import type { GiftFilters, StatusFilter } from '../lib/gifts';

const STATUS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'available', label: 'Disponíveis' },
  { value: 'reserved', label: 'Reservados' },
];

interface Props {
  filters: GiftFilters;
  categories: string[];
  onChange: (filters: GiftFilters) => void;
}

export function GiftFilterBar({ filters, categories, onChange }: Props) {
  return (
    <div role="search" aria-label="Filtrar presentes" className="grid gap-3 md:grid-cols-2 lg:grid-cols-[auto_1fr_1fr]">
      <div role="group" aria-label="Situação" className="bg-salvia-100 grid grid-cols-3 rounded-lg p-1 md:col-span-2 lg:col-span-1">
        {STATUS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filters.status === value}
            onClick={() => onChange({ ...filters, status: value })}
            className="aria-pressed:bg-salvia-700 min-h-11 rounded-md px-2 text-[0.9375rem] font-semibold transition-colors aria-pressed:text-white sm:px-4"
          >
            {label}
          </button>
        ))}
      </div>
      <select
        aria-label="Categoria"
        value={filters.category ?? ''}
        onChange={(event) => onChange({ ...filters, category: event.target.value || null })}
        className="campo-lista"
      >
        <option value="">Todas as categorias</option>
        {categories.map((category) => (
          <option key={category}>{category}</option>
        ))}
      </select>
      <div className="relative">
        <Search aria-hidden className="text-tinta-suave pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" />
        <input
          type="search"
          aria-label="Buscar presente pelo nome"
          placeholder="Buscar pelo nome"
          value={filters.search}
          onChange={(event) => onChange({ ...filters, search: event.target.value })}
          className="campo h-full pl-11"
        />
      </div>
    </div>
  );
}
