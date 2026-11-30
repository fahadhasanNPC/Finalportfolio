// Time-based one-time passwords (RFC 6238), compatible with Google Authenticator,
// Microsoft Authenticator, Authy, 1Password, etc. No external dependency.
import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buf) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = ((value << 8) | byte) & 0xffffff;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(str) {
  const clean = String(str).replace(/[\s=]/g, '').toUpperCase();
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error('Invalid base32 secret');
    value = ((value << 5) | idx) & 0xffffff;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function hotp(key, counter, digits = 6) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', key).update(msg).digest();
  const off = h[h.length - 1] & 0xf;
  const bin = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return String(bin % 10 ** digits).padStart(digits, '0');
}

export const generateSecret = () => base32Encode(crypto.randomBytes(20));

// Returns the matched time step (so it can't be reused), or null.
export function verifyTotp(secret, token, { window = 1, step = 30, lastStep = -1, now = Date.now() } = {}) {
  const code = String(token || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(code) || !secret) return null;
  const key = base32Decode(secret);
  const current = Math.floor(now / 1000 / step);
  for (let w = -window; w <= window; w++) {
    const s = current + w;
    if (s <= lastStep) continue; // block replay of an already-used code
    if (crypto.timingSafeEqual(Buffer.from(hotp(key, s)), Buffer.from(code))) return s;
  }
  return null;
}

export function otpauthUrl(secret, account, issuer) {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}`;
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

/* ---- One-time recovery codes (for when you lose your phone) ---- */

const hashCode = (c) => crypto.createHash('sha256').update(String(c).toLowerCase().replace(/[^a-z0-9]/g, '')).digest('hex');

export function generateRecoveryCodes(n = 8) {
  const plain = Array.from({ length: n }, () => {
    const s = base32Encode(crypto.randomBytes(5)).toLowerCase(); // 8 chars
    return `${s.slice(0, 4)}-${s.slice(4, 8)}`;
  });
  return { plain, hashed: plain.map(hashCode) };
}

// Consumes the code if valid. Returns true when it matched.
export function useRecoveryCode(admin, input) {
  const h = hashCode(input);
  const list = admin.recoveryCodes || [];
  const i = list.indexOf(h);
  if (i < 0) return false;
  list.splice(i, 1);
  admin.recoveryCodes = list;
  admin.markModified('recoveryCodes');
  return true;
}
