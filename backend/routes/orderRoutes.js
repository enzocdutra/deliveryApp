import { Router } from 'express';
import pool from '../config/db.js';
import { getCampaign } from '../models/promotionModel.js';
import { requireOperator } from '../middleware/operatorMiddleware.js';
import { fallbackRodizio, getOrderHoursLabel, isOpen, isUuid, issueQuote, matchesQuote, OrderError, parseCart, priceCart } from '../services/orderPricing.js';

async function loadSnapshot(db, lines, campaign, locking = false) {
  const ids = lines.map(line => line.productId).filter(Number.isInteger);
  const fallbackRequested = lines.some(line => line.productId === fallbackRodizio.id);
  const { rows } = await db.query(
    `SELECT id, nome, descricao, preco, categoria, ativo FROM produtos
      WHERE id = ANY($1::integer[]) OR ($2 AND lower(nome) LIKE '%na caixa lb%')
      ORDER BY id ${locking ? 'FOR SHARE' : ''}`, [ids, fallbackRequested],
  );
  const { rows: [{ now }] } = await db.query('SELECT clock_timestamp() AS now');
  const nowMs = now.getTime();
  return { nowMs, snapshot: priceCart(lines, rows, campaign, nowMs) };
}

function handleError(res, error) {
  if (error instanceof OrderError) return res.status(error.status).json({ error: error.message });
  console.error('Erro ao preparar pedido', error.code || error.name);
  return res.status(500).json({ error: 'Não foi possível validar o pedido. Tente novamente.' });
}

function matchesRequest(row, token, lines) {
  const original = row.snapshot.lines.map(({ productId, quantity, extraIds, flavors }) => ({
    productId, quantity, extraIds, flavors,
  }));
  return row.quote_token === token && JSON.stringify(original) === JSON.stringify(lines);
}

async function findHandoff(db, id) {
  const { rows: [row] } = await db.query(
    'SELECT id, prepared_at, quote_token, snapshot FROM whatsapp_order_handoffs WHERE id = $1', [id],
  );
  return row;
}

function publicHandoff(row) {
  return { reference: row.id, preparedAt: row.prepared_at, ...row.snapshot };
}

export function createOrderRouter({ isTakingOrders = isOpen } = {}) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.post('/cotacao', async (req, res) => {
    let db;
    try {
      const lines = parseCart(req.body?.lines);
      db = await pool.connect();
      await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      const campaign = await getCampaign(db);
      const { snapshot, nowMs } = await loadSnapshot(db, lines, campaign);
      await db.query('COMMIT');
      res.json(issueQuote(snapshot, campaign, nowMs));
    } catch (error) {
      if (db) await db.query('ROLLBACK').catch(() => {});
      handleError(res, error);
    } finally {
      db?.release();
    }
  });

  router.post('/preparar', async (req, res) => {
    let db;
    try {
      const { requestId, quoteToken, expiresAtMs } = req.body || {};
      if (!isUuid(requestId) || !/^[0-9a-f]{64}$/.test(quoteToken || '') || !Number.isSafeInteger(expiresAtMs)) {
        throw new OrderError('Revise a cotação e tente novamente.');
      }
      const lines = parseCart(req.body.lines);
      db = await pool.connect();
      await db.query('BEGIN');
      const previous = await findHandoff(db, requestId);
      if (previous) {
        await db.query('COMMIT');
        if (!matchesRequest(previous, quoteToken, lines)) throw new OrderError('Referência já utilizada.', 409);
        return res.json(publicHandoff(previous));
      }

      const campaign = await getCampaign(db, 'FOR SHARE');
      const { snapshot, nowMs } = await loadSnapshot(db, lines, campaign, true);
      if (!isTakingOrders(nowMs)) {
        throw new OrderError(`Pedidos disponíveis das ${getOrderHoursLabel(nowMs)}, no horário de São Paulo.`, 409);
      }

      if (!matchesQuote(snapshot, req.body, campaign, nowMs)) {
        await db.query('ROLLBACK');
        return res.status(409).json({
          error: 'Revise os valores atualizados e confirme novamente.',
          quote: issueQuote(snapshot, campaign, nowMs),
        });
      }

      await db.query(
        `INSERT INTO whatsapp_order_handoffs (id, quote_token, snapshot)
         SELECT $1, $2, $3 WHERE clock_timestamp() < to_timestamp($4::double precision / 1000)
         ON CONFLICT (id) DO NOTHING`, [requestId, quoteToken, snapshot, expiresAtMs],
      );
      const row = await findHandoff(db, requestId);
      if (!row) throw new OrderError('Cotação expirada. Revise os valores e tente novamente.', 409);
      if (!matchesRequest(row, quoteToken, lines)) throw new OrderError('Referência já utilizada.', 409);
      await db.query('COMMIT');
      return res.json(publicHandoff(row));
    } catch (error) {
      if (db) await db.query('ROLLBACK').catch(() => {});
      return handleError(res, error);
    } finally {
      db?.release();
    }
  });

  router.get('/referencia/:id', requireOperator, async (req, res) => {
    try {
      if (!isUuid(req.params.id)) throw new OrderError('Referência inválida.');
      const row = await findHandoff(pool, req.params.id);
      if (!row) throw new OrderError('Referência não encontrada.', 404);
      res.json(publicHandoff(row));
    } catch (error) {
      handleError(res, error);
    }
  });

  return router;
}

export default createOrderRouter();
