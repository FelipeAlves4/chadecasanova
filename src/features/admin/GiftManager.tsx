import { ListPlus, Pencil, Plus, Tag, Trash2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { GiftFilterBar } from '../../components/GiftFilterBar';
import { GiftImage } from '../../components/GiftImage';
import { Button } from '../../components/ui/Button';
import { firebase } from '../../lib/firebase';
import { formatMoment } from '../../lib/format';
import { filterGifts, listCategories, NO_FILTERS } from '../../lib/gifts';
import type { Gift } from '../../lib/schemas';
import { cancelReservation, deleteGift } from '../../services/gifts';
import { BulkDialog } from './BulkDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { GiftDialog } from './GiftDialog';
import { RenameCategoryDialog } from './RenameCategoryDialog';

type Open =
  | { kind: 'new' | 'bulk' | 'categories' }
  | { kind: 'edit' | 'delete' | 'cancel'; gift: Gift }
  | null;

export function GiftManager({ gifts, notify }: { gifts: Gift[]; notify: (text: string) => void }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [open, setOpen] = useState<Open>(null);
  const categories = listCategories(gifts);
  const visible = filterGifts(gifts, filters);
  const nextOrder = gifts.reduce((highest, gift) => Math.max(highest, gift.order), 0) + 1;

  const close = () => setOpen(null);
  const finish = (text: string) => {
    close();
    notify(text);
  };

  return (
    <section aria-labelledby="titulo-presentes">
      <h2 id="titulo-presentes" className="sr-only">
        Presentes
      </h2>
      <div className="mb-6 flex flex-wrap gap-3">
        <Button className="max-sm:w-full" onClick={() => setOpen({ kind: 'new' })}>
          <Plus aria-hidden className="size-5" />
          Cadastrar presente
        </Button>
        <Button variant="secondary" className="max-sm:w-full" onClick={() => setOpen({ kind: 'bulk' })}>
          <ListPlus aria-hidden className="size-5" />
          Cadastrar vários
        </Button>
        {categories.length > 0 && (
          <Button variant="secondary" className="max-sm:w-full" onClick={() => setOpen({ kind: 'categories' })}>
            <Tag aria-hidden className="size-5" />
            Renomear categoria
          </Button>
        )}
      </div>

      {gifts.length === 0 ? (
        <p className="max-w-lg text-lg">
          A lista está vazia. Use “Cadastrar vários” para colar todos os nomes de uma vez e depois edite cada um para
          incluir foto e link.
        </p>
      ) : (
        <>
          <GiftFilterBar filters={filters} categories={categories} onChange={setFilters} />
          {visible.length === 0 && <p className="mt-8 text-lg">Nenhum presente combina com essa busca.</p>}
          <ul className="divide-salvia-200 mt-4 divide-y">
            {visible.map((gift) => (
              <GiftRow key={gift.id} gift={gift} onOpen={setOpen} />
            ))}
          </ul>
        </>
      )}

      {open?.kind === 'new' && (
        <GiftDialog categories={categories} order={nextOrder} onClose={close} onSaved={() => finish('Presente cadastrado')} />
      )}
      {open?.kind === 'edit' && (
        <GiftDialog
          gift={open.gift}
          categories={categories}
          order={open.gift.order}
          onClose={close}
          onSaved={() => finish('Alterações salvas')}
        />
      )}
      {open?.kind === 'bulk' && (
        <BulkDialog
          categories={categories}
          existingNames={gifts.map((gift) => gift.name)}
          firstOrder={nextOrder}
          onClose={close}
          onSaved={finish}
        />
      )}
      {open?.kind === 'categories' && (
        <RenameCategoryDialog gifts={gifts} categories={categories} onClose={close} onSaved={() => finish('Categoria renomeada')} />
      )}
      {open?.kind === 'delete' && (
        <ConfirmDialog
          title="Excluir este presente?"
          confirmLabel="Excluir presente"
          onConfirm={() => deleteGift(firebase().db, open.gift.id)}
          onDone={() => finish('Presente excluído')}
          onClose={close}
        >
          O presente <strong>{open.gift.name}</strong> vai sair da lista e não dá para desfazer.
          {open.gift.reservedBy && ` A reserva de ${open.gift.reservedBy} também será apagada.`}
        </ConfirmDialog>
      )}
      {open?.kind === 'cancel' && (
        <ConfirmDialog
          title="Cancelar esta reserva?"
          confirmLabel="Cancelar reserva"
          onConfirm={() => cancelReservation(firebase().db, open.gift.id)}
          onDone={() => finish('Reserva cancelada')}
          onClose={close}
        >
          O presente <strong>{open.gift.name}</strong> deixa de estar no nome de {open.gift.reservedBy} e volta a ficar disponível para
          todos.
        </ConfirmDialog>
      )}
    </section>
  );
}

function GiftRow({ gift, onOpen }: { gift: Gift; onOpen: (open: Open) => void }) {
  return (
    <li className="grid grid-cols-[4rem_1fr] items-center gap-x-4 gap-y-2 py-4 md:grid-cols-[4rem_1fr_auto]">
      <GiftImage url={gift.imageUrl} category={gift.category} className="size-16 rounded-lg" iconClassName="size-7" />
      <div className="min-w-0">
        <h3 className="leading-snug font-semibold [overflow-wrap:anywhere]">{gift.name}</h3>
        <p className="text-tinta-suave text-[0.9375rem]">{gift.category}</p>
        <p className="mt-0.5 text-[0.9375rem] [overflow-wrap:anywhere]">
          {gift.reservedBy ? (
            <>
              Reservado por <strong>{gift.reservedBy}</strong>
              {gift.reservedAt && <span className="text-tinta-suave"> em {formatMoment(gift.reservedAt)}</span>}
            </>
          ) : (
            'Disponível'
          )}
        </p>
      </div>
      <div className="col-span-2 flex flex-wrap gap-1 max-md:-ml-3 md:col-span-1">
        {gift.reservedBy && (
          <Button variant="quiet" aria-label={`Cancelar reserva de ${gift.name}`} onClick={() => onOpen({ kind: 'cancel', gift })}>
            <Undo2 aria-hidden className="size-4" />
            Cancelar reserva
          </Button>
        )}
        <Button variant="quiet" aria-label={`Editar ${gift.name}`} onClick={() => onOpen({ kind: 'edit', gift })}>
          <Pencil aria-hidden className="size-4" />
          Editar
        </Button>
        <Button variant="quietDanger" aria-label={`Excluir ${gift.name}`} onClick={() => onOpen({ kind: 'delete', gift })}>
          <Trash2 aria-hidden className="size-4" />
          Excluir
        </Button>
      </div>
    </li>
  );
}
