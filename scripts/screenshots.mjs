/** Captura as telas principais em docs/screenshots. Requer "npm run demo" em outro terminal. */
import { mkdirSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';
import { DEMO_ADMIN } from './demo-data.mjs';
import { seed } from './seed.mjs';

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const OUT = 'docs/screenshots';
mkdirSync(OUT, { recursive: true });

const sizes = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { ...devices['iPhone 13'], defaultBrowserType: undefined },
};

const browser = await chromium.launch();
await Promise.all(
  Object.entries(sizes).map(async ([size, options]) => {
    const project = `demo-shots-${size}`;
    await seed({ project });
    const context = await browser.newContext({ ...options, locale: 'pt-BR', reducedMotion: 'reduce' });
    await context.addInitScript((id) => Object.assign(window, { __demoProject: id }), project);
    const page = await context.newPage();
    const shot = (name, extra = {}) => page.screenshot({ path: `${OUT}/${name}-${size}.jpg`, type: 'jpeg', quality: 82, ...extra });

    await page.goto(BASE);
    await page.getByRole('button', { name: 'Reservar Cafeteira' }).waitFor();
    // Percorre a página para carregar as fotos que só aparecem ao rolar.
    for (const item of await page.getByRole('main').getByRole('listitem').all()) await item.scrollIntoViewIfNeeded();
    await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await shot('convite');
    await shot('lista', { fullPage: true });

    await page.getByRole('button', { name: 'Reservar Cafeteira' }).click();
    await page.getByLabel('Seu nome').fill('Ana Paula');
    await shot('reserva');
    await page.getByRole('button', { name: 'Confirmar reserva' }).click();
    await page.getByText('Reserva confirmada').waitFor();
    await shot('confirmacao');

    await page.goto(`${BASE}/admin/login`);
    await page.getByLabel('E-mail').waitFor();
    await shot('login');
    await page.getByLabel('E-mail').fill(DEMO_ADMIN.email);
    await page.getByLabel('Senha', { exact: true }).fill(DEMO_ADMIN.password);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.getByRole('heading', { name: 'Cafeteira' }).waitFor();
    await page.waitForTimeout(800);
    await shot('painel');
    await page.getByRole('button', { name: 'Editar Cafeteira' }).click();
    await page.waitForTimeout(500);
    await shot('painel-presente');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Evento' }).click();
    await page.waitForTimeout(500);
    await shot('painel-evento', { fullPage: true });
  }),
);
await browser.close();
