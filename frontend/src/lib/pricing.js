const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function centsFromPrice(value) {
  const match = /^(\d{1,8})(?:[.,](\d{1,2}))?$/.exec(String(value));
  return match ? Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0')) : null;
}

export const money = (cents) => brl.format(cents / 100);
export const percent = (bps) => new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 }).format(bps / 10000);

export function displayPricing(product, campaign) {
  const baseCents = product.pricing?.originalCents ?? centsFromPrice(product.preco);
  if (product.pricing?.promotionId && product.pricing.promotionVersion === campaign?.version) {
    return product.pricing;
  }
  return { originalCents: baseCents, finalCents: baseCents, discountCents: 0, promotionId: null };
}

