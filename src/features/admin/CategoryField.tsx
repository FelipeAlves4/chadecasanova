import { useState } from 'react';
import { Field } from '../../components/ui/Field';
import { SUGGESTED_CATEGORIES } from '../../lib/gifts';
import { LIMITS } from '../../lib/schemas';

const NEW = '__nova__';

interface Props {
  value: string;
  categories: string[];
  error?: string | undefined;
  onChange: (category: string) => void;
}

/** Escolhe uma categoria existente ou sugerida, ou cria outra. */
export function CategoryField({ value, categories, error, onChange }: Props) {
  const options = [...new Set([...categories, ...SUGGESTED_CATEGORIES])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-4">
      <Field label="Categoria" error={creating ? null : error}>
        {(control) => (
          <select
            {...control}
            className="campo-lista"
            value={creating ? NEW : value}
            onChange={(event) => {
              const isNew = event.target.value === NEW;
              setCreating(isNew);
              onChange(isNew ? '' : event.target.value);
            }}
          >
            <option value="" disabled>
              Escolha uma categoria
            </option>
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
            <option value={NEW}>Criar outra categoria</option>
          </select>
        )}
      </Field>
      {creating && (
        <Field label="Nome da nova categoria" error={error}>
          {(control) => (
            <input {...control} className="campo" maxLength={LIMITS.category} value={value} onChange={(event) => onChange(event.target.value)} />
          )}
        </Field>
      )}
    </div>
  );
}
