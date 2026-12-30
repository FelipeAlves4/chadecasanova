import { useId, useState } from 'react';

const TAG = 'M206 8.5a56 56 0 0 1 68 0l182 137a56 56 0 0 1 22 45V528a30 30 0 0 1-30 30H32a30 30 0 0 1-30-30V190.5a56 56 0 0 1 22-45z';
const HOLE = 'M240 58a19 19 0 1 0 0 38a19 19 0 1 0 0-38z';

/**
 * Assinatura visual: uma etiqueta de presente com a silhueta de uma casa,
 * pendurada no topo da página. Leva a foto de capa; sem foto, vira a fachada.
 */
export function HouseTag({ imageUrl, className = '' }: { imageUrl: string | null; className?: string }) {
  const clipId = useId();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = imageUrl !== null && imageUrl !== failedUrl;

  return (
    <svg viewBox="0 -90 480 650" aria-hidden className={`animate-balanco origin-top overflow-visible ${className}`}>
      <clipPath id={clipId}>
        <path d={TAG + HOLE} clipRule="evenodd" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect y="-4" width="480" height="564" className={showPhoto ? 'fill-salvia-100' : 'fill-salvia-700'} />
        {showPhoto ? (
          <image
            href={imageUrl}
            y="-4"
            width="480"
            height="564"
            preserveAspectRatio="xMidYMid slice"
            onError={() => setFailedUrl(imageUrl)}
          />
        ) : (
          <Facade />
        )}
      </g>
      <circle cx="240" cy="77" r="22" fill="none" strokeWidth="6" className="stroke-madeira-300" />
      <path
        d="M237 55C229 6 214-44 206-140M243 55C250 10 262-44 272-140"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        className="stroke-madeira-300"
      />
    </svg>
  );
}

function Facade() {
  return (
    <>
      <path d="M190 560V404a50 50 0 0 1 100 0v156z" className="fill-madeira-200" />
      <circle cx="270" cy="474" r="6" className="fill-madeira-800" />
      <g className="fill-creme">
        <rect x="72" y="262" width="80" height="104" rx="6" />
        <rect x="328" y="262" width="80" height="104" rx="6" />
        <rect x="200" y="190" width="80" height="84" rx="6" />
      </g>
      <path
        d="M112 262v104M72 314h80M368 262v104M328 314h80M240 190v84M200 232h80"
        strokeWidth="6"
        className="stroke-salvia-700"
      />
      <path d="M60 372h104M316 372h104M188 280h104" strokeWidth="10" strokeLinecap="round" className="stroke-madeira-300" />
    </>
  );
}

export function HouseMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="8 4 48 56" aria-hidden className={className}>
      <path
        className="fill-salvia-700"
        d="M29 5.2a5 5 0 0 1 6 0l19 14.9a5 5 0 0 1 2 4V55a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5V24.1a5 5 0 0 1 2-4z"
      />
      <circle cx="32" cy="21" r="5" className="fill-branco" />
      <path className="fill-madeira-200" d="M24 60V44a8 8 0 0 1 16 0v16z" />
    </svg>
  );
}
