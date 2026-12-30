import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { GiftImage } from '../../components/GiftImage';
import { Button } from '../../components/ui/Button';
import type { Gift } from '../../lib/schemas';

export const giftCardId = (giftId: string) => `presente-${giftId}`;

export function GiftCard({ gift, onSelect }: { gift: Gift; onSelect: (gift: Gift) => void }) {
  const reserved = gift.reservedBy !== null;
  // Só anima quando a reserva acontece com a página aberta.
  const [wasReserved] = useState(reserved);

  return (
    <li
      id={giftCardId(gift.id)}
      tabIndex={-1}
      className="border-salvia-200 grid grid-cols-[7rem_1fr] gap-4 border-b py-5 last:border-b-0 sm:flex sm:flex-col sm:border-0 sm:py-0"
    >
      <GiftImage
        url={gift.imageUrl}
        category={gift.category}
        className={`aspect-square w-full rounded-xl transition-[filter,opacity] duration-500 sm:aspect-4/3 ${reserved ? 'opacity-70 saturate-50' : ''}`}
        iconClassName="size-10 sm:size-16"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="text-lg leading-snug font-semibold [overflow-wrap:anywhere] sm:text-xl">{gift.name}</h3>
        <p className="text-tinta-suave text-[0.9375rem]">{gift.category}</p>
        {gift.description && <p className="mt-1.5 leading-normal [overflow-wrap:anywhere]">{gift.description}</p>}
        {gift.purchaseUrl && (
          <a
            href={gift.purchaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ver na loja: ${gift.name} (abre em outra aba)`}
            className="text-salvia-700 inline-flex min-h-11 items-center gap-1.5 self-start font-semibold underline underline-offset-4"
          >
            Ver na loja
            <ExternalLink aria-hidden className="size-4" />
          </a>
        )}
        <div className="mt-auto flex min-h-17 flex-col justify-end pt-3">
          {gift.reservedBy !== null ? (
            <ReservedTag name={gift.reservedBy} animate={!wasReserved} />
          ) : (
            <Button className="w-full" aria-label={`Reservar ${gift.name}`} onClick={() => onSelect(gift)}>
              Reservar
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}

function ReservedTag({ name, animate }: { name: string; animate: boolean }) {
  return (
    <div className={`etiqueta bg-madeira-200 text-madeira-800 flex min-h-14 items-center gap-3 py-1.5 pr-4 pl-4 ${animate ? 'animate-pendurar' : ''}`}>
      <span aria-hidden className="bg-branco size-2.5 shrink-0 rounded-full" />
      <p className="min-w-0 leading-tight">
        <span className="text-sm">Reservado por </span>
        <span className="font-display block text-lg leading-snug italic [overflow-wrap:anywhere]">{name}</span>
      </p>
    </div>
  );
}
