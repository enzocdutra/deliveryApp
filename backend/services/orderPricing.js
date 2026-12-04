import { createHmac, timingSafeEqual } from 'node:crypto';
import { campaignStatus, categoryKey, disabledProduct, resolvePrice, toCents } from './promotionPricing.js';
import { extraOptions, hamburgerCategories, maxHamburgerExtras, mayonnaiseExtraId } from './productOptions.js';

const extras = Object.values(extraOptions).flat();
const timezone = 'America/Sao_Paulo';
const timeFormat = new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: '2-digit', hourCycle: 'h23' });
const weekdayFormat = new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'short' });
const hourMs = 60 * 60 * 1000;
const weekendOpenings = ['2026-12-04', '2026-12-05', '2026-12-06']
  .map(day => Date.parse(`${day}T15:00:00-03:00`));
const weekendShiftMs = 10 * hourMs;
const weekendStartsAt = weekendOpenings[0] - 15 * hourMs;
const weekendEndsAt = weekendOpenings.at(-1) + weekendShiftMs;
const flavorIds = new Set([
  'onion', 'bacon', 'cheese', 'doritos', 'barbecue', 'american', 'catupiry', '4-queijos',
  'sweet-chilli', 'nutella', 'banoffe', 'romeu-julieta', 'parrillero',
]);

export const fallbackRodizio = {
  id: 'rodizio-na-caixa-lb', nome: 'Rodízio na caixa LB', categoria: 'Combos', preco: '150.00',
};
export const isRodizio = (product) => categoryKey(product.nome) === 'rodizio na caixa lb';
export function isOpen(now) {
  return weekendOpenings.some(opening => now >= opening && now < opening + weekendShiftMs)
    || Number(timeFormat.format(now)) >= 19;
}

export function getOrderHoursLabel(now) {
  return now >= weekendStartsAt && now < weekendEndsAt
    ? '15h à 1h da madrugada seguinte (4 a 6/12)'
    : '19h às 00h';
}
export const isUuid = (value) => typeof value === 'string'
  && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

export class OrderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function parseCart(lines) {
  if (!Array.isArray(lines) || !lines.length || lines.length > 100) {
    throw new OrderError('Informe de 1 a 100 linhas no carrinho.');
  }
  return lines.map(line => {
    const { productId, quantity, extraIds = [], flavors = [] } = line || {};
    if (!(productId === fallbackRodizio.id || (Number.isInteger(productId) && productId > 0 && productId <= 2147483647))
      || !Number.isInteger(quantity) || quantity < 1 || quantity > 99
      || !Array.isArray(extraIds) || extraIds.length > 4 || new Set(extraIds).size !== extraIds.length
      || !Array.isArray(flavors) || flavors.length > 6 || new Set(flavors).size !== flavors.length
      || !extraIds.every(id => Number.isInteger(id)) || !flavors.every(id => flavorIds.has(id))) {
      throw new OrderError('Confira os itens, adicionais, sabores e quantidades do carrinho.');
    }
    return { productId, quantity, extraIds: [...extraIds].sort((a, b) => a - b), flavors: [...flavors].sort() };
  });
}

export function priceCart(lines, products, campaign, now) {
  const byId = new Map(products.map(product => [product.id, product]));
  if (!products.some(isRodizio)) byId.set(fallbackRodizio.id, fallbackRodizio);
  const pricedLines = lines.map(line => {
    const product = byId.get(line.productId);
    const rodizio = product && isRodizio(product);
    if (!product || disabledProduct(product)
      || (rodizio && ['Sat', 'Sun'].includes(weekdayFormat.format(now)))) {
      throw new OrderError('Um item está indisponível. Remova-o para continuar.', 409);
    }

    if (line.flavors.length !== (rodizio ? 6 : 0)) {
      throw new OrderError('Selecione seis sabores diferentes para cada Rodízio na caixa LB.');
    }
    const selectedExtras = line.extraIds.map(id => extras.find(extra => extra.id === id));
    if (selectedExtras.some(extra => !extra)
      || line.extraIds.filter(id => id !== mayonnaiseExtraId).length > maxHamburgerExtras
      || (line.extraIds.length && (rodizio || !hamburgerCategories.includes(categoryKey(product.categoria))))) {
      throw new OrderError('Os adicionais selecionados não estão disponíveis para este item.');
    }

    const pricing = resolvePrice(product, campaign, now);
    const extrasCents = selectedExtras.reduce((sum, extra) => sum + toCents(extra.price), 0);
    const unitCents = pricing.finalCents + extrasCents;
    return {
      ...line, name: product.nome, pricing, extras: selectedExtras, extrasCents, unitCents,
      lineCents: unitCents * line.quantity,
      discountCents: pricing.discountCents * line.quantity,
    };
  });
  const discountCents = pricedLines.reduce((sum, line) => sum + line.discountCents, 0);
  const totalCents = pricedLines.reduce((sum, line) => sum + line.lineCents, 0);
  return { lines: pricedLines, originalCents: totalCents + discountCents, discountCents, totalCents };
}

function signQuote(snapshot, expiresAtMs, secret) {
  return createHmac('sha256', secret).update(JSON.stringify([expiresAtMs, snapshot])).digest('hex');
}

export function issueQuote(snapshot, campaign, now) {
  const status = campaignStatus(campaign, now);
  const boundary = status === 'active' ? Date.parse(campaign.endsAt)
    : status === 'scheduled' ? Date.parse(campaign.startsAt) : Infinity;
  const expiresAtMs = Math.min(now + 5 * 60_000, boundary);
  return {
    ...snapshot, expiresAtMs, serverTimeMs: now,
    quoteToken: signQuote(snapshot, expiresAtMs, campaign.quoteSecret),
  };
}

export function matchesQuote(snapshot, body, campaign, now) {
  const { expiresAtMs, quoteToken } = body;
  return Number.isSafeInteger(expiresAtMs) && now < expiresAtMs
    && typeof quoteToken === 'string' && /^[0-9a-f]{64}$/.test(quoteToken)
    && timingSafeEqual(Buffer.from(quoteToken), Buffer.from(signQuote(snapshot, expiresAtMs, campaign.quoteSecret)));
}

