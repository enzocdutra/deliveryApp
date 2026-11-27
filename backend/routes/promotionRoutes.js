import { Router } from 'express';
import { imageSize } from 'image-size';
import pool from '../config/db.js';
import { getCampaign, getCampaignLog, saveCampaign } from '../models/promotionModel.js';
import { requireOperator } from '../middleware/operatorMiddleware.js';
import { campaignStatus, categoryKey, comboFingerprint, eligibility, explicitlyMixed, resolvePrice } from '../services/promotionPricing.js';
import { fallbackRodizio, isRodizio } from '../services/orderPricing.js';
import { extraOptions } from '../services/productOptions.js';

const router = Router();
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

function metadata(banner) {
  return banner && { width: banner.width, height: banner.height };
}

router.get('/', async (_req, res) => {
  try {
    const campaign = await getCampaign();
    const status = campaignStatus(campaign, campaign.now);
    const active = status === 'active';
    res.json({
      campaign: active ? {
        name: campaign.name,
        discountBps: campaign.discountBps,
        version: campaign.version,
        bannerDesktop: metadata(campaign.bannerDesktop),
        bannerMobile: metadata(campaign.bannerMobile),
        bannerAlt: campaign.bannerAlt,
        bannerCtaMode: campaign.bannerCtaMode,
        fallbackRodizioPricing: resolvePrice(fallbackRodizio, campaign, campaign.now),
      } : null,
      serverTimeMs: campaign.now,
      nextBoundaryMs: active ? Date.parse(campaign.endsAt)
        : status === 'scheduled' ? Date.parse(campaign.startsAt) : null,
      extraOptions,
    });
  } catch (error) {
    serverError(res, error);
  }
});

router.get('/banner/:size', async (req, res) => {
  try {
    const campaign = await getCampaign(pool, '', true);
    const banner = req.params.size === 'desktop' ? campaign.bannerDesktop
      : req.params.size === 'mobile' ? campaign.bannerMobile : null;
    if (campaignStatus(campaign, campaign.now) !== 'active' || !banner
      || (req.query.v !== undefined && req.query.v !== String(campaign.version))) return res.sendStatus(404);

    const [, mime, base64] = imageData.exec(banner.data);
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" });
    res.type(mime).send(Buffer.from(base64, 'base64'));
  } catch (error) {
    serverError(res, error);
  }
});

const imageData = /^data:(image\/(?:png|jpeg|webp));base64,([a-z\d+/]+={0,2})$/i;
function validateBanner(banner) {
  if (banner === null) return null;
  const { data } = banner || {};
  const match = typeof data === 'string' && data.length <= 2_800_000 && imageData.exec(data);
  if (!match) {
    throw new RangeError('Use uma imagem JPG, PNG ou WebP de até 2 MB e 6.000 px por lado.');
  }
  const [, mime, base64] = match;
  const bytes = Buffer.from(base64, 'base64');
  if (bytes.length > 2 * 1024 * 1024) throw new RangeError('A imagem deve ter até 2 MB.');
  let size;
  try {
    size = imageSize(bytes);
  } catch {
    throw new RangeError('Arquivo de imagem inválido.');
  }
  const expectedType = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[mime.toLowerCase()];
  if (size.type !== expectedType || !size.width || !size.height || size.width > 6000 || size.height > 6000) {
    throw new RangeError('Use uma imagem JPG, PNG ou WebP de até 6.000 px por lado.');
  }
  const [width, height] = size.orientation >= 5 ? [size.height, size.width] : [size.width, size.height];
  return { data, width, height };
}

async function reviewProducts() {
  const { rows } = await pool.query('SELECT id, nome, descricao, preco, categoria, ativo FROM produtos ORDER BY nome, id');
  return rows.some(isRodizio) ? rows : [...rows, fallbackRodizio];
}

function validateSettings(input, products) {
  const {
    name, enabled, discountBps, startsAt, endsAt, excludedCategories, excludedProductIds,
    reviewedComboIds, bannerDesktop, bannerMobile, bannerAlt, bannerCtaMode = 'label',
  } = input || {};
  const exactInstant = value => typeof value === 'string'
    && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80
    || typeof enabled !== 'boolean' || !Number.isInteger(discountBps) || discountBps < 1 || discountBps > 10_000
    || !exactInstant(startsAt) || !exactInstant(endsAt) || startsAt >= endsAt) {
    throw new RangeError('Confira nome, percentual e intervalo da campanha.');
  }

  const categories = new Set(['Bebidas', ...products.map(product => product.categoria)]);
  const ids = new Set(products.map(product => product.id));
  const combos = new Map(products.filter(product => categoryKey(product.categoria) === 'Combos'
    && !explicitlyMixed(product)).map(product => [product.id, product]));
  const validSelection = (items, allowed) => Array.isArray(items) && items.length <= allowed.size
    && new Set(items).size === items.length && items.every(item => allowed.has(item));
  if (!validSelection(excludedCategories, categories) || !validSelection(excludedProductIds, ids)
    || !validSelection(reviewedComboIds, new Set(combos.keys()))) {
    throw new RangeError('Há categorias ou produtos inválidos na seleção. Atualize a página e revise.');
  }
  if (!['label', 'image'].includes(bannerCtaMode)) throw new RangeError('Selecione um formato válido para o banner.');
  if (typeof bannerAlt !== 'string' || bannerAlt.length > 300
    || ((bannerDesktop || bannerMobile) && !bannerAlt.trim())) {
    throw new RangeError('Descreva o texto e a informação principal da arte em até 300 caracteres.');
  }

  return {
    name: name.trim(), enabled, discountBps, startsAt, endsAt,
    excludedCategories: [...new Set(['Bebidas', ...excludedCategories])],
    excludedProductIds, reviewedComboIds,
    reviewedComboFingerprints: Object.fromEntries(reviewedComboIds.map(id => [id, comboFingerprint(combos.get(id))])),
    bannerDesktop: validateBanner(bannerDesktop), bannerMobile: validateBanner(bannerMobile),
    bannerAlt: bannerAlt.trim(), bannerCtaMode,
  };
}

function previews(products, campaign) {
  return products.map(product => {
    let pricing;
    try {
      pricing = resolvePrice(product, { ...campaign, enabled: true }, Date.parse(campaign.startsAt));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return { ...product, reason: 'invalid_price', pricing: { finalCents: null },
        canReviewCombo: categoryKey(product.categoria) === 'Combos' && !explicitlyMixed(product) };
    }
    return { ...product, reason: eligibility(product, campaign), pricing,
      canReviewCombo: categoryKey(product.categoria) === 'Combos' && !explicitlyMixed(product) };
  });
}

function serverError(res, error) {
  if (error instanceof RangeError) return res.status(400).json({ error: error.message });
  console.error('Erro ao consultar campanha', error.code || error.name);
  return res.status(500).json({ error: 'Não foi possível acessar a campanha. Tente novamente.' });
}

router.get('/admin', requireOperator, async (_req, res) => {
  try {
    const [{ quoteSecret: _secret, now, ...settings }, products, log] = await Promise.all([
      getCampaign(pool, '', true), reviewProducts(), getCampaignLog(),
    ]);
    const unreviewed = new Set(products.filter(product => categoryKey(product.categoria) === 'Combos'
      && (explicitlyMixed(product) || settings.reviewedComboFingerprints[product.id] !== comboFingerprint(product)))
      .map(product => product.id));
    res.json({
      settings: { ...settings, reviewedComboIds: settings.reviewedComboIds.filter(id => !unreviewed.has(id)) },
      products: previews(products, settings), log, status: campaignStatus(settings, now),
    });
  } catch (error) {
    serverError(res, error);
  }
});

router.post('/admin/preview', requireOperator, async (req, res) => {
  try {
    const products = await reviewProducts();
    const settings = validateSettings({ ...req.body, bannerDesktop: null, bannerMobile: null, bannerAlt: '' }, products);
    res.json(previews(products, settings));
  } catch (error) {
    serverError(res, error);
  }
});

router.put('/admin', requireOperator, async (req, res) => {
  try {
    const settings = validateSettings(req.body, await reviewProducts());
    if (!Number.isInteger(req.body.version) || req.body.version < 0) throw new RangeError('Versão inválida.');
    const version = await saveCampaign(settings, req.body.version, req.user.id);
    if (version === undefined) return res.status(409).json({ error: 'Outro operador alterou a campanha. Atualize a página antes de salvar.' });
    res.json({ version });
  } catch (error) {
    serverError(res, error);
  }
});

export default router;

