import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const api = 'http://127.0.0.1:3302';
const proofPath = process.env.REVIEW_SCREENSHOTS;
const redesigned = process.env.VITE_STOREFRONT_REDESIGN === 'true';
const brl = amount => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount);

async function proof(page, info, view) {
  if (!proofPath) return;
  await mkdir(proofPath, { recursive: true });
  await page.evaluate(async () => {
    const visible = [...document.images].filter(image => {
      const box = image.getBoundingClientRect();
      return box.top < innerHeight && box.bottom > 0;
    });
    await Promise.allSettled(visible.map(image => image.decode()));
  });
  const theme = redesigned ? 'depois' : 'classico';
  await page.screenshot({ path: join(proofPath, `${theme}-${info.project.name}-${view}.png`), animations: 'disabled' });
}

async function operator(request) {
  const response = await request.post(`${api}/auth/login`, {
    data: { username: 'operador-e2e', password: 'senha-exclusiva-do-teste' },
  });
  expect(response.ok()).toBeTruthy();
  return { Authorization: `Bearer ${(await response.json()).token}` };
}

async function configureCampaign(request, headers, patch = {}) {
  const admin = await request.get(`${api}/promocoes/admin`, { headers });
  expect(admin.ok()).toBeTruthy();
  const { settings } = await admin.json();
  const response = await request.put(`${api}/promocoes/admin`, {
    headers, data: {
      ...settings, enabled: true, name: 'Black Friday', discountBps: 1000,
      startsAt: new Date(Date.now() - 3_600_000).toISOString(),
      endsAt: new Date(Date.now() + 3_600_000).toISOString(),
      excludedCategories: ['Bebidas'], excludedProductIds: [], reviewedComboIds: [],
      bannerDesktop: null, bannerMobile: null, bannerAlt: '', ...patch,
    },
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

test('adicionais aparecem e entram no carrinho quando a API de promoções retorna 404', async ({ page, request }) => {
  const headers = await operator(request);
  await configureCampaign(request, headers, { enabled: false });
  const liveOptions = await (await request.get(`${api}/promocoes`)).json();
  const optionCount = Object.values(liveOptions.extraOptions).flat().length;
  await page.clock.setFixedTime(new Date('2026-11-27T22:30:00Z'));
  const promotionUrl = `${api}/promocoes`;
  await page.route(promotionUrl, route => route.fulfill({
    status: 404, headers: { 'access-control-allow-origin': '*' }, body: 'Cannot GET /promocoes',
  }));
  const unavailable = page.waitForResponse(response => response.url() === promotionUrl && response.status() === 404);
  await page.goto('/');
  await unavailable;

  await page.getByRole('button', { name: 'Escolher Cheese' }).click();
  const product = page.getByRole('dialog', { name: 'Cheese' });
  await expect(product.getByRole('heading', { name: 'Adicionais' })).toBeVisible();
  await expect(product.getByRole('checkbox')).toHaveCount(optionCount);
  await product.getByText('Bacon', { exact: true }).click();
  await expect(product.getByRole('checkbox', { name: /^Bacon/ })).toBeChecked();
  await expect(product.getByText(brl(68.90), { exact: true })).toBeVisible();
  await product.getByRole('button', { name: 'Adicionar ao pedido' }).click();
  await page.getByRole('button', { name: 'Ver carrinho com 1 item' }).click();
  const cart = page.getByRole('dialog', { name: 'Seu carrinho' });
  await expect(cart.getByText('Bacon', { exact: true })).toBeVisible();
  await expect(cart).toContainText(brl(68.90));
});

test('vitrine, produto, carrinho misto, revalidação e referência', async ({ page, request }, info) => {
  const headers = await operator(request);
  await configureCampaign(request, headers);
  await page.clock.setFixedTime(new Date('2026-11-27T22:30:00Z'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.waUrls = [];
    window.open = url => { window.waUrls.push(url); return null; };
  });
  await page.goto('/');
  await expect(page.getByText('em todo o site, exceto bebidas.', { exact: false })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ofertas Black Friday' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await proof(page, info, 'home');

  const catalog = page.getByRole('region', { name: 'Hambúrgueres', exact: true });
  const cheese = catalog.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Cheese', exact: true }) });
  await expect(cheese).toContainText(brl(53.91));
  await expect(cheese.locator('del')).toHaveText(brl(59.90));
  const drink = page.getByRole('region', { name: 'Bebidas', exact: true }).getByRole('article');
  await expect(drink).toContainText(brl(30));
  await expect(drink.locator('del')).toHaveCount(0);
  await expect(page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Combo kids' }) }).locator('del')).toHaveCount(0);
  await catalog.scrollIntoViewIfNeeded();
  await proof(page, info, 'catalogo');

  const cheeseButton = cheese.getByRole('button', { name: 'Escolher Cheese' });
  await cheeseButton.click();
  const product = page.getByRole('dialog', { name: 'Cheese' });
  await expect(product).toBeVisible();
  await expect(product.getByText('10% de desconto Black Friday')).toBeAttached();
  await proof(page, info, 'produto');
  await page.keyboard.press('Escape');
  await expect(product).toHaveCount(0);
  await expect(cheeseButton).toBeFocused();
  await cheeseButton.click();
  await product.getByRole('button', { name: 'Aumentar quantidade' }).click();
  await product.getByRole('button', { name: 'Adicionar ao pedido' }).click();
  await drink.getByRole('button', { name: 'Escolher Refrigerante' }).click();
  await page.getByRole('button', { name: 'Adicionar ao pedido' }).click();
  await page.getByRole('button', { name: /Ver carrinho com 3 itens/ }).click();
  const cart = page.getByRole('dialog', { name: 'Seu carrinho' });
  await expect(cart).toContainText(brl(107.82));
  await expect(cart).toContainText(brl(137.82));
  await expect(cart).toContainText(brl(11.98));
  await proof(page, info, 'carrinho');
  await cart.getByLabel('Seu nome').fill('Cliente de teste');
  await cart.getByLabel('Tipo de entrega').selectOption('entrega');
  await cart.getByLabel('Endereço e número').fill('Rua de teste, 10');
  await cart.getByLabel('Bairro').fill('Centro');
  await cart.getByLabel('Complemento').fill('Apto 2');
  await expect(cart.getByText('Frete a combinar com a loja.')).toBeVisible();
  await cart.getByLabel('Forma de pagamento').scrollIntoViewIfNeeded();
  await proof(page, info, 'checkout');

  await configureCampaign(request, headers, { enabled: false });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(cart).toContainText(brl(149.80));
  await expect(cart.getByRole('button', { name: 'Confirmar preço e abrir WhatsApp' })).toBeVisible();
  expect(await page.evaluate(() => window.waUrls)).toEqual([]);
  await cart.getByRole('button', { name: 'Confirmar preço e abrir WhatsApp' }).click();
  await expect(cart.getByRole('heading', { name: 'Pedido preparado' })).toBeVisible();
  const link = await cart.getByRole('link', { name: 'Abrir WhatsApp' }).getAttribute('href');
  const message = new URL(link).searchParams.get('text');
  expect(message).toMatch(/^📢 \*NOVO PEDIDO - \d{2}\/\d{2}\/\d{4}\* 📢/);
  expect(message).toContain(`🍽️ Pedido:\n🍔 *Cheese*\n📦 Quantidade: *2*\n💰 Valor: *${brl(119.80)}*\n────────────────────`);
  expect(message).toContain(`*🧾 Total: ${brl(149.80)}*`);
  expect(message).toContain('🙍‍♂️ Cliente: Cliente de teste');
  expect(message).toContain('📍 Entrega: Rua de teste, 10, Centro - Apto 2\nFrete a combinar com a loja.');
  expect(message).toContain('💳 Pagamento: PIX');
  const reference = /Referência: ([a-f0-9-]+)/.exec(message)[1];
  const confirmed = await request.get(`${api}/pedidos/referencia/${reference}`, { headers });
  expect((await confirmed.json()).totalCents).toBe(14980);
  await expect(page.getByText('em todo o site, exceto bebidas.', { exact: false })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('admin, upload responsivo, busca e redução de movimento', async ({ page, request }, info) => {
  const headers = await operator(request);
  await configureCampaign(request, headers);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(token => localStorage.setItem('token', token), headers.Authorization.split(' ')[1]);
  await page.goto('/admin/promocoes');
  await expect(page.getByRole('heading', { name: 'Marketing / Promoções' })).toBeVisible();
  await expect(page.getByText('Combo com bebida')).toBeVisible();
  for (const [label, width, height] of [['desktop', 720, 300], ['mobile', 300, 375]]) {
    const encoded = await page.evaluate(([w, h]) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const context = canvas.getContext('2d');
      context.fillStyle = '#5d1114';
      context.fillRect(0, 0, w, h);
      return canvas.toDataURL().split(',')[1];
    }, [width, height]);
    await page.getByLabel(`Imagem ${label}`).setInputFiles({
      name: `${label}.png`, mimeType: 'image/png', buffer: Buffer.from(encoded, 'base64'),
    });
  }
  await expect(page.getByRole('img', { name: 'Imagem desktop' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Imagem mobile' })).toBeVisible();
  await page.getByLabel('Texto alternativo da arte').fill('Arte de teste da promoção');
  if (info.project.name === 'mobile') await page.getByLabel('Apresentação da arte').selectOption('image');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Salvar campanha' }).click();
  await expect(page.getByText('Configuração salva.')).toBeVisible();
  await page.goto('/');
  const banner = page.getByRole('img', { name: 'Arte de teste da promoção' });
  await expect(banner).toBeVisible();
  await expect.poll(() => banner.evaluate(img => img.currentSrc)).toContain(info.project.name === 'mobile' ? '/banner/mobile' : '/banner/desktop');
  await expect.poll(() => banner.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  const hero = page.locator(redesigned ? '.lb-hero-scene' : '.store-hero');
  await expect(hero).toHaveCSS('background-image', redesigned ? /fachada-cardapio/ : /Capa.jpg/);
  await page.getByRole('link', { name: /Ver ofertas/ }).filter({ has: banner }).click();
  await expect(page.getByRole('heading', { name: 'Ofertas Black Friday' })).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Buscar no cardápio' });
  await page.getByRole('link', { name: 'Buscar no cardápio' }).click();
  await expect(search).toBeFocused();
  await search.fill('picles');
  await expect(page.getByRole('heading', { name: 'American', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cheese', exact: true })).toHaveCount(0);
  await expect(page).toHaveURL(/q=picles/);
  await search.clear();
  const offersOnly = page.getByLabel('Só ofertas Black Friday');
  await offersOnly.click();
  await expect(offersOnly).toBeChecked();
  await expect(page.getByRole('article').filter({ hasText: 'Refrigerante' })).toHaveCount(0);
  await expect(page.locator('body')).toBeVisible();
  expect(await page.evaluate(() => performance.getEntriesByType('resource')
    .some(entry => entry.name.includes('/storefront/motion')))).toBe(false);
});

test('menu lateral fecha e navega em desktop e mobile', async ({ page, request }) => {
  const headers = await operator(request);
  await configureCampaign(request, headers);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ofertas Black Friday' })).toBeVisible();

  const trigger = page.locator('button[aria-label="Abrir menu"]');
  const menu = page.getByRole('dialog', { name: 'Menu', exact: true });
  await trigger.press('Enter');
  await expect(menu.getByRole('button', { name: 'Fechar menu' })).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const categoryMenu = menu.getByRole('region', { name: 'Categorias do cardápio' });
  const categoryLinks = categoryMenu.getByRole('link');
  await expect(categoryLinks.locator('span:not([aria-hidden])')).toHaveText([
    'Combos', 'Hambúrgueres', 'Camarão', 'Duplos', 'Agridoces', 'Agridoces com geleia',
    'À la minuta', 'Doces', 'Petiscos', 'Bebidas',
  ]);
  await expect(categoryLinks.locator('[aria-hidden="true"]')).toHaveText([
    '🍱', '🍛', '🦐', '🥘', '🍖', '🍯', '🍱', '🍮', '🍟', '🥤',
  ]);
  expect(await categoryLinks.evaluateAll(links => links.map(link => link.hash)))
    .toEqual(Array.from({ length: 10 }, (_, index) => `#categoria-${index + 1}`));
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await menu.getByRole('link', { name: 'Ofertas Black Friday' }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/#ofertas$/);
  await expect(page.getByRole('heading', { name: 'Ofertas Black Friday' })).toBeFocused();

  await trigger.click();
  await menu.getByRole('link', { name: 'Retirada' }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/#retirada$/);
  await expect(page.locator('#retirada')).toBeVisible();

  await page.getByRole('searchbox', { name: 'Buscar no cardápio' }).fill('Cheese');
  await expect(page).toHaveURL(/\?q=Cheese/);
  await trigger.click();
  await categoryMenu.getByRole('link', { name: 'Bebidas', exact: true }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/\/#categoria-10$/);
  const drinksHeading = page.getByRole('heading', { name: 'Bebidas', exact: true });
  await expect(drinksHeading).toBeFocused();
  await expect(drinksHeading.locator('[aria-hidden="true"]')).toHaveText('🥤');
  await expect(page.getByRole('heading', { name: 'Refrigerante', exact: true })).toBeVisible();

  await trigger.click();
  await categoryMenu.getByRole('link', { name: 'Camarão', exact: true }).click();
  await expect(page).toHaveURL(/#categoria-3$/);
  await expect(page.getByRole('heading', { name: 'Camarão', exact: true })).toBeFocused();
  await expect(page.getByText('Não há itens disponíveis nesta categoria no momento.')).toBeVisible();
});

test('layout cabe de 320 a 1440 px', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'desktop');
  const headers = await operator(request);
  await configureCampaign(request, headers);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ofertas Black Friday' })).toBeVisible();
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 720, height: 500 });
  await page.locator('html').evaluate(node => { node.style.zoom = '2'; });
  const overflow = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    elements: [...document.body.querySelectorAll('*')].filter(node => node.getBoundingClientRect().right > innerWidth + 1)
      .slice(0, 10).map(node => [node.tagName, node.className.toString()]),
  }));
  expect(overflow.width, JSON.stringify(overflow.elements)).toBeLessThanOrEqual(720);
});
