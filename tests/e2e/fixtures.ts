import { AxeBuilder } from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';
import { DEMO_ADMIN } from '../../scripts/demo-data.mjs';
import { seed } from '../../scripts/seed.mjs';

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqGr4DwADBQGAyx9qzQAAAABJRU5ErkJggg==', 'base64');

/** Reinicia os dados, isola a internet e reprova qualquer erro no console (inclusive de CSP). */
export const test = base.extend<{ prepared: void; project: string; allowForbidden: boolean }>({
  /** Na disputa por um presente, quem chega depois recebe um 403 das regras. */
  allowForbidden: [false, { option: true }],
  // eslint-disable-next-line no-empty-pattern
  project: async ({}, use, info) => use(`demo-cha-${info.parallelIndex}`),
  prepared: [
    async ({ context, project, allowForbidden }, use) => {
      await seed({ project });
      await context.addInitScript((id) => Object.assign(window, { __demoProject: id }), project);
      const problems: string[] = [];
      context.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
      });
      context.on('weberror', (error) => problems.push(error.error().message));
      await context.route('https://images.unsplash.com/**', (route) => route.fulfill({ contentType: 'image/png', body: PIXEL }));
      await use();
      // Senha errada (400) e fotos bloqueadas de propósito (ERR_FAILED) também aparecem no console.
      const expected = allowForbidden ? /400 \(|ERR_FAILED|403 \(/ : /400 \(|ERR_FAILED/;
      expect(problems.filter((text) => !expected.test(text))).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const card = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) });

export async function reserve(page: Page, gift: string, guest: string) {
  await page.getByRole('button', { name: `Reservar ${gift}` }).click();
  await page.getByLabel('Seu nome').fill(guest);
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
}

export async function signIn(page: Page, account: { email: string; password: string } = DEMO_ADMIN) {
  await page.goto('/admin');
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

export async function expectAccessible(page: Page) {
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'));
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(', ')}`)).toEqual([]);
}

export async function expectNoSideScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}
