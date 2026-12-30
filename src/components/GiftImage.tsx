import { Bath, BedDouble, CookingPot, Gift, Lamp, Package, Plug, Utensils, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { normalize } from '../lib/gifts';

const ICONS: [RegExp, LucideIcon][] = [
  [/eletro/, Plug],
  [/cozinha|panela/, CookingPot],
  [/mesa|jantar/, Utensils],
  [/cama|quarto/, BedDouble],
  [/banho|banheiro/, Bath],
  [/decor|sala/, Lamp],
  [/organiza|lavanderia|limpeza/, Package],
];

interface GiftImageProps {
  url: string | null;
  category: string;
  className?: string;
  iconClassName?: string;
}

/** Foto do presente; sem foto, ou se o link falhar, mostra o ícone da categoria. */
export function GiftImage({ url, category, className = '', iconClassName = 'size-10' }: GiftImageProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (url && url !== failedUrl) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(url)}
        className={`bg-salvia-100 object-cover ${className}`}
      />
    );
  }
  const Icon = ICONS.find(([pattern]) => pattern.test(normalize(category)))?.[1] ?? Gift;
  return (
    <div data-testid="sem-foto" className={`bg-salvia-100 text-salvia-600 grid place-items-center ${className}`}>
      <Icon aria-hidden strokeWidth={1.25} className={iconClassName} />
    </div>
  );
}
