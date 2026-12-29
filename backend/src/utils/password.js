const crypto = require('crypto');

const SCRYPT_PREFIX = 'scrypt$';
const KEY_LENGTH = 64;

/**
 * Hash a plaintext password with a random 16-byte salt using scrypt.
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, KEY_LENGTH).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

/**
 * Verify a candidate password against a stored scrypt hash or legacy plaintext value.
 */
function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string' || !password || !storedHash) {
    return false;
  }

  if (storedHash.startsWith(SCRYPT_PREFIX)) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;
    const expected = Buffer.from(hexHash, 'hex');
    const actual = crypto.scryptSync(password, salt, KEY_LENGTH);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  }

  const expectedPlain = Buffer.from(storedHash, 'utf8');
  const actualPlain = Buffer.from(password, 'utf8');
  if (expectedPlain.length !== actualPlain.length) return false;
  return crypto.timingSafeEqual(expectedPlain, actualPlain);
}

module.exports = { hashPassword, verifyPassword };

