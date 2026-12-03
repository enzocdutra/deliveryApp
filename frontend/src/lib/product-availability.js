import { isRodizio } from './rodizio.js';

const RODIZIO_ENABLED = false;

export const PRODUCT_UNAVAILABLE_MESSAGE = 'Remova os itens indisponíveis para continuar.';

export function isProductAvailable(product, date = new Date()) {
  const name = product.nome || product.name || product.title || '';
  if (product.ativo === false || /\bextreme\b/i.test(name)) return false;
  if (!isRodizio(name)) return true;
  if (!RODIZIO_ENABLED) return false;

  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
  }).format(date);
  return !['Sat', 'Sun'].includes(weekday);
}
