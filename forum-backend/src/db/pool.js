import pg from 'pg';

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: Number(process.env.PG_PORT || 5432),
  database: process.env.PG_DATABASE || 'forumi_shqiptar',
  user: process.env.PG_USER || 'forum_user',
  password: process.env.PG_PASSWORD || '',
});

pool.on('error', (err) => {
  console.error('Gabim në pool-in e Postgres:', err.message);
});

export const query = (text, params) => pool.query(text, params);