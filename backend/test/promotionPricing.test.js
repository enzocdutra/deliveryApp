import assert from 'node:assert/strict';
import test from 'node:test';
import { campaignDefaults, campaignStatus, comboFingerprint, discountedCents, eligibility, resolvePrice, toCents } from '../services/promotionPricing.js';
import { issueQuote, matchesQuote, parseCart, priceCart } from '../services/orderPricing.js';

const campaign = { ...campaignDefaults, version: 7, enabled: true, quoteSecret: 'test secret' };
const start = Date.parse(campaign.startsAt);
const end = Date.parse(campaign.endsAt);
const food = { id: 1, nome: 'Cheese', preco: '59.90', categoria: 'Normais' };

test('centavos, arredondamento unitário e limites', () => {
  assert.equal(toCents('100.00'), 10000);
  assert.equal(discountedCents(10000, 1000), 9000);
  assert.equal(discountedCents(5990, 1000), 5391);
  assert.equal(discountedCents(1999, 1000), 1799);
  assert.equal(discountedCents(5, 1000), 5);
  assert.equal(discountedCents(9_999_999_999, 1000), 9_000_000_000 - 1);
  for (const invalid of [-1, 1.5, Infinity, 10_000_000_000]) assert.throws(() => discountedCents(invalid, 1000));
  for (const invalid of [-1, '10.001', 'NaN', '', null]) assert.throws(() => toCents(invalid));
  assert.throws(() => discountedCents(100, 10001));
});

test('vigência inclusiva no início, exclusiva no fim e desativação', () => {
  assert.equal(campaignStatus(campaign, start - 1), 'scheduled');
  assert.equal(campaignStatus(campaign, start), 'active');
  assert.equal(campaignStatus(campaign, end - 1), 'active');
  assert.equal(campaignStatus(campaign, end), 'ended');
  for (const instant of [start - 1, end, end + 1]) {
    assert.equal(resolvePrice(food, campaign, instant).promotionId, null);
    assert.equal(resolvePrice(food, campaign, instant).finalCents, 5990);
  }
  assert.equal(resolvePrice(food, { ...campaign, enabled: false }, start).finalCents, 5990);
});

test('bebidas, descendentes, código legado, produtos excluídos e classificação pendente', () => {
  for (const categoria of ['Bebidas', 'Bebidas > Refrigerantes', 'Bebidas/Cervejas/IPA', 'Águas']) {
    assert.equal(resolvePrice({ ...food, preco: '100.00', categoria }, campaign, start).finalCents, 10000);
    assert.equal(eligibility({ ...food, categoria }, campaign), 'beverage');
  }
  assert.equal(eligibility({ ...food, categoria: 'Camarão' }, campaign), 'eligible');
  assert.equal(eligibility({ ...food, categoria: 'Agridoces com Geleia' }, campaign), 'eligible');
  assert.equal(eligibility({ ...food, categoria: 'Nova categoria' }, campaign), 'unknown_category');
  assert.equal(eligibility(food, { ...campaign, excludedProductIds: [food.id] }), 'excluded_product');
  assert.equal(eligibility({ ...food, categoria: 'Normais/Da casa' }, {
    ...campaign, excludedCategories: ['Normais'],
  }), 'excluded_category');
  assert.equal(eligibility({ ...food, nome: 'Extreme LB' }, campaign), 'inactive');
});

test('combo revisado deixa de participar se a composição mudar e combos mistos ficam fora', () => {
  const combo = { ...food, categoria: 'Combos', descricao: 'Hambúrguer e fritas' };
  const mixed = { ...combo, descricao: 'Hambúrguer + refrigerante' };
  const reviewed = { ...campaign, reviewedComboFingerprints: { [combo.id]: comboFingerprint(combo) } };
  assert.equal(eligibility(combo, campaign), 'review_combo');
  assert.equal(eligibility(combo, reviewed), 'eligible');
  assert.equal(eligibility({ ...combo, descricao: 'Hambúrguer e nuggets' }, reviewed), 'review_combo');
  assert.equal(eligibility(mixed, { ...reviewed, reviewedComboFingerprints: { [mixed.id]: comboFingerprint(mixed) } }), 'mixed_combo');
});

test('cotação inclui extras integrais, quantidades e expira na fronteira', () => {
  const soda = { id: 2, nome: 'Refrigerante', preco: '30.00', categoria: 'Bebidas' };
  const lines = parseCart([{ productId: 1, quantity: 2, extraIds: [30], price: 0 }, { productId: 2, quantity: 1 }]);
  const snapshot = priceCart(lines, [food, soda], campaign, end - 1000);
  assert.equal(snapshot.lines[0].pricing.finalCents * 2, 10782);
  assert.equal(snapshot.lines[0].lineCents, 11382);
  assert.equal(snapshot.lines[1].lineCents, 3000);
  assert.equal(snapshot.totalCents, 14382);
  assert.equal(snapshot.discountCents, 1198);
  const quote = issueQuote(snapshot, campaign, end - 1000);
  assert.equal(quote.expiresAtMs, end);
  assert.equal(matchesQuote(snapshot, quote, campaign, end - 1), true);
  assert.equal(matchesQuote(snapshot, quote, campaign, end), false);
  assert.equal(matchesQuote(snapshot, { ...quote, expiresAtMs: end + 10000 }, campaign, end - 1), false);
  assert.throws(() => priceCart(parseCart([{ productId: 2, quantity: 1, extraIds: [1] }]), [soda], campaign, start));
  assert.throws(() => parseCart([{ productId: 1, quantity: 0 }]));
});

