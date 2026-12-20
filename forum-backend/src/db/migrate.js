import 'dotenv/config';
import { query } from './pool.js';

const schema = `
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(20) UNIQUE NOT NULL CHECK (name IN ('user', 'admin'))
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email_hash VARCHAR(64) UNIQUE NOT NULL,
  email_encrypted TEXT NOT NULL,
  display_name_encrypted TEXT NOT NULL,
  password_hash VARCHAR NOT NULL,
  role_id INT NOT NULL REFERENCES roles(id),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(80) UNIQUE NOT NULL,
  name_sq VARCHAR(120) NOT NULL,
  description VARCHAR(300)
);

CREATE TABLE IF NOT EXISTS topics (
  id SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES categories(id),
  author_id INT NOT NULL REFERENCES users(id),
  title_encrypted TEXT NOT NULL,
  body_encrypted TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS replies (
  id SERIAL PRIMARY KEY,
  topic_id INT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  author_id INT NOT NULL REFERENCES users(id),
  body_encrypted TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS votes (
  id SERIAL PRIMARY KEY,
  topic_id INT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE (topic_id, user_id)
);

CREATE TABLE IF NOT EXISTS category_requests (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug VARCHAR(80) UNIQUE NOT NULL,
  name_sq VARCHAR(120) NOT NULL,
  description VARCHAR(300),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by INT REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_topics_category ON topics(category_id);
CREATE INDEX IF NOT EXISTS idx_replies_topic ON replies(topic_id);
`;

const seed = `
INSERT INTO roles (name) VALUES ('user'), ('admin')
ON CONFLICT (name) DO NOTHING;

INSERT INTO categories (slug, name_sq, description) VALUES
  ('produktiviteti', 'Produktiviteti', 'Ide për rritjen e produktivitetit të anëtarëve'),
  ('projekte', 'Projekte të dobishme', 'Ide bashkëpunuese me vlerë për komunitetin'),
  ('relacionet', 'Marrëdhëniet', 'Përmirësimi i marrëdhënieve mes shqiptarëve'),
  ('arsimi', 'Arsimi', 'Burime, shkëmbim përvojash dhe mundësi arsimore')
ON CONFLICT (slug) DO NOTHING;
`;

async function migrate() {
  try {
    await query(schema);
    await query(seed);
    console.log('Migrimi u krye me sukses.');
    process.exit(0);
  } catch (err) {
    console.error('Gabim në migrim:', err.message);
    process.exit(1);
  }
}

migrate();