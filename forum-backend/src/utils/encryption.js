import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = process.env.ENCRYPTION_KEY
  ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex')
  : null;

if (!KEY || KEY.length !== 32) {
  console.warn(
    '[enkriptimi] ENCRYPTION_KEY nuk është caktuar ose nuk është 32 bajt (64 hex). ' +
    'Të dhënat e ndjeshme do të ruhen pa enkriptim të fushave.'
  );
}

/**
 * Enkriptoni një vlerë teksti me AES-256-GCM.
 * Rezultati: iv:tag:ciphertext (hex)
 */
export function encrypt(plainText) {
  if (plainText === null || plainText === undefined) return null;
  if (!KEY) return String(plainText);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  const encrypted = Buffer.concat([
    cipher.update(String(plainText), 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Dekriptoni një vlerë të enkriptuar (format iv:tag:ciphertext).
 */
export function decrypt(encryptedText) {
  if (encryptedText === null || encryptedText === undefined) return null;
  if (!KEY) return String(encryptedText);
  const parts = String(encryptedText).split(':');
  if (parts.length !== 3) return null;
  try {
    const [ivHex, tagHex, dataHex] = parts;
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    return null;
  }
}

/**
 * Hash i one-way për kërkim/siguri (p.sh. email për identifikim të unifikuar).
 */
export function hashValue(value) {
  if (!KEY) return crypto.createHash('sha256').update(String(value)).digest('hex');
  return crypto
    .createHmac('sha256', KEY)
    .update(String(value))
    .digest('hex');
}