/**
 * Preenche o emulador com dados de demonstração.
 *
 * Os endereços são fixos em 127.0.0.1 e o projeto usa o prefixo "demo-", que o
 * Firebase nunca associa a um projeto real: não há como gravar em produção.
 */
import { pathToFileURL } from 'node:url';
import { DEMO_ADMIN, DEMO_EVENT, DEMO_GIFTS, DEMO_OUTSIDER } from './demo-data.mjs';

const PROJECT = 'demo-cha';
const FIRESTORE = 'http://127.0.0.1:8080';
const documents = (project) => `projects/${project}/databases/(default)/documents`;
const AUTH = 'http://127.0.0.1:9099';

/** O token "owner" só existe no emulador e ignora as regras. */
async function call(url, method, body) {
  const response = await fetch(url, {
    method,
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (response.ok) return;
  const text = await response.text();
  if (!text.includes('DUPLICATE_LOCAL_ID') && !text.includes('EMAIL_EXISTS')) throw new Error(`${method} ${url}: ${response.status} ${text}`);
}

function encode(value) {
  if (value === null) return { nullValue: null };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (typeof value === 'number') return { integerValue: String(value) };
  return { stringValue: value };
}

const write = (project, path, data) =>
  call(`${FIRESTORE}/v1/${documents(project)}/${path}`, 'PATCH', {
    fields: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, encode(value)])),
  });

const createUser = ({ uid, email, password }) =>
  call(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts`, 'POST', { localId: uid, email, password });

/** @param {{ gifts?: typeof DEMO_GIFTS, event?: typeof DEMO_EVENT | null, project?: string }} [data] */
export async function seed({ gifts = DEMO_GIFTS, event = DEMO_EVENT, project = PROJECT } = {}) {
  await call(`${FIRESTORE}/emulator/v1/${documents(project)}`, 'DELETE');
  const now = new Date();
  await Promise.all([
    createUser(DEMO_ADMIN),
    createUser(DEMO_OUTSIDER),
    write(project, `admins/${DEMO_ADMIN.uid}`, { email: DEMO_ADMIN.email }),
    event && write(project, 'settings/event', { ...event, updatedAt: now }),
    ...gifts.map((gift, index) =>
      write(project, `gifts/demo-${index + 1}`, {
        ...gift,
        reservedAt: gift.reservedBy ? now : null,
        createdAt: now,
        updatedAt: now,
        order: index + 1,
      }),
    ),
  ]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await seed();
  console.log(`Emulador pronto com ${DEMO_GIFTS.length} presentes.`);
  console.log(`Painel: http://localhost:5173/admin  (${DEMO_ADMIN.email} / ${DEMO_ADMIN.password})`);
}
