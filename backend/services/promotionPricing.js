import { createHash } from 'node:crypto';

export const campaignDefaults = {
  name: 'Black Friday',
  enabled: false,
  discountBps: 1000,
  startsAt: '2026-11-27T03:00:00.000Z',
  endsAt: '2026-11-28T03:00:00.000Z',
  excludedCategories: ['Bebidas'],
  excludedProductIds: [],
  reviewedComboIds: [],
  reviewedComboFingerprints: {},
  bannerDesktop: null,
  bannerMobile: null,
  bannerAlt: '',
  bannerCtaMode: 'label',
};

const categories = {
  alaminuta: 'Alaminuta',
  normais: 'Normais',
  lanches: 'Lanches',
  camarao: 'Camarao',
  duplos: 'Duplos',
  agridoce: 'Agridoce',
  agridocegeleia: 'AgridoceGeleia',
  'agridoces com geleia': 'AgridoceGeleia',
  doces: 'Doces',
  sobremesas: 'Sobremesas',
  petiscos: 'Petiscos',
  combos: 'Combos',
  bebidas: 'Bebidas',
};

export function categoryKey(value = '') {
  const key = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  return Object.hasOwn(categories, key) ? categories[key] : key;
}

const beverageCategories = new Set([
  'Bebidas', 'bebidas alcoolicas', 'bebidas nao alcoolicas', 'cervejas', 'refrigerantes',
  'aguas', 'sucos', 'drinks', 'vinhos',
]);
const foodCategories = new Set(Object.values(categories).filter(key => !['Bebidas', 'Combos'].includes(key)));

export const disabledProduct = (product) => product.ativo === false || /\bextreme\b/i.test(product.nome || '');
export const comboFingerprint = (product) => createHash('sha256')
  .update(JSON.stringify([product.nome, product.descricao || '', product.categoria])).digest('hex');
export const explicitlyMixed = (product) => /\b(refrigerantes?|bebidas?|cervejas?|sucos?)\b/i.test(
  `${product.nome || ''} ${product.descricao || ''}`,
);

export function campaignStatus(campaign, now) {
  if (!campaign.enabled) return 'disabled';
  if (now < Date.parse(campaign.startsAt)) return 'scheduled';
  if (now >= Date.parse(campaign.endsAt)) return 'ended';
  return 'active';
}

export function eligibility(product, campaign) {
  const category = categoryKey(product.categoria);
  const hierarchy = category.split(/[/>]/).map(part => categoryKey(part));
  if (disabledProduct(product)) return 'inactive';
  if (hierarchy.some(part => beverageCategories.has(part))) return 'beverage';
  if (campaign.excludedProductIds.includes(product.id)) return 'excluded_product';
  if (campaign.excludedCategories.some(value => {
    const excluded = categoryKey(value);
    return hierarchy.includes(excluded) || category === excluded;
  })) return 'excluded_category';
  if (category === 'Combos') {
    if (explicitlyMixed(product)) return 'mixed_combo';
    return campaign.reviewedComboFingerprints[product.id] === comboFingerprint(product) ? 'eligible' : 'review_combo';
  }
  if (!foodCategories.has(category)) return 'unknown_category';
  return 'eligible';
}

export function toCents(value) {
  const match = /^(\d{1,8})(?:[.,](\d{1,2}))?$/.exec(String(value));
  if (!match) throw new RangeError('Preço monetário inválido.');
  return Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
}

export function discountedCents(cents, bps) {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents > 9_999_999_999
    || !Number.isInteger(bps) || bps < 0 || bps > 10_000) {
    throw new RangeError('Preço ou percentual inválido.');
  }
  return Math.floor((cents * (10_000 - bps) + 5_000) / 10_000);
}

export function resolvePrice(product, campaign, now) {
  const originalCents = toCents(product.preco);
  const finalCents = campaignStatus(campaign, now) === 'active' && eligibility(product, campaign) === 'eligible'
    ? discountedCents(originalCents, campaign.discountBps)
    : originalCents;
  const discountCents = originalCents - finalCents;
  return {
    originalCents, finalCents, discountCents,
    promotionId: discountCents ? 'black-friday' : null,
    promotionVersion: discountCents ? campaign.version : null,
    discountBps: discountCents ? campaign.discountBps : 0,
  };
}

