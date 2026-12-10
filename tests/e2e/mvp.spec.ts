import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const password = 'Teste-Local-95!';
const newPassword = 'NovaSenha-Local-36!';
const month = '2026-11';
const mailpit = 'http://127.0.0.1:54324';
const api = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

async function expectStatus(page: Page, message: string) {
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: message })).toBeVisible();
}

async function messagesFor(email: string) {
  const response = await fetch(mailpit + '/api/v1/search?query=' + encodeURIComponent('to:' + email));
  if (!response.ok) throw new Error('Mailpit retornou HTTP ' + response.status);
  const body = await response.json() as { messages: { Subject: string; ID: string }[] | null };
  return body.messages ?? [];
}

async function recoveryLink(email: string) {
  let id: string | undefined;
  await expect.poll(async () => {
    id = (await messagesFor(email)).find((message) => message.Subject === 'Redefina sua senha')?.ID;
    return id ?? '';
  }, { timeout: 15_000, message: 'Esperando e-mail do Supabase local no Mailpit' }).not.toBe('');
  const response = await fetch(mailpit + '/api/v1/message/' + id);
  const { HTML } = await response.json() as { HTML: string };
  const match = HTML.match(/href="([^"]+\/auth\/confirm\?[^"]+)"/);
  expect(match).not.toBeNull();
  const url = new URL(match![1].replaceAll('&amp;', '&'));
  expect(url.origin).toBe('http://localhost:3000');
  expect(url.searchParams.get('type')).toBe('recovery');
  return url.href;
}

async function confirmationLink(email: string) {
  let id: string | undefined;
  await expect.poll(async () => {
    id = (await messagesFor(email)).find((message) => message.Subject === 'Confirme seu e-mail do Meu Dinheiro')?.ID;
    return id ?? '';
  }, { timeout: 15_000, message: 'Esperando e-mail de confirmação do Supabase local no Mailpit' }).not.toBe('');
  const response = await fetch(mailpit + '/api/v1/message/' + id);
  const { HTML } = await response.json() as { HTML: string };
  const match = HTML.match(/href="([^\"]+\/auth\/confirm\?[^\"]+)"/);
  expect(match).not.toBeNull();
  const url = new URL(match![1].replaceAll('&amp;', '&'));
  expect(url.origin).toBe('http://localhost:3000');
  expect(url.searchParams.get('type')).toBe('email');
  return url.href;
}

async function createAccount(page: Page, email: string, name: string, opening = false) {
  await page.goto('/cadastro');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: false }).fill(password);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible();
  await page.goto(await confirmationLink(email));
  await expect(page.getByRole('heading', { name: 'Prepare sua conta' })).toBeVisible();
  await page.getByLabel('Nome de exibição').fill(name);
  if (opening) {
    await page.getByLabel('Valor inicial').fill('500,00');
    await page.getByLabel('Data-base').fill('2026-11-01');
  }
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(page.getByRole('heading', { name: 'Olá, ' + name + '!' })).toBeVisible();
}

async function login(page: Page, email: string, secret = password) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(secret);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/app$/);
}

test.beforeAll(() => {
  const parsed = api ? new URL(api) : null;
  if (!key || !parsed || !['127.0.0.1', 'localhost'].includes(parsed.hostname) || parsed.port !== '54321') {
    throw new Error('Configure NEXT_PUBLIC_SUPABASE_URL e a chave pública da stack Supabase local na porta 54321.');
  }
});

test('cadastro exige confirmação por e-mail antes de iniciar o onboarding', async ({ page }) => {
  const email = 'felipe-cadastro-' + randomUUID() + '@example.com';
  await page.goto('/cadastro');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: false }).fill(password);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible();
  await page.goto(await confirmationLink(email));
  await expect(page.getByRole('heading', { name: 'Prepare sua conta' })).toBeVisible();
});

test('cadastro, lançamentos, metas, relatórios, exportação e isolamento no celular', async ({ page, browser }) => {
  const a = 'felipe-a-' + randomUUID() + '@example.com';
  const b = 'felipe-b-' + randomUUID() + '@example.com';
  await createAccount(page, a, 'Felipe', true);
  await expect(page.locator('canvas.dashboard-shader')).toBeVisible();
  const themeToggle = page.getByRole('button', { name: 'Modo escuro' });
  await themeToggle.click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await expect(page.getByRole('heading', { name: 'Nenhum lançamento neste mês' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const addEntry = page.getByRole('link', { name: 'Adicionar lançamento', exact: true });
  await expect(addEntry).toHaveCount(2);
  for (const link of await addEntry.all()) {
    await expect(link.locator(':scope > svg')).toHaveCount(2);
  }
  await addEntry.first().tap();
  await page.getByLabel('Valor em reais').fill('35,90');
  await page.getByLabel('Data', { exact: true }).fill(month + '-30');
  await page.getByLabel('Categoria').selectOption({ label: 'Comida' });
  await page.getByLabel('Descrição').fill('Almoço no centro');
  await page.getByRole('button', { name: 'Salvar lançamento' }).click();
  await expectStatus(page, 'Movimentação registrada.');
  await expect(page.getByText('−R$ 35,90').first()).toBeVisible();
  await expect(page.getByText('R$ 464,10', { exact: true })).toBeVisible();

  const ownerClient = createClient(api, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const signed = await ownerClient.auth.signInWithPassword({ email: a, password });
  expect(signed.error).toBeNull();
  const { data: row, error } = await ownerClient.from('transactions').select('id,amount_cents,occurred_on').single();
  expect(error).toBeNull();
  expect(row).toMatchObject({ amount_cents: 3590, occurred_on: month + '-30' });

  const otherContext = await browser.newContext({ baseURL: 'http://localhost:3000' });
  try {
    const otherPage = await otherContext.newPage();
    await createAccount(otherPage, b, 'Outra pessoa');
    await otherPage.goto('/app/movimentacoes/' + row!.id);
    await expect(otherPage.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
    const otherClient = createClient(api, key, { auth: { persistSession: false, autoRefreshToken: false } });
    expect((await otherClient.auth.signInWithPassword({ email: b, password })).error).toBeNull();
    const read = await otherClient.from('transactions').select('id').eq('id', row!.id);
    const update = await otherClient.from('transactions').update({ description: 'Outro registro' }).eq('id', row!.id).select('id');
    const remove = await otherClient.from('transactions').delete().eq('id', row!.id).select('id');
    for (const result of [read, update, remove]) {
      expect(result.error).toBeNull();
      expect(result.data).toEqual([]);
    }
    expect(await (await otherPage.request.get('/api/export.csv')).text()).not.toContain('Almoço no centro');
  } finally {
    await otherContext.close();
  }

  await page.getByRole('link', { name: 'Extrato', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Extrato', exact: true })).toBeVisible();
  await expect(addEntry.first().locator(':scope > svg')).toHaveCount(2);
  await page.getByLabel('Mês de referência').fill(month);
  await page.getByLabel('Buscar por descrição').fill('almoço');
  await page.getByLabel('Tipo').selectOption('expense');
  const applyFilters = page.getByRole('button', { name: 'Aplicar filtros' });
  await expect(applyFilters.locator(':scope > svg')).toHaveCount(2);
  await applyFilters.tap();
  await expect(page).toHaveURL(/month=2026-11&kind=expense/);
  await page.getByRole('link', { name: 'Almoço no centro' }).click();
  await page.getByLabel('Valor em reais').fill('150,00');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expectStatus(page, 'Movimentação atualizada');
  await expect(page.getByText('−R$ 150,00').first()).toBeVisible();

  await page.getByRole('link', { name: 'Limites', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Limites por categoria', exact: true })).toBeVisible();
  await page.getByLabel('Mês de referência').fill(month);
  await page.getByRole('button', { name: 'Ver mês' }).click();
  await expect(page).toHaveURL(/\/app\/metas\?month=2026-11/);
  await page.getByLabel('Categoria').selectOption({ label: 'Comida' });
  await page.getByLabel('Limite em reais').fill('200,00');
  const saveGoal = page.getByRole('button', { name: 'Salvar limite' });
  await expect(saveGoal.locator(':scope > svg')).toHaveCount(2);
  await saveGoal.tap();
  await expect(page.getByText('75% utilizado', { exact: true })).toBeVisible();

  await page.goto('/app/novo?modo=texto');
  await page.getByLabel('Descreva a movimentação').fill('Apliquei R$ 80,00 em 2026-11-15');
  await page.getByRole('button', { name: 'Gerar prévia' }).click();
  await expect(page.getByRole('heading', { name: 'Revise o lançamento' })).toBeVisible();
  expect((await ownerClient.from('transactions').select('id')).data).toHaveLength(1);
  await page.getByLabel('Categoria').selectOption({ label: 'Aplicação' });
  await page.getByRole('button', { name: 'Confirmar lançamento' }).click();
  await expect(page.getByText('−R$ 150,00').first()).toBeVisible();
  await page.getByRole('link', { name: 'Ver relatórios' }).click();
  await expect(page.getByRole('heading', { name: 'Evolução mensal' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Distribuição de despesas' })).toContainText('Comida');

  await page.getByRole('link', { name: 'Perfil', exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Exportar CSV' }).click();
  const csv = await readFile(await (await downloaded).path(), 'utf8');
  expect(csv).toContain('"Almoço no centro";"150,00"');
  expect(csv).toContain('"Aplicação"');

  await page.goto('/app/movimentacoes?month=' + month);
  await page.getByRole('link', { name: 'Almoço no centro' }).click();
  await page.getByText('Excluir movimentação', { exact: true }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
  await expectStatus(page, 'Movimentação excluída');
  await expect(page.getByRole('link', { name: 'Almoço no centro' })).toHaveCount(0);
  await expect(page.getByText('Despesas R$ 0,00')).toBeVisible();
  await page.goto('/app/configuracoes');
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page, a);

  await page.goto('/app/configuracoes');
  await page.getByText('Solicitar exclusão da conta', { exact: true }).click();
  await page.getByLabel('Digite EXCLUIR para confirmar').fill('EXCLUIR');
  await page.getByLabel('Senha atual').fill(password);
  await page.getByRole('button', { name: 'Excluir minha conta' }).click();
  await expectStatus(page, 'dados ativos foram excluídos');
  expect((await ownerClient.auth.signInWithPassword({ email: a, password })).error).not.toBeNull();
  expect((await page.request.get('/api/export.csv')).status()).toBe(401);
});

test('recuperação por e-mail redefine a senha e permite entrar novamente', async ({ page }) => {
  const email = 'felipe-rec-' + randomUUID() + '@example.com';
  await createAccount(page, email, 'Recuperação');
  await page.goto('/app/configuracoes');
  await page.getByRole('button', { name: 'Sair' }).click();
  await page.getByRole('link', { name: 'Esqueci minha senha' }).click();
  await expect(page.getByRole('heading', { name: 'Recuperar senha' })).toBeVisible();
  await page.getByLabel('E-mail').fill(email);
  await page.getByRole('button', { name: 'Enviar link' }).click();
  await expectStatus(page, 'enviaremos um link');
  await page.goto(await recoveryLink(email));
  await expect(page.getByRole('heading', { name: 'Redefinir senha' })).toBeVisible();
  await page.getByLabel('Nova senha', { exact: true }).fill(newPassword);
  await page.getByLabel('Confirme a nova senha').fill(newPassword);
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expectStatus(page, 'Senha atualizada.');
  await login(page, email, newPassword);
});
