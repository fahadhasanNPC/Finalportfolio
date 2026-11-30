import jwt from 'jsonwebtoken';
import { connectDB, hasDb } from '../db.js';
import { Admin } from '../models.js';
import { ensureSeeded } from '../content.js';

export function jwtSecret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) {
    const err = new Error('JWT_SECRET is missing or too short (use 32+ random characters).');
    err.status = 500;
    throw err;
  }
  return s;
}

export const signToken = (admin) =>
  jwt.sign({ sub: String(admin._id), email: admin.email, ver: admin.tokenVersion || 0 }, jwtSecret(), { expiresIn: '7d' });

// Only the owner's valid, current session gets past this.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not signed in.' });

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret());
  } catch (err) {
    if (err.status) return next(err);
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }

  if (!hasDb()) return res.status(503).json({ error: 'Database not configured.' });
  await connectDB();
  const admin = await Admin.findById(payload.sub);
  // Tokens issued before "sign out everywhere" or a password change are rejected.
  if (!admin || (admin.tokenVersion || 0) !== (payload.ver || 0)) {
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
  req.admin = admin;
  req.user = { sub: String(admin._id), email: admin.email };
  next();
}

export async function requireDb(_req, res, next) {
  if (!hasDb()) return res.status(503).json({ error: 'Database not configured.' });
  await ensureSeeded();
  next();
}
