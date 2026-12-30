import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, FormError } from '../../components/ui/Field';
import { firebase } from '../../lib/firebase';
import { plural } from '../../lib/format';
import { giftInputSchema, LIMITS, type Gift } from '../../lib/schemas';
import { renameCategory } from '../../services/gifts';
import { useSave } from './useSave';

interface Props {
  gifts: Gift[];
  categories: string[];
  onClose: () => void;
  onSaved: () => void;
}

export function RenameCategoryDialog({ gifts, categories, onClose, onSaved }: Props) {
  const [from, setFrom] = useState(categories[0] ?? '');
  const [to, setTo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { busy, failure, save } = useSave();
  const affected = gifts.filter((gift) => gift.category === from);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = giftInputSchema.shape.category.safeParse(to);
    if (!parsed.success) {
      setError(to.trim() ? (parsed.error.issues[0]?.message ?? null) : 'Escreva o novo nome.');
      return;
    }
    await save(
      () => renameCategory(firebase().db, affected.map((gift) => gift.id), parsed.data),
      onSaved,
    );
  }

  return (
    <Dialog title="Renomear categoria" onClose={onClose} locked={busy}>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field label="Categoria atual">
          {(control) => (
            <select {...control} className="campo-lista" value={from} onChange={(event) => setFrom(event.target.value)}>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          )}
        </Field>
        <Field
          label="Novo nome"
          error={error}
          hint={`Muda ${plural(affected.length, 'presente', 'presentes')}. Se o nome já existir, as categorias se juntam.`}
        >
          {(control) => (
            <input
              {...control}
              data-autofocus
              className="campo"
              maxLength={LIMITS.category}
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setError(null);
              }}
            />
          )}
        </Field>
        <FormError>{failure}</FormError>
        <Button type="submit" busy={busy} className="w-full">
          Renomear categoria
        </Button>
      </form>
    </Dialog>
  );
}
