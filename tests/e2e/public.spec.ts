import { expect, test } from '@playwright/test';

test('landing, navegação pública e proteção de rotas em 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entenda para onde seu dinheiro vai.' })).toBeVisible();
  await expect(page.getByRole('img', { name: /Comida 45 por cento, Lazer 32 por cento e Outros 23 por cento/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Criar conta' })).toHaveCount(3);
  await expect(page.getByRole('link', { name: 'Meu Dinheiro' })).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Sua conta e seus dados' })).toBeVisible();
  await expect(page.getByText('Cada conta acessa somente os próprios lançamentos.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'dinheiromeu946@gmail.com' })).toHaveAttribute('href', 'mailto:dinheiromeu946@gmail.com');
  const themeToggle = page.getByRole('button', { name: 'Modo escuro' });
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(245, 247, 242)');
  await themeToggle.click();
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  for (const width of [360, 390, 690, 768, 940, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `sem rolagem horizontal em ${width}px`)
      .toBe(width);
  }
  await page.getByRole('link', { name: 'Criar conta' }).first().click();
  await expect(page.getByRole('heading', { name: 'Criar conta' })).toBeVisible();
  await expect(page.getByLabel('E-mail')).toBeVisible();
  await expect(page.getByText(/Não pedimos dados de acesso ao seu banco/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Saiba mais na política de privacidade.' })).toHaveAttribute('href', '/privacidade');
  const password = page.getByLabel('Senha', { exact: true });
  await expect(page.getByText(/Ex\.:/)).toHaveCount(0);
  await password.fill('Acesso82#');
  await expect(page.locator('.password-requirements li[data-met="true"]')).toHaveCount(5);
  await page.reload();
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await page.goto('/app');
  await expect(page).toHaveURL(/\/login\?motivo=acesso/);
  await expect(page.getByRole('main').getByRole('status')).toContainText('Entre na sua conta');
  await page.getByRole('link', { name: 'Esqueci minha senha' }).click();
  await expect(page.getByRole('heading', { name: 'Recuperar senha' })).toBeVisible();
  await page.goto('/privacidade');
  await expect(page.getByText(/hospedada na Vercel/)).toBeVisible();
  await expect(page.getByText(/futura publicação/)).toHaveCount(0);
  await themeToggle.click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(245, 247, 242)');
  expect((await page.request.get('/api/export.csv')).status()).toBe(401);
});

test('PWA oferece instalação e mantém somente recursos públicos disponíveis sem conexão', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /apple-icon\.png/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/capa-meu-dinheiro\.jpg$/);

  const response = await page.request.get('/manifest.webmanifest');
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    icons: expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192', purpose: 'any' }),
      expect.objectContaining({ sizes: '512x512', purpose: 'any' }),
      expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
    ]),
  });

  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.goto('/app');
  await expect(page).toHaveURL(/\/login\?motivo=acesso/);

  const cachedPaths = await page.evaluate(async () => {
    const ownCaches = (await caches.keys()).filter(key => key.startsWith('meu-dinheiro-offline-'));
    const requests = await Promise.all(ownCaches.map(async key => (await caches.open(key)).keys()));
    return requests.flat().map(request => new URL(request.url).pathname).sort();
  });
  expect(cachedPaths).toEqual(['/icons/meu-dinheiro-192.png', '/offline.html']);

  await context.setOffline(true);
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Você está sem conexão' })).toBeVisible();
  await expect.poll(() => page.getByRole('img', { name: 'Meu Dinheiro' }).evaluate(
    (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
  )).toBe(true);
  await context.setOffline(false);
  await page.getByRole('link', { name: 'Tentar novamente' }).click();
  await expect(page).toHaveURL(/\/login\?motivo=acesso/);
});
