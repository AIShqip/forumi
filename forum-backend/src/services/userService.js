import bcrypt from 'bcryptjs';
import { query } from '../db/pool.js';
import { encrypt, decrypt, hashValue } from '../utils/encryption.js';

const SALT_ROUNDS = 12;

export async function registerUser({ email, password, displayName }) {
  const emailHash = hashValue(email.toLowerCase().trim());

  const existing = await query('SELECT id FROM users WHERE email_hash = $1', [emailHash]);
  if (existing.rows.length > 0) {
    const err = new Error('Një llogari me këtë email ekziston tashmë.');
    err.status = 409;
    throw err;
  }

  const roleRes = await query("SELECT id FROM roles WHERE name = 'user'");
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await query(
    `INSERT INTO users (email_hash, email_encrypted, display_name_encrypted, password_hash, role_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, created_at`,
    [emailHash, encrypt(email), encrypt(displayName), passwordHash, roleRes.rows[0].id]
  );

  return { id: result.rows[0].id, email, displayName };
}

export async function findUserByEmail(email) {
  const emailHash = hashValue(email.toLowerCase().trim());
  const result = await query(
    `SELECT u.id, u.email_encrypted, u.display_name_encrypted, u.password_hash,
            u.is_active, r.name AS role
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE u.email_hash = $1`,
    [emailHash]
  );
  return result.rows[0] || null;
}

export async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

export function decryptDisplayName(encrypted) {
  return decrypt(encrypted);
}

export async function listUsers() {
  const result = await query(
    `SELECT u.id, u.display_name_encrypted, u.is_active, u.created_at, r.name AS role
     FROM users u JOIN roles r ON r.id = u.role_id
     ORDER BY u.id`
  );
  return result.rows.map((row) => ({
    id: row.id,
    displayName: decrypt(row.display_name_encrypted),
    isActive: row.is_active,
    role: row.role,
    createdAt: row.created_at,
  }));
}

export async function setUserActive(userId, isActive) {
  const result = await query(
    'UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id',
    [isActive, userId]
  );
  return result.rowCount > 0;
}

export async function setUserRole(userId, roleName) {
  const roleRes = await query('SELECT id FROM roles WHERE name = $1', [roleName]);
  if (!roleRes.rows[0]) throw new Error('Rol i pavlefshëm.');
  const result = await query(
    'UPDATE users SET role_id = $1, updated_at = NOW() WHERE id = $2 RETURNING id',
    [roleRes.rows[0].id, userId]
  );
  return result.rowCount > 0;
}