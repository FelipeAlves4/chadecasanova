import * as z from 'zod';

/** Limites espelhados em firestore.rules; ao mudar um lado, mude o outro. */
export const LIMITS = {
  guestName: 60,
  giftName: 80,
  description: 300,
  category: 40,
  url: 2000,
  hosts: 80,
  title: 80,
  message: 600,
} as const;

/** Remove caracteres invisíveis e junta espaços repetidos. */
export function cleanLine(text: string): string {
  return text.replace(/\s+/gu, ' ').replace(/[\p{Cc}\p{Cf}]/gu, '').trim();
}

const line = (max: number, emptyMessage: string) =>
  z
    .string()
    .transform(cleanLine)
    .pipe(z.string().min(1, emptyMessage).max(max, `Use no máximo ${max} caracteres.`));

export const guestNameSchema = z
  .string()
  .transform(cleanLine)
  .pipe(
    z
      .string()
      .min(1, 'Escreva seu nome para reservar.')
      .min(2, 'Escreva um nome com pelo menos 2 letras.')
      .max(LIMITS.guestName, `Use no máximo ${LIMITS.guestName} caracteres.`)
      .regex(/\p{L}/u, 'Escreva seu nome usando letras.'),
  );

/** Aceita "www.loja.com.br" e completa com https://. Vazio vira null. */
const optionalUrl = (protocols: string[], message: string) =>
  z.string().transform((raw, ctx) => {
    const text = raw.trim();
    if (!text) return null;
    const withProtocol = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
    try {
      const url = new URL(withProtocol);
      if (protocols.includes(url.protocol) && url.hostname.includes('.') && url.href.length <= LIMITS.url) {
        return url.href;
      }
    } catch {
      // cai na mensagem abaixo
    }
    ctx.addIssue({ code: 'custom', message });
    return z.NEVER;
  });

const imageUrl = optionalUrl(['https:'], 'Cole um endereço de imagem que comece com https://.');

export const giftInputSchema = z.object({
  name: line(LIMITS.giftName, 'Escreva o nome do presente.'),
  category: line(LIMITS.category, 'Escolha ou crie uma categoria.'),
  description: z.string().trim().max(LIMITS.description, `Use no máximo ${LIMITS.description} caracteres.`),
  imageUrl,
  purchaseUrl: optionalUrl(['https:', 'http:'], 'Cole o endereço completo da página da loja.'),
});
export type GiftInput = z.infer<typeof giftInputSchema>;

export const eventInputSchema = z.object({
  hosts: line(LIMITS.hosts, 'Escreva o nome dos anfitriões.'),
  title: line(LIMITS.title, 'Escreva o título do evento.'),
  message: z.string().trim().max(LIMITS.message, `Use no máximo ${LIMITS.message} caracteres.`),
  date: z
    .string()
    .transform((value) => value || null)
    .pipe(z.iso.date('Informe uma data válida.').nullable()),
  coverImageUrl: imageUrl,
});
export type EventSettings = z.infer<typeof eventInputSchema>;

/** Leitura do Firestore: datas chegam como Timestamp (ou null enquanto o servidor confirma). */
const timestamp = z
  .custom<{ toDate(): Date }>((value) => typeof (value as { toDate?: unknown } | null)?.toDate === 'function')
  .transform((value) => value.toDate())
  .nullable();

export const giftDocSchema = z.object({
  name: z.string(),
  description: z.string().default(''),
  category: z.string(),
  imageUrl: z.string().nullable().default(null),
  purchaseUrl: z.string().nullable().default(null),
  reservedBy: z.string().nullable(),
  reservedAt: timestamp,
  order: z.number(),
});
export type Gift = z.infer<typeof giftDocSchema> & { id: string };

export const eventDocSchema = z.object({
  hosts: z.string(),
  title: z.string(),
  message: z.string(),
  date: z.string().nullable(),
  coverImageUrl: z.string().nullable(),
});

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function fieldErrors<T>(error: z.ZodError<T>): FieldErrors<T> {
  const errors: FieldErrors<T> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as keyof T;
    errors[key] ??= issue.message;
  }
  return errors;
}
