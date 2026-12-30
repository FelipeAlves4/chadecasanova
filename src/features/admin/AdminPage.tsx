import { signOut } from 'firebase/auth';
import { CircleCheck, ExternalLink, LogOut } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { HouseMark } from '../../components/HouseTag';
import { Button, buttonClass } from '../../components/ui/Button';
import { FullPageSpinner } from '../../components/ui/FullPage';
import { useAdminSession } from '../../hooks/useAdminSession';
import { useEvent, useGifts } from '../../hooks/useLive';
import { auth } from '../../lib/auth';
import { giftStats } from '../../lib/gifts';
import type { Gift } from '../../lib/schemas';
import { EventForm } from './EventForm';
import { GiftManager } from './GiftManager';

export default function AdminPage() {
  const session = useAdminSession();
  if (session.status === 'loading') return <FullPageSpinner />;
  if (session.status !== 'admin') return <Navigate to="/admin/login" replace />;
  return <Panel />;
}

const TABS = [
  { id: 'gifts', label: 'Presentes' },
  { id: 'event', label: 'Evento' },
] as const;

function Panel() {
  const gifts = useGifts();
  const event = useEvent();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('gifts');
  const [notice, setNotice] = useState<{ text: string; id: number } | null>(null);
  const notify = useCallback((text: string) => setNotice({ text, id: Date.now() }), []);

  useEffect(() => {
    document.title = 'Painel dos anfitriões';
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <div className="min-h-dvh pb-24">
      <header className="bg-salvia-200">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-2 px-5 py-4 sm:px-8">
          <HouseMark className="w-8 shrink-0" />
          <h1 className="font-display mr-auto text-xl sm:text-2xl">Painel dos anfitriões</h1>
          <div className="flex gap-1 max-sm:-ml-3">
          <a href="/" target="_blank" rel="noopener" className={buttonClass('quiet')}>
            Ver a lista
            <ExternalLink aria-hidden className="size-4" />
            <span className="sr-only">(abre em outra aba)</span>
          </a>
          <Button variant="quiet" onClick={() => signOut(auth())}>
            <LogOut aria-hidden className="size-4" />
            Sair
          </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pt-8 sm:px-8">
        <Overview gifts={gifts.data} />
        <nav aria-label="Seções do painel" className="border-salvia-200 mt-8 flex gap-6 border-b">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
              className="aria-[current=page]:border-salvia-700 text-tinta-suave aria-[current=page]:text-tinta -mb-px min-h-12 border-b-3 border-transparent px-1 text-lg font-semibold"
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="pt-8">
          {tab === 'gifts' ? (
            <Loaded state={gifts}>{(data) => <GiftManager gifts={data} notify={notify} />}</Loaded>
          ) : (
            <Loaded state={event}>{(data) => <EventForm event={data} notify={notify} />}</Loaded>
          )}
        </div>
      </main>

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 grid justify-items-center p-5">
        {notice && (
          <p key={notice.id} className="animate-surgir bg-tinta flex items-center gap-2.5 rounded-lg px-5 py-3.5 font-medium text-white">
            <CircleCheck aria-hidden className="text-salvia-200 size-5 shrink-0" />
            {notice.text}
          </p>
        )}
      </div>
    </div>
  );
}

function Loaded<T>({
  state,
  children,
}: {
  state: { data: T | undefined; offline: boolean; error: string | null; retry: () => void };
  children: (data: T) => React.ReactNode;
}) {
  if (state.data === undefined) {
    return state.error ? (
      <div role="alert" className="space-y-4">
        <p>{state.error}</p>
        <Button onClick={state.retry}>Tentar de novo</Button>
      </div>
    ) : (
      <p role="status">Carregando</p>
    );
  }
  return (
    <>
      {(state.offline || state.error) && (
        <p role="status" className="bg-creme mb-6 rounded-lg px-4 py-3">
          Sem conexão. Aguarde a internet voltar antes de fazer alterações.
        </p>
      )}
      {children(state.data)}
    </>
  );
}

function Overview({ gifts }: { gifts: Gift[] | undefined }) {
  const stats = giftStats(gifts ?? []);
  const items = [
    { label: 'Presentes', value: stats.total },
    { label: 'Disponíveis', value: stats.available },
    { label: 'Reservados', value: stats.reserved },
    { label: 'Da lista reservada', value: `${stats.percent}%` },
  ];
  return (
    <section aria-labelledby="titulo-resumo" aria-busy={!gifts}>
      <h2 id="titulo-resumo" className="sr-only">
        Visão geral
      </h2>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
        {items.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-tinta-suave">{label}</dt>
            <dd className="text-4xl font-semibold tabular-nums">{gifts ? value : '–'}</dd>
          </div>
        ))}
      </dl>
      <div aria-hidden className="bg-salvia-200 mt-6 h-2 overflow-hidden rounded-full">
        <div className="bg-salvia-700 h-full transition-[width] duration-500" style={{ width: `${stats.percent}%` }} />
      </div>
    </section>
  );
}
