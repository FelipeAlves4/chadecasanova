import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, FormError } from '../../components/ui/Field';
import { firebase } from '../../lib/firebase';
import { fieldErrors, giftInputSchema, LIMITS, type FieldErrors, type Gift, type GiftInput } from '../../lib/schemas';
import { createGifts, updateGift } from '../../services/gifts';
import { CategoryField } from './CategoryField';
import { ImagePreview } from './ImagePreview';
import { useSave } from './useSave';

interface Props {
  /** Ausente ao cadastrar. */
  gift?: Gift;
  categories: string[];
  order: number;
  onClose: () => void;
  onSaved: () => void;
}

export function GiftDialog({ gift, categories, order, onClose, onSaved }: Props) {
  const [values, setValues] = useState({
    name: gift?.name ?? '',
    category: gift?.category ?? '',
    description: gift?.description ?? '',
    imageUrl: gift?.imageUrl ?? '',
    purchaseUrl: gift?.purchaseUrl ?? '',
  });
  const [errors, setErrors] = useState<FieldErrors<GiftInput>>({});
  const { busy, failure, save } = useSave();

  const change = (field: keyof typeof values, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = giftInputSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error) as FieldErrors<GiftInput>);
      return;
    }
    const { db } = firebase();
    await save(() => (gift ? updateGift(db, gift.id, parsed.data) : createGifts(db, [parsed.data], order)), onSaved);
  }

  return (
    <Dialog title={gift ? 'Editar presente' : 'Cadastrar presente'} onClose={onClose} locked={busy} wide>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field label="Nome do presente" error={errors.name}>
          {(control) => (
            <input
              {...control}
              data-autofocus
              className="campo"
              maxLength={LIMITS.giftName}
              value={values.name}
              onChange={(event) => change('name', event.target.value)}
            />
          )}
        </Field>
        <CategoryField value={values.category} categories={categories} error={errors.category} onChange={(value) => change('category', value)} />
        <Field label="Descrição (opcional)" error={errors.description} hint="Cor, tamanho ou modelo de preferência.">
          {(control) => (
            <textarea
              {...control}
              rows={3}
              className="campo"
              maxLength={LIMITS.description}
              value={values.description}
              onChange={(event) => change('description', event.target.value)}
            />
          )}
        </Field>
        <Field
          label="Endereço da foto (opcional)"
          error={errors.imageUrl}
          hint="Na página da loja, toque e segure (ou clique com o botão direito) na foto e copie o endereço da imagem."
        >
          {(control) => (
            <input
              {...control}
              type="url"
              inputMode="url"
              className="campo"
              placeholder="https://"
              value={values.imageUrl}
              onChange={(event) => change('imageUrl', event.target.value)}
            />
          )}
        </Field>
        <ImagePreview url={values.imageUrl} />
        <Field label="Link da loja (opcional)" error={errors.purchaseUrl}>
          {(control) => (
            <input
              {...control}
              type="url"
              inputMode="url"
              className="campo"
              placeholder="https://"
              value={values.purchaseUrl}
              onChange={(event) => change('purchaseUrl', event.target.value)}
            />
          )}
        </Field>
        <FormError>{failure}</FormError>
        <Button type="submit" busy={busy} className="w-full">
          {gift ? 'Salvar alterações' : 'Cadastrar presente'}
        </Button>
      </form>
    </Dialog>
  );
}
