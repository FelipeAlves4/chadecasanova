import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { GiftFilterBar } from '../../components/GiftFilterBar';
import { Button } from '../../components/ui/Button';
import { useEvent, useGifts } from '../../hooks/useLive';
import { plural } from '../../lib/format';
import { filterGifts, giftStats, listCategories, NO_FILTERS } from '../../lib/gifts';
import type { Gift } from '../../lib/schemas';
import { DEFAULT_EVENT } from '../../services/event';
import { GiftCard } from './GiftCard';
import { Hero, HeroSkeleton } from './Hero';
import { ReserveDialog } from './ReserveDialog';

export function PublicPage() {
  const event = useEvent();
  const gifts = useGifts();
  const [selected, setSelected] = useState<Gift | null>(null);

  // Se só as informações do evento falharem, a lista continua utilizável.
  const info = event.data ?? (event.error ? DEFAULT_EVENT : undefined);
  const pageTitle = info && [info.title, info.hosts].filter(Boolean).join(' de ');
  useEffect(() => {
    if (pageTitle) document.title = pageTitle;
  }, [pageTitle]);

  return (
    <>
      {info ? <Hero event={info} /> : <HeroSkeleton />}
      <main id="presentes" className="mx-auto max-w-6xl scroll-mt-4 px-5 pt-12 pb-20 sm:px-8 sm:pt-16">
        <h2 className="font-display text-3xl sm:text-4xl">Lista de presentes</h2>
        <GiftList state={gifts} onSelect={setSelected} />
      </main>
      <footer className="bg-salvia-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 sm:px-8">
          <p>Precisa trocar ou cancelar? Fale com {info?.hosts || 'quem convidou você'}.</p>
          <Link to="/admin" className="inline-flex min-h-11 items-center underline underline-offset-4">
            Entrar como anfitrião
          </Link>
        </div>
      </footer>
      {selected && (
        <ReserveDialog
          gift={selected}
          current={gifts.data?.find((gift) => gift.id === selected.id)}
          hosts={info?.hosts ?? ''}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

function GiftList({ state, onSelect }: { state: ReturnType<typeof useGifts>; onSelect: (gift: Gift) => void }) {
  const { data: gifts, error, offline, retry } = state;
  const [filters, setFilters] = useState(NO_FILTERS);
  const categories = useMemo(() => listCategories(gifts ?? []), [gifts]);

  if (!gifts) {
    return error ? (
      <div role="alert" className="mt-6 max-w-md space-y-4">
        <p>{error}</p>
        <Button onClick={retry}>Tentar de novo</Button>
      </div>
    ) : (
      <ListSkeleton />
    );
  }
  if (gifts.length === 0) {
    return <p className="mt-4 max-w-md text-lg">A lista ainda está sendo preparada. Volte daqui a pouco para escolher seu presente.</p>;
  }

  const visible = filterGifts(gifts, filters);
  const { available } = giftStats(gifts);
  return (
    <>
      <p className="text-tinta-suave mt-2 mb-6 text-lg">
        {available === 0
          ? 'Todos os presentes já foram escolhidos. Obrigado pelo carinho!'
          : `${plural(available, 'presente ainda disponível', 'presentes ainda disponíveis')}.${available > 1 ? ' Toque em um deles para reservar.' : ''}`}
      </p>
      <GiftFilterBar filters={filters} categories={categories} onChange={setFilters} />
      {(offline || error) && (
        <p role="status" className="bg-creme mt-4 flex flex-wrap items-center gap-x-4 rounded-lg px-4 py-2">
          Sem conexão. A lista pode estar desatualizada.
          <button type="button" onClick={retry} className="min-h-11 font-semibold underline underline-offset-4">
            Atualizar
          </button>
        </p>
      )}
      <p role="status" className="sr-only">
        {plural(visible.length, 'presente na tela', 'presentes na tela')}
      </p>
      {visible.length > 0 ? (
        <ul className="mt-4 grid sm:mt-10 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-3">
          {visible.map((gift) => (
            <GiftCard key={gift.id} gift={gift} onSelect={onSelect} />
          ))}
        </ul>
      ) : (
        <div className="mt-10 space-y-4">
          <p className="text-lg">Nenhum presente combina com essa busca.</p>
          <Button variant="secondary" onClick={() => setFilters(NO_FILTERS)}>
            Ver a lista completa
          </Button>
        </div>
      )}
    </>
  );
}

function ListSkeleton() {
  return (
    <div role="status" className="mt-8">
      <span className="sr-only">Carregando os presentes</span>
      <div className="grid animate-pulse gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="flex gap-4 sm:block">
            <div className="bg-salvia-100 size-28 shrink-0 rounded-xl sm:aspect-4/3 sm:h-auto sm:w-full" />
            <div className="flex-1 space-y-3 sm:mt-4">
              <div className="bg-salvia-100 h-6 w-2/3 rounded" />
              <div className="bg-salvia-100 h-12 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
