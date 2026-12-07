import { Pool } from 'pg';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import dotenv from 'dotenv';

dotenv.config(); // ⚡ carrega .env antes de usar pool

// Conexão com PostgreSQL local (Docker)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // 🔹 SSL só é necessário no Neon, local pode deixar sem
});

// Função para criar tabelas
export async function setupDatabase() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS produtos (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        descricao TEXT NOT NULL,
        preco DECIMAL(10,2) NOT NULL,
        categoria VARCHAR(100) NOT NULL,
        imagem TEXT
      )
    `);

    // Mantém os produtos existentes ativos ao atualizar um banco já criado.
    await pool.query(`
      ALTER TABLE produtos
      ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS black_friday_campaign (
        id integer PRIMARY KEY CHECK (id = 1),
        version integer NOT NULL DEFAULT 0,
        settings jsonb NOT NULL DEFAULT '{}',
        quote_secret text NOT NULL
      );
      CREATE TABLE IF NOT EXISTS black_friday_changes (
        version integer PRIMARY KEY,
        operator_id integer NOT NULL,
        changed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        settings jsonb NOT NULL
      );
      CREATE TABLE IF NOT EXISTS whatsapp_order_handoffs (
        id uuid PRIMARY KEY,
        prepared_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        quote_token text NOT NULL,
        snapshot jsonb NOT NULL
      )
    `);
    await pool.query(
      'INSERT INTO black_friday_campaign (id, quote_secret) VALUES (1, $1) ON CONFLICT DO NOTHING',
      [randomBytes(32).toString('hex')],
    );

    for (const filename of [
      '2026-12-03-cardapio.sql',
      '2026-12-07-reativar-combos.sql',
    ]) {
      const migration = await readFile(new URL(`../migrations/${filename}`, import.meta.url), 'utf8');
      await pool.query(migration);
    }

    console.log('✅ Tabelas criadas/verificadas com sucesso!');
  } catch (error) {
    throw new Error('Erro ao configurar tabelas.', { cause: error });
  }
}

export default pool;
