import { seed } from '../../scripts/seed.mjs';
import { card, expect, expectAccessible, expectNoSideScroll, reserve, test } from './fixtures';

test('mostra o convite e a lista', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chá de casa nova');
  await expect(page.getByText('sábado, 20 de março de 2027')).toBeVisible();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(12);
  await expect(card(page, 'Jogo de panelas')).toContainText('Reservado por Tia Lúcia');
  await expect(card(page, 'Jogo de panelas').getByRole('button')).toHaveCount(0);
  await expect(page).toHaveTitle('Chá de casa nova de Marina e Rafael');
  await expectNoSideScroll(page);
  await expectAccessible(page);
});

test('reserva um presente e outro convidado vê na hora', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.getByRole('button', { name: 'Reservar Cafeteira' })).toBeVisible();

  await page.goto('/');
  await page.getByRole('button', { name: 'Reservar Cafeteira' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Seu nome vai aparecer na lista para todos os convidados.');
  await expect(page.getByLabel('Seu nome')).toBeFocused();
  await expectAccessible(page);
  await page.getByLabel('Seu nome').fill('  Ana   Paula ');
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(dialog).toContainText('Obrigado, Ana Paula! O presente Cafeteira está reservado em seu nome.');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Voltar para a lista' }).click();

  await expect(card(page, 'Cafeteira')).toContainText('Reservado por Ana Paula');
  await expect(card(page, 'Cafeteira')).toBeFocused();
  await expect(card(other, 'Cafeteira')).toContainText('Reservado por Ana Paula');

  // O segundo presente já vem com o nome preenchido.
  await page.getByRole('button', { name: 'Reservar Talheres' }).click();
  await expect(page.getByLabel('Seu nome')).toHaveValue('Ana Paula');
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(dialog).toContainText('Talheres está reservado');
  await page.reload();
  await expect(card(page, 'Talheres')).toContainText('Ana Paula');
});

test('avisa quem está com o formulário aberto quando outra pessoa reserva', async ({ page, context }) => {
  const other = await context.newPage();
  await page.goto('/');
  await other.goto('/');
  await page.getByRole('button', { name: 'Reservar Air fryer' }).click();
  await reserve(other, 'Air fryer', 'Beto');
  await expect(page.getByRole('dialog')).toContainText('Air fryer já está reservado em nome de Beto.');
  await page.getByRole('button', { name: 'Escolher outro presente' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test.describe('disputa', () => {
  test.use({ allowForbidden: true });
  test('duas confirmações simultâneas geram uma única reserva', async ({ page, context }) => {
  const other = await context.newPage();
  for (const [tab, name] of [[page, 'Ana'], [other, 'Beto']] as const) {
    await tab.goto('/');
    await tab.getByRole('button', { name: 'Reservar Assadeiras' }).click();
    await tab.getByLabel('Seu nome').fill(name);
  }
  await Promise.all([page, other].map((tab) => tab.getByLabel('Seu nome').press('Enter')));
  const texts = await Promise.all(
    [page, other].map(async (tab) => {
      const dialog = tab.getByRole('dialog');
      // O emulador às vezes trava o documento por até 10 s depois de recusar uma gravação.
      await expect(dialog).toContainText(/está reservado em seu nome|já está reservado em nome de/, { timeout: 20_000 });
      return dialog.innerText();
    }),
  );
  expect(texts.filter((text) => text.includes('em seu nome'))).toHaveLength(1);
  });
});

test('explica nomes inválidos sem fechar o formulário', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reservar Cafeteira' }).click();
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByRole('alert')).toHaveText('Escreva seu nome para reservar.');
  await page.getByLabel('Seu nome').fill('A');
  await page.getByLabel('Seu nome').press('Enter');
  await expect(page.getByRole('alert')).toContainText('pelo menos 2 letras');
  await expect(page.getByLabel('Seu nome')).toHaveAttribute('aria-invalid', 'true');
});

test('filtra e busca presentes', async ({ page }) => {
  await page.goto('/');
  const items = page.getByRole('main').getByRole('listitem');
  await expect(items).toHaveCount(12);
  await page.getByRole('button', { name: 'Reservados' }).click();
  await expect(items).toHaveCount(2);
  await page.getByRole('button', { name: 'Disponíveis' }).click();
  await expect(items).toHaveCount(10);
  await page.getByLabel('Categoria').selectOption('Mesa posta');
  await expect(items).toHaveCount(3);
  await page.getByLabel('Buscar presente pelo nome').fill('cafeteira');
  await expect(page.getByText('Nenhum presente combina com essa busca.')).toBeVisible();
  await page.getByRole('button', { name: 'Ver a lista completa' }).click();
  await expect(items).toHaveCount(12);
  await page.getByLabel('Buscar presente pelo nome').fill('UTENSILIOS');
  await expect(items).toHaveCount(1);
});

test('funciona só com o teclado', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Reservar Cafeteira' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Seu nome')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(button).toBeFocused();
});

test('troca fotos quebradas pelo ícone da categoria', async ({ page, context }) => {
  await context.route('https://images.unsplash.com/**', (route) => route.abort());
  await page.goto('/');
  await expect(card(page, 'Cafeteira').getByTestId('sem-foto')).toBeVisible();
});

test('mostra lista vazia e evento ainda sem informações', async ({ page, project }) => {
  await seed({ gifts: [], event: null, project });
  await page.goto('/');
  await expect(page.getByText('A lista ainda está sendo preparada.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chá de casa nova');
});

test('tem prévia para o WhatsApp no HTML, sem depender de JavaScript', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('property="og:title" content="Chá de casa nova"');
  expect(html).toContain('property="og:image" content="http://localhost:4173/og-image.jpg"');
  expect(html).not.toContain('%OG_');
  const image = await request.get('/og-image.jpg');
  expect(image.headers()['content-type']).toBe('image/jpeg');
  expect((await image.body()).length).toBeLessThan(300_000);
});
