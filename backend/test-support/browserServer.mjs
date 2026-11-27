import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';

if (!process.env.TEST_DATABASE_URL) throw new Error('Defina TEST_DATABASE_URL para um PostgreSQL de teste.');
const base = new URL(process.env.TEST_DATABASE_URL);
const provisioner = new Pool({ connectionString: base.toString() });
const schema = `e2e_bf_${randomUUID().replaceAll('-', '')}`;
await provisioner.query(`CREATE SCHEMA ${schema}`);
base.searchParams.set('options', `-c search_path=${schema}`);
process.env.DATABASE_URL = base.toString();
process.env.JWT_SECRET = 'la-burguer-browser-test';
process.env.STORE_OPERATOR_IDS = '1';

const { default: pool, setupDatabase } = await import('../config/db.js');
const { default: productRoutes } = await import('../routes/productRoutes.js');
const { default: promotionRoutes } = await import('../routes/promotionRoutes.js');
const { default: authRoutes } = await import('../routes/authRoutes.js');
const { createOrderRouter } = await import('../routes/orderRoutes.js');
await setupDatabase();

const catalog = [
  [11, 'Cheese', 'Hambúrguer artesanal com cheddar cremoso e queijo cheddar.', '59.90', 'Normais', 'Cheese.jpeg'],
  [12, 'Refrigerante', 'Lata de 350 ml.', '30.00', 'Bebidas'],
  [13, 'Combo kids', 'Hambúrguer, fritas e refrigerante.', '45.00', 'Combos', 'kids.jpg'],
  [14, 'Duplo Bacon', 'Dois hambúrgueres, cheddar e bacon.', '100.00', 'Duplos', 'DuploBacon.jpeg'],
  [15, 'Batata frita', 'Porção de batata frita.', '30.00', 'Petiscos', 'PotatoFries.avif'],
  [16, 'American', 'Hambúrguer artesanal com catupiry e picles.', '57.00', 'Normais', 'American.jpeg'],
  [17, 'Onion', 'Hambúrguer com cebola empanada e cheddar.', '65.00', 'Normais', 'Onion.jpeg'],
  [18, 'Banoffe', 'Doce com banana e doce de leite.', '44.00', 'Doces', 'Banoffe.jpg'],
];
for (const [id, nome, descricao, preco, categoria, file] of catalog) {
  const mime = file?.endsWith('.avif') ? 'avif' : 'jpeg';
  const imagem = file ? `data:image/${mime};base64,${(await readFile(new URL(`../../frontend/src/assets/${file}`, import.meta.url))).toString('base64')}` : null;
  await pool.query('INSERT INTO produtos (id, nome, descricao, preco, categoria, imagem) VALUES ($1,$2,$3,$4,$5,$6)',
    [id, nome, descricao, preco, categoria, imagem]);
}
await pool.query('INSERT INTO usuarios (id, username, password) VALUES (1, $1, $2), (2, $3, $2)',
  ['operador-e2e', await bcrypt.hash('senha-exclusiva-do-teste', 4), 'conta-e2e']);

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.get('/', (_req, res) => res.sendStatus(200));
app.use('/produtos', productRoutes);
app.use('/auth', authRoutes);
app.use('/promocoes', promotionRoutes);
app.use('/pedidos', createOrderRouter({ isTakingOrders: () => true }));
const server = app.listen(3302, '127.0.0.1');

let closing = false;
async function stop() {
  if (closing) return;
  closing = true;
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  await pool.end();
  await provisioner.query(`DROP SCHEMA ${schema} CASCADE`);
  await provisioner.end();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
