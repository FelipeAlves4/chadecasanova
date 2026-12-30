import { CalendarDays } from 'lucide-react';
import { HouseTag } from '../../components/HouseTag';
import { buttonClass } from '../../components/ui/Button';
import { formatEventDate } from '../../lib/format';
import type { EventSettings } from '../../lib/schemas';

const SHELL =
  'mx-auto grid max-w-6xl justify-items-center gap-x-12 px-5 pb-12 sm:px-8 md:min-h-[38rem] md:grid-cols-[1.1fr_1fr] md:items-center md:justify-items-start md:pb-14';

export function Hero({ event }: { event: EventSettings }) {
  return (
    <header className="bg-salvia-200 overflow-hidden">
      <div className={SHELL}>
        <HouseTag imageUrl={event.coverImageUrl} className="w-44 sm:w-72 md:order-2 md:w-full md:max-w-md md:self-start md:justify-self-end" />
        <div className="mt-6 max-w-xl text-center md:mt-0 md:pt-14 md:text-left">
          <h1 className="font-display text-[2.6rem] leading-[1.08] [overflow-wrap:anywhere] sm:text-6xl">{event.title}</h1>
          {event.hosts && (
            <p className="font-display mt-3 text-2xl leading-snug italic [overflow-wrap:anywhere] sm:text-3xl">{event.hosts}</p>
          )}
          {event.date && (
            <p className="mt-5 flex items-center justify-center gap-2 text-lg font-semibold md:justify-start">
              <CalendarDays aria-hidden className="size-5 shrink-0" />
              <time dateTime={event.date} className="first-letter:uppercase">
                {formatEventDate(event.date)}
              </time>
            </p>
          )}
          {event.message && <p className="mt-5 text-lg leading-relaxed whitespace-pre-line">{event.message}</p>}
          <a href="#presentes" className={buttonClass('primary', 'mt-7 w-full px-8 text-lg sm:w-auto')}>
            Escolher um presente
          </a>
        </div>
      </div>
    </header>
  );
}

export function HeroSkeleton() {
  return (
    <header className="bg-salvia-200">
      <div role="status" className={`${SHELL} min-h-[36rem]`}>
        <span className="sr-only">Carregando o convite</span>
      </div>
    </header>
  );
}
