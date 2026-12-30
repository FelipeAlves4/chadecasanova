import { ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { GiftImage } from '../../components/GiftImage';
import { Button, buttonClass } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Field, FormError } from '../../components/ui/Field';
import { errorMessage } from '../../lib/errors';
import { firebase } from '../../lib/firebase';
import { guestNameSchema, LIMITS, type Gift } from '../../lib/schemas';
import { AlreadyReservedError, GiftRemovedError, reserveGift } from '../../services/gifts';
import { giftCardId } from './GiftCard';

const NAME_KEY = 'nome-do-convidado';

/** Lembra o nome só nesta visita, para quem quiser dar mais de um presente. */
function rememberedName(): string {
  try {
    return sessionStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}
function rememberName(name: string) {
  try {
    sessionStorage.setItem(NAME_KEY, name);
  } catch {
    // navegação privada: apenas não lembra
  }
}

type Step =
  | { kind: 'form' }
  | { kind: 'saving'; name: string }
  | { kind: 'done'; name: string }
  | { kind: 'taken'; by: string }
  | { kind: 'removed' };

interface Props {
  gift: Gift;
  /** Versão ao vivo do mesmo presente; undefined se foi excluído. */
  current: Gift | undefined;
  hosts: string;
  onClose: () => void;
}

export function ReserveDialog({ gift, current, hosts, onClose }: Props) {
  const [name, setName] = useState(rememberedName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setStep] = useState<Step>({ kind: 'form' });

  // Alguém reservou (ou a anfitriã removeu) enquanto o convidado digitava.
  // Também vale durante a gravação, se o nome que chegou não for o dele.
  const step: Step = (() => {
    if (result.kind !== 'form' && result.kind !== 'saving') return result;
    if (!current) return { kind: 'removed' };
    const by = current.reservedBy;
    if (by === null || (result.kind === 'saving' && by === result.name)) return result;
    return { kind: 'taken', by };
  })();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = guestNameSchema.safeParse(name);
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message ?? 'Confira o nome.');
      return;
    }
    setFailure(null);
    setStep({ kind: 'saving', name: parsed.data });
    try {
      const saved = await reserveGift(firebase().db, gift.id, parsed.data);
      rememberName(saved);
      setStep({ kind: 'done', name: saved });
    } catch (error) {
      if (error instanceof AlreadyReservedError) setStep({ kind: 'taken', by: error.reservedBy });
      else if (error instanceof GiftRemovedError) setStep({ kind: 'removed' });
      else {
        setFailure(errorMessage(error));
        setStep({ kind: 'form' });
      }
    }
  }

  function close() {
    onClose();
    // O botão "Reservar" sumiu; devolve o foco ao presente escolhido.
    if (step.kind === 'done') setTimeout(() => document.getElementById(giftCardId(gift.id))?.focus());
  }

  if (step.kind === 'done') {
    return (
      <Dialog key="done" title="Reserva confirmada" onClose={close}>
        <Announce>
          <p className="text-lg">
            Obrigado, {step.name}! O presente <strong>{gift.name}</strong> está reservado em seu nome.
          </p>
          <p className="mt-3">Se mudar de ideia, avise {hosts || 'quem convidou você'} para liberar o presente.</p>
        </Announce>
        <div className="mt-6 grid gap-3">
          {gift.purchaseUrl && (
            <a href={gift.purchaseUrl} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary')}>
              Ver na loja
              <ExternalLink aria-hidden className="size-4" />
              <span className="sr-only">(abre em outra aba)</span>
            </a>
          )}
          <Button onClick={close}>Voltar para a lista</Button>
        </div>
      </Dialog>
    );
  }

  if (step.kind === 'taken' || step.kind === 'removed') {
    return (
      <Dialog key="unavailable" title="Este presente não está mais disponível" onClose={close}>
        <Announce>
          <p className="text-lg">
            {step.kind === 'taken' ? (
              <>
                O presente <strong>{gift.name}</strong> já está reservado em nome de {step.by}.
              </>
            ) : (
              <>
                O presente <strong>{gift.name}</strong> saiu da lista.
              </>
            )}
          </p>
        </Announce>
        <Button className="mt-6 w-full" onClick={close}>
          Escolher outro presente
        </Button>
      </Dialog>
    );
  }

  const saving = step.kind === 'saving';
  return (
    <Dialog key="form" title="Reservar este presente" onClose={close} locked={saving}>
      <div className="mb-6 flex items-center gap-4">
        <GiftImage url={gift.imageUrl} category={gift.category} className="size-18 shrink-0 rounded-xl" iconClassName="size-8" />
        <p className="text-lg leading-snug font-semibold [overflow-wrap:anywhere]">{gift.name}</p>
      </div>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <Field
          label="Seu nome"
          error={nameError}
          hint="Seu nome vai aparecer na lista para todos os convidados."
        >
          {(control) => (
            <input
              {...control}
              data-autofocus
              type="text"
              name="name"
              autoComplete="name"
              autoCapitalize="words"
              enterKeyHint="done"
              required
              maxLength={LIMITS.guestName}
              value={name}
              readOnly={saving}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(null);
              }}
              className="campo text-lg"
            />
          )}
        </Field>
        <FormError>{failure}</FormError>
        {saving && <SlowNotice />}
        <Button type="submit" busy={saving} className="w-full text-lg">
          {saving ? 'Reservando' : 'Confirmar reserva'}
        </Button>
      </form>
    </Dialog>
  );
}

/** Em conexões lentas, evita que a pessoa feche a página ou tente de novo. */
function SlowNotice() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <p role="status" className="empty:hidden">
      {slow && 'A conexão está lenta. Aguarde nesta tela até a confirmação aparecer.'}
    </p>
  );
}

/** Leva o leitor de tela ao resultado assim que ele aparece. */
function Announce({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1} data-autofocus>
      {children}
    </div>
  );
}
