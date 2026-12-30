import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, FormError } from '../../components/ui/Field';
import { firebase } from '../../lib/firebase';
import { plural } from '../../lib/format';
import { parseBulkList } from '../../lib/gifts';
import { giftInputSchema, LIMITS } from '../../lib/schemas';
import { createGifts } from '../../services/gifts';
import { CategoryField } from './CategoryField';
import { useSave } from './useSave';

const MAX_AT_ONCE = 200;

interface Props {
  categories: string[];
  existingNames: string[];
  firstOrder: number;
  onClose: () => void;
  onSaved: (notice: string) => void;
}

export function BulkDialog({ categories, existingNames, firstOrder, onClose, onSaved }: Props) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState('');
  const [errors, setErrors] = useState<{ text?: string; category?: string }>({});
  const { busy, failure, save } = useSave();
  const list = parseBulkList(text, existingNames);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsedCategory = giftInputSchema.shape.category.safeParse(category);
    const textError =
      list.tooLong.length > 0
        ? `Encurte para até ${LIMITS.giftName} caracteres: ${list.tooLong[0]}`
        : list.names.length === 0
          ? 'Escreva pelo menos um presente novo.'
          : list.names.length > MAX_AT_ONCE
            ? `Cadastre no máximo ${MAX_AT_ONCE} presentes por vez.`
            : undefined;
    if (textError || !parsedCategory.success) {
      setErrors({
        ...(textError && { text: textError }),
        ...(!parsedCategory.success && { category: parsedCategory.error.issues[0]?.message ?? '' }),
      });
      return;
    }
    const gifts = list.names.map((name) => ({
      name,
      category: parsedCategory.data,
      description: '',
      imageUrl: null,
      purchaseUrl: null,
    }));
    await save(
      () => createGifts(firebase().db, gifts, firstOrder),
      () => onSaved(plural(gifts.length, 'presente cadastrado', 'presentes cadastrados')),
    );
  }

  return (
    <Dialog title="Cadastrar vários presentes" onClose={onClose} locked={busy} wide>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field label="Nomes dos presentes" error={errors.text} hint="Escreva ou cole um presente por linha.">
          {(control) => (
            <textarea
              {...control}
              data-autofocus
              rows={8}
              className="campo"
              placeholder={'Cafeteira\nJogo de panelas\nJogo de toalhas'}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setErrors({});
              }}
            />
          )}
        </Field>
        {list.repeated.length > 0 && (
          <p role="status" className="bg-creme rounded-lg px-4 py-3">
            Já estão na lista e não serão repetidos: {list.repeated.join(', ')}.
          </p>
        )}
        <CategoryField
          value={category}
          categories={categories}
          error={errors.category}
          onChange={(value) => {
            setCategory(value);
            setErrors({});
          }}
        />
        <FormError>{failure}</FormError>
        <Button type="submit" busy={busy} className="w-full">
          {list.names.length > 0 ? `Cadastrar ${plural(list.names.length, 'presente', 'presentes')}` : 'Cadastrar presentes'}
        </Button>
      </form>
    </Dialog>
  );
}
