import { useState } from 'react';

/** Mostra na hora se o endereço colado é mesmo uma imagem. */
export function ImagePreview({ url }: { url: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const address = url.trim();
  if (!/^https:\/\/\S+\.\S+/.test(address)) return null;
  if (failedUrl === address) {
    return (
      <p role="status" className="bg-creme rounded-lg px-4 py-3">
        Não conseguimos abrir essa imagem. Confira se o endereço é da foto, e não da página onde ela está.
      </p>
    );
  }
  return (
    <img
      key={address}
      src={address}
      alt="Prévia da foto"
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(address)}
      className="bg-salvia-100 h-40 w-full rounded-lg object-cover"
    />
  );
}
