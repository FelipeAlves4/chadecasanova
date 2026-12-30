import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Field, FormError } from '../../components/ui/Field';
import { firebase } from '../../lib/firebase';
import { eventInputSchema, fieldErrors, LIMITS, type EventSettings, type FieldErrors } from '../../lib/schemas';
import { saveEvent } from '../../services/event';
import { ImagePreview } from './ImagePreview';
import { useSave } from './useSave';

export function EventForm({ event: saved, notify }: { event: EventSettings; notify: (text: string) => void }) {
  const [values, setValues] = useState({
    hosts: saved.hosts,
    title: saved.title,
    message: saved.message,
    date: saved.date ?? '',
    coverImageUrl: saved.coverImageUrl ?? '',
  });
  const [errors, setErrors] = useState<FieldErrors<EventSettings>>({});
  const { busy, failure, save } = useSave();

  const change = (field: keyof typeof values, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = eventInputSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error) as FieldErrors<EventSettings>);
      return;
    }
    await save(() => saveEvent(firebase().db, parsed.data), () => notify('Informações do evento salvas'));
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Informações do evento" className="max-w-xl space-y-6">
      <Field label="Nome dos anfitriões" error={errors.hosts} hint="Como os convidados conhecem vocês. Exemplo: Marina e Rafael.">
        {(control) => (
          <input {...control} className="campo" maxLength={LIMITS.hosts} value={values.hosts} onChange={(event) => change('hosts', event.target.value)} />
        )}
      </Field>
      <Field label="Título do evento" error={errors.title}>
        {(control) => (
          <input {...control} className="campo" maxLength={LIMITS.title} value={values.title} onChange={(event) => change('title', event.target.value)} />
        )}
      </Field>
      <Field label="Mensagem de boas-vindas" error={errors.message}>
        {(control) => (
          <textarea
            {...control}
            rows={5}
            className="campo"
            maxLength={LIMITS.message}
            value={values.message}
            onChange={(event) => change('message', event.target.value)}
          />
        )}
      </Field>
      <Field label="Data do evento (opcional)" error={errors.date}>
        {(control) => (
          <input {...control} type="date" className="campo sm:max-w-60" value={values.date} onChange={(event) => change('date', event.target.value)} />
        )}
      </Field>
      <Field
        label="Endereço da imagem de capa (opcional)"
        error={errors.coverImageUrl}
        hint="Sem imagem, a página mostra o desenho de uma casinha."
      >
        {(control) => (
          <input
            {...control}
            type="url"
            inputMode="url"
            className="campo"
            placeholder="https://"
            value={values.coverImageUrl}
            onChange={(event) => change('coverImageUrl', event.target.value)}
          />
        )}
      </Field>
      <ImagePreview url={values.coverImageUrl} />
      <FormError>{failure}</FormError>
      <Button type="submit" busy={busy} className="max-sm:w-full">
        Salvar informações
      </Button>
    </form>
  );
}
