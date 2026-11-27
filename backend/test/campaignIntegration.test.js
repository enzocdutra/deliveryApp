import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import express from 'express';
import jwt from 'jsonwebtoken';

test('PostgreSQL e API: campanha, cotação, revisão e referência do WhatsApp', {
  skip: !process.env.TEST_DATABASE_URL && 'Defina TEST_DATABASE_URL para um PostgreSQL de teste.',
}, async (t) => {
  const url = new URL(process.env.TEST_DATABASE_URL);
  const provisioner = new Pool({ connectionString: url.toString() });
  const schema = `test_bf_${randomUUID().replaceAll('-', '')}`;
  await provisioner.query(`CREATE SCHEMA ${schema}`);
  t.after(async () => {
    await provisioner.query(`DROP SCHEMA ${schema} CASCADE`);
    await provisioner.end();
  });
  url.searchParams.set('options', `-c search_path=${schema}`);
  process.env.DATABASE_URL = url.toString();
  process.env.JWT_SECRET = 'test-only-key';
  process.env.STORE_OPERATOR_IDS = '7';
  const { default: pool, setupDatabase } = await import('../config/db.js');
  const { default: promotionRoutes } = await import('../routes/promotionRoutes.js');
  const { default: productRoutes } = await import('../routes/productRoutes.js');
  const { createOrderRouter } = await import('../routes/orderRoutes.js');
  const { campaignDefaults } = await import('../services/promotionPricing.js');
  await setupDatabase();
  t.after(() => pool.end());
  await pool.query(`
    INSERT INTO produtos (id, nome, descricao, preco, categoria) VALUES
    (11, 'Cheese', 'Hambúrguer', 100.00, 'Normais'),
    (12, 'Lata', 'Refrigerante', 30.00, 'Bebidas'),
    (13, 'Kids', 'Hambúrguer e refrigerante', 30.00, 'Combos'),
    (14, 'Almoço', 'Hambúrguer', 59.90, 'Normais'),
    (15, 'Água', 'Água', 100.00, 'Bebidas/Águas'),
    (16, 'Nova opção', 'A revisar', 100.00, 'Nova categoria'),
    (17, 'Combo', 'Hambúrguer e fritas', 100.00, 'Combos')
  `);
  const app = express();
  app.use(express.json());
  app.use('/produtos', productRoutes);
  app.use('/promocoes', promotionRoutes);
  app.use('/pedidos', createOrderRouter({ isTakingOrders: () => true }));
  const listener = await new Promise(resolve => { const server = app.listen(0, '127.0.0.1', () => resolve(server)); });
  t.after(() => new Promise(resolve => listener.close(resolve)));
  const token = id => jwt.sign({ id }, process.env.JWT_SECRET);
  async function api(path, body, method = body ? 'POST' : 'GET', id) {
    const response = await fetch(`http://127.0.0.1:${listener.address().port}${path}`, {
      method, headers: { 'Content-Type': 'application/json', ...(id ? { Authorization: `Bearer ${token(id)}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: response.status, cache: response.headers.get('cache-control'), data: await response.json() };
  }

  assert.equal((await api('/promocoes')).data.campaign, null);
  assert.equal((await api('/promocoes/admin')).status, 401);
  assert.equal((await api('/promocoes/admin', undefined, 'GET', 9)).status, 403);
  assert.equal((await api('/produtos/11', { preco: 1 }, 'PUT', 9)).status, 403);
  const now = Date.now();
  const settings = { ...campaignDefaults, enabled: true, version: 0, startsAt: new Date(now - 60000).toISOString(),
    endsAt: new Date(now + 60000).toISOString(), reviewedComboIds: [17] };
  assert.equal((await api('/promocoes/admin', { ...settings, reviewedComboIds: [13] }, 'PUT', 7)).status, 400);
  const invalidFile = { data: 'data:image/png;base64,AAAAAA==', width: 1, height: 1 };
  assert.equal((await api('/promocoes/admin', { ...settings, bannerDesktop: invalidFile, bannerAlt: 'Teste' }, 'PUT', 7)).status, 400);
  assert.equal((await api('/promocoes/admin', settings, 'PUT', 7)).status, 200);
  assert.equal((await api('/promocoes/admin', settings, 'PUT', 7)).status, 409);
  assert.equal((await api('/promocoes')).data.campaign.discountBps, 1000);
  const catalog = await api('/produtos/');
  assert.equal(catalog.cache, 'no-store');
  assert.equal(catalog.data.find(item => item.id === 11).preco, '100.00');
  assert.equal((await api('/produtos/11')).data.pricing.finalCents, 9000);
  assert.equal((await api('/produtos/categoria/Normais')).data.find(item => item.id === 14).pricing.finalCents, 5391);
  assert.equal((await api('/produtos/12')).data.pricing.finalCents, 3000);
  assert.equal((await api('/produtos/15')).data.pricing.promotionId, null);
  assert.equal((await api('/produtos/16')).data.pricing.promotionId, null);
  assert.equal((await api('/produtos/17')).data.pricing.finalCents, 9000);
  await pool.query("UPDATE produtos SET descricao = 'Hambúrguer e nuggets' WHERE id = 17");
  assert.equal((await api('/produtos/17')).data.pricing.promotionId, null);
  assert.deepEqual((await api('/promocoes/admin', undefined, 'GET', 7)).data.settings.reviewedComboIds, []);

  const lines = [{ productId: 11, quantity: 1, preco: 0.01 }, { productId: 12, quantity: 1, discountCents: 3000 }];
  const quote = (await api('/pedidos/cotacao', { lines })).data;
  assert.equal(quote.originalCents, 13000);
  assert.equal(quote.totalCents, 12000);
  assert.equal(quote.discountCents, 1000);
  assert.equal(quote.expiresAtMs, Date.parse(settings.endsAt));
  const request = { requestId: randomUUID(), lines, quoteToken: quote.quoteToken, expiresAtMs: quote.expiresAtMs, totalCents: 1 };

  const [one, two] = await Promise.all([api('/pedidos/preparar', request), api('/pedidos/preparar', request)]);
  assert.equal(one.status, 200);
  assert.deepEqual(two.data, one.data);
  assert.equal(one.data.totalCents, 12000);
  assert.equal((await api('/pedidos/preparar', { ...request, lines: [lines[0]] })).status, 409);

  assert.equal((await api('/promocoes/admin', { ...settings, version: 1, enabled: false }, 'PUT', 7)).status, 200);
  assert.equal((await api('/promocoes')).data.campaign, null);
  assert.equal((await api('/produtos/11')).data.pricing.promotionId, null);
  const stale = await api('/pedidos/preparar', { ...request, requestId: randomUUID() });
  assert.equal(stale.status, 409);
  assert.equal(stale.data.quote.totalCents, 13000);
  assert.equal((await api('/pedidos/preparar', request)).data.totalCents, 12000);
  assert.equal((await api(`/pedidos/referencia/${request.requestId}`)).status, 401);
  const history = await api(`/pedidos/referencia/${request.requestId}`, undefined, 'GET', 7);
  assert.equal(history.data.totalCents, 12000);
  assert.equal((await api('/promocoes/admin', undefined, 'GET', 7)).data.log.length, 2);
});

