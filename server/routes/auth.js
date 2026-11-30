import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { connectDB, hasDb } from '../db.js';
import { Admin } from '../models.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { generateSecret, verifyTotp, otpauthUrl, generateRecoveryCodes, useRecoveryCode } from '../totp.js';

const router = Router();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

async function getOrCreateAdmin() {
  let admin = await Admin.findOne();
  if (admin) return admin;
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    const err = new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables first.');
    err.status = 500;
    throw err;
  }
  admin = await Admin.create({ email: ADMIN_EMAIL, passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12) });
  return admin;
}

// Accepts either a 6-digit authenticator code or a one-time recovery code.
function checkSecondFactor(admin, code) {
  const step = verifyTotp(admin.totpSecret, code, { lastStep: admin.totpLastStep });
  if (step !== null) {
    admin.totpLastStep = step;
    return true;
  }
  return useRecoveryCode(admin, code);
}

/* ---------- Sign in ---------- */

router.post('/login', async (req, res) => {
  if (!hasDb()) return res.status(503).json({ error: 'Database not configured. Add MONGODB_URI to enable the dashboard.' });
  await connectDB();
  const { email = '', password = '', code = '' } = req.body || {};
  const admin = await getOrCreateAdmin();

  if (admin.lockUntil && admin.lockUntil > new Date()) {
    const mins = Math.ceil((admin.lockUntil - Date.now()) / 60000);
    return res.status(429).json({ error: `Too many failed attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'}.` });
  }

  const fail = async (error, extra = {}) => {
    admin.failedAttempts = (admin.failedAttempts || 0) + 1;
    if (admin.failedAttempts >= MAX_ATTEMPTS) {
      admin.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60000);
      admin.failedAttempts = 0;
      error = `Too many failed attempts. Sign-in is locked for ${LOCK_MINUTES} minutes.`;
    }
    await admin.save();
    await wait(600);
    return res.status(401).json({ error, ...extra });
  };

  const passOk = email.toLowerCase().trim() === admin.email && (await bcrypt.compare(password, admin.passwordHash));
  if (!passOk) return fail('Wrong email or password.');

  if (admin.totpEnabled) {
    if (!String(code).trim()) {
      return res.status(401).json({ error: 'Enter the 6-digit code from your authenticator app.', twoFactor: true });
    }
    if (!checkSecondFactor(admin, code)) return fail('That code is not valid.', { twoFactor: true });
  }

  admin.failedAttempts = 0;
  admin.lockUntil = null;
  await admin.save();
  res.json({ token: signToken(admin), email: admin.email });
});

/* ---------- Session ---------- */

router.get('/me', requireAuth, (req, res) => {
  res.json({ email: req.admin.email, twoFactor: req.admin.totpEnabled, recoveryLeft: req.admin.recoveryCodes.length });
});

router.post('/logout-all', requireAuth, async (req, res) => {
  req.admin.tokenVersion = (req.admin.tokenVersion || 0) + 1;
  await req.admin.save();
  res.json({ ok: true });
});

router.put('/password', requireAuth, async (req, res) => {
  const { current = '', next = '' } = req.body || {};
  if (next.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  const admin = req.admin;
  if (!(await bcrypt.compare(current, admin.passwordHash))) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  admin.passwordHash = await bcrypt.hash(next, 12);
  admin.tokenVersion = (admin.tokenVersion || 0) + 1; // signs out other devices
  await admin.save();
  res.json({ ok: true, token: signToken(admin) }); // keep this device signed in
});

/* ---------- Two-factor authentication ---------- */

router.post('/2fa/setup', requireAuth, async (req, res) => {
  const admin = req.admin;
  if (admin.totpEnabled) return res.status(400).json({ error: 'Two-factor is already on.' });
  if (!(await bcrypt.compare(req.body?.password || '', admin.passwordHash))) {
    return res.status(400).json({ error: 'Password is incorrect.' });
  }
  const secret = generateSecret();
  admin.totpPending = secret;
  await admin.save();
  const issuer = `Portfolio (${req.headers.host || 'dashboard'})`;
  res.json({ secret, otpauth: otpauthUrl(secret, admin.email, issuer) });
});

router.post('/2fa/enable', requireAuth, async (req, res) => {
  const admin = req.admin;
  if (!admin.totpPending) return res.status(400).json({ error: 'Start setup first.' });
  const step = verifyTotp(admin.totpPending, req.body?.code);
  if (step === null) return res.status(400).json({ error: 'That code did not match. Check the time on your phone and try again.' });
  const { plain, hashed } = generateRecoveryCodes();
  admin.totpSecret = admin.totpPending;
  admin.totpPending = '';
  admin.totpEnabled = true;
  admin.totpLastStep = step;
  admin.recoveryCodes = hashed;
  await admin.save();
  res.json({ ok: true, recoveryCodes: plain }); // shown once, never stored in plain text
});

router.post('/2fa/disable', requireAuth, async (req, res) => {
  const admin = req.admin;
  const { password = '', code = '' } = req.body || {};
  if (!(await bcrypt.compare(password, admin.passwordHash))) return res.status(400).json({ error: 'Password is incorrect.' });
  if (!checkSecondFactor(admin, code)) return res.status(400).json({ error: 'That code is not valid.' });
  admin.totpEnabled = false;
  admin.totpSecret = '';
  admin.totpPending = '';
  admin.recoveryCodes = [];
  await admin.save();
  res.json({ ok: true });
});

router.post('/2fa/recovery', requireAuth, async (req, res) => {
  const admin = req.admin;
  if (!admin.totpEnabled) return res.status(400).json({ error: 'Turn on two-factor first.' });
  const { password = '', code = '' } = req.body || {};
  if (!(await bcrypt.compare(password, admin.passwordHash))) return res.status(400).json({ error: 'Password is incorrect.' });
  if (!checkSecondFactor(admin, code)) return res.status(400).json({ error: 'That code is not valid.' });
  const { plain, hashed } = generateRecoveryCodes();
  admin.recoveryCodes = hashed;
  await admin.save();
  res.json({ recoveryCodes: plain });
});

export default router;
