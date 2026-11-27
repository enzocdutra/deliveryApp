import pool from '../config/db.js';
import { campaignDefaults } from '../services/promotionPricing.js';

export async function getCampaign(db = pool, lock = '', includeImages = false) {
  const settings = includeImages ? 'settings' : `
    settings - 'bannerDesktop' - 'bannerMobile' || jsonb_build_object(
      'bannerDesktop', CASE WHEN settings->'bannerDesktop'->>'width' IS NOT NULL THEN
        jsonb_build_object('width', settings->'bannerDesktop'->'width', 'height', settings->'bannerDesktop'->'height') END,
      'bannerMobile', CASE WHEN settings->'bannerMobile'->>'width' IS NOT NULL THEN
        jsonb_build_object('width', settings->'bannerMobile'->'width', 'height', settings->'bannerMobile'->'height') END
    )`;
  const { rows: [row] } = await db.query(
    `SELECT ${settings} AS settings, version, quote_secret, clock_timestamp() AS now
     FROM black_friday_campaign WHERE id = 1 ${lock}`,
  );
  return { ...campaignDefaults, ...row.settings, version: row.version, quoteSecret: row.quote_secret, now: row.now.getTime() };
}

export async function saveCampaign(settings, version, userId) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const { rows: [row] } = await db.query(
      `UPDATE black_friday_campaign SET settings = $1, version = version + 1
       WHERE id = 1 AND version = $2 RETURNING version`, [settings, version],
    );
    if (row) {
      const { bannerDesktop, bannerMobile, ...audit } = settings;
      await db.query(
        'INSERT INTO black_friday_changes (version, operator_id, settings) VALUES ($1, $2, $3)',
        [row.version, userId, { ...audit, hasDesktop: Boolean(bannerDesktop), hasMobile: Boolean(bannerMobile) }],
      );
    }
    await db.query('COMMIT');
    return row?.version;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}

export async function getCampaignLog() {
  const { rows } = await pool.query(
    'SELECT version, operator_id, changed_at, settings FROM black_friday_changes ORDER BY version DESC LIMIT 20',
  );
  return rows;
}

