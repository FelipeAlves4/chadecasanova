import { DEMO_OUTSIDER } from '../../scripts/demo-data.mjs';
import { card, expect, expectAccessible, expectNoSideScroll, signIn, test } from './fixtures';

test('protege o painel', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole('heading', { name: 'Painel dos anfitriões' })).toBeVisible();
  await expectAccessible(page);
  await signIn(page, { email: 'anfitria@example.com', password: 'errada' });
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha incorretos.');
});

test('recusa conta autenticada que não é administradora', async ({ page }) => {
  await signIn(page, DEMO_OUTSIDER);
  await expect(page.getByRole('heading', { name: 'Esta conta não tem acesso ao painel' })).toBeVisible();
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByRole('button', { name: 'Sair e usar outra conta' }).click();
  await expect(page.getByLabel('E-mail')).toBeVisible();
});

test('cadastra, edita e exclui um presente', async ({ page }) => {
  await signIn(page);
  await expect(page.getByLabel('Visão geral')).toContainText('17%');
  await expectNoSideScroll(page);
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Cadastrar presente' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Cadastrar presente' }).click();
  await expect(dialog.getByText('Escreva o nome do presente.')).toBeVisible();
  await dialog.getByLabel('Nome do presente').fill('Tapete');
  await dialog.getByLabel('Categoria').selectOption('Criar outra categoria');
  await dialog.getByLabel('Nome da nova categoria').fill('Sala');
  await dialog.getByLabel('Link da loja (opcional)').fill('example.com/tapete');
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Cadastrar presente' }).click();
  await expect(page.getByText('Presente cadastrado')).toBeVisible();
  await expect(card(page, 'Tapete')).toContainText('Sala');

  await page.getByRole('button', { name: 'Editar Tapete' }).click();
  await expect(dialog.getByLabel('Link da loja (opcional)')).toHaveValue('https://example.com/tapete');
  await dialog.getByLabel('Nome do presente').fill('Tapete redondo');
  await dialog.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(card(page, 'Tapete redondo')).toBeVisible();

  await page.getByRole('button', { name: 'Excluir Tapete redondo' }).click();
  await dialog.getByRole('button', { name: 'Voltar' }).click();
  await expect(card(page, 'Tapete redondo')).toBeVisible();
  await page.getByRole('button', { name: 'Excluir Tapete redondo' }).click();
  await dialog.getByRole('button', { name: 'Excluir presente' }).click();
  await expect(card(page, 'Tapete redondo')).toHaveCount(0);
});

test('cancela uma reserva e o convidado vê o presente livre', async ({ page, context }) => {
  const guest = await context.newPage();
  await guest.goto('/');
  await expect(card(guest, 'Jogo de panelas')).toContainText('Tia Lúcia');
  await signIn(page);
  await page.getByRole('button', { name: 'Cancelar reserva de Jogo de panelas' }).click();
  await expect(page.getByRole('dialog')).toContainText('deixa de estar no nome de Tia Lúcia');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar reserva' }).click();
  await expect(page.getByText('Reserva cancelada')).toBeVisible();
  await expect(guest.getByRole('button', { name: 'Reservar Jogo de panelas' })).toBeVisible();
});

test('cadastra vários presentes e renomeia uma categoria', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Cadastrar vários' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nomes dos presentes').fill('- Varal\n- Cesto\nCafeteira');
  await expect(dialog).toContainText('não serão repetidos: Cafeteira');
  await dialog.getByLabel('Categoria').selectOption('Organização');
  await dialog.getByRole('button', { name: 'Cadastrar 2 presentes' }).click();
  await expect(page.getByText('2 presentes cadastrados')).toBeVisible();
  await expect(card(page, 'Varal')).toContainText('Organização');

  await page.getByRole('button', { name: 'Renomear categoria' }).click();
  await dialog.getByLabel('Categoria atual').selectOption('Organização');
  await dialog.getByLabel('Novo nome').fill('Lavanderia');
  await dialog.getByRole('button', { name: 'Renomear categoria' }).click();
  await expect(card(page, 'Cesto')).toContainText('Lavanderia');
});

test('salva as informações do evento e atualiza a página pública', async ({ page, context }) => {
  const guest = await context.newPage();
  await guest.goto('/');
  await signIn(page);
  await page.getByRole('button', { name: 'Evento' }).click();
  await page.getByLabel('Nome dos anfitriões').fill('Lia');
  await page.getByLabel('Título do evento').fill('A casa nova da Lia');
  await page.getByLabel('Data do evento (opcional)').fill('2027-05-01');
  await page.getByLabel('Endereço da imagem de capa (opcional)').fill('');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Salvar informações' }).click();
  await expect(page.getByText('Informações do evento salvas')).toBeVisible();
  await expect(guest.getByRole('heading', { level: 1 })).toHaveText('A casa nova da Lia');
  await expect(guest.getByText('sábado, 1 de maio de 2027')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Evento' }).click();
  await expect(page.getByLabel('Nome dos anfitriões')).toHaveValue('Lia');
});
