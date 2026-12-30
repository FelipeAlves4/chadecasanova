import { LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { HouseMark } from '../HouseTag';

export function FullPageSpinner() {
  return (
    <div role="status" className="text-salvia-700 grid min-h-dvh place-items-center">
      <LoaderCircle aria-hidden className="size-8 animate-spin" />
      <span className="sr-only">Carregando</span>
    </div>
  );
}

export function FullPageMessage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-5 px-6 py-12">
      <HouseMark className="w-10" />
      <h1 className="font-display text-3xl leading-tight">{title}</h1>
      {children}
    </main>
  );
}
