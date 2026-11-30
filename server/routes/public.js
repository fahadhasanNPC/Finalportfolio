import { Router } from 'express';
import { hasDb } from '../db.js';
import { Item, Message, Visit } from '../models.js';
import { ensureSeeded, getProfileDoc } from '../content.js';
import { DEFAULT_PROFILE, DEFAULT_ITEMS } from '../../shared/seed.js';
import { DEFAULT_SETTINGS, groupItems } from '../../shared/schemas.js';

const router = Router();

router.get('/portfolio', async (_req, res) => {
  res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
  if (!hasDb()) {
    return res.json({ profile: DEFAULT_PROFILE, settings: DEFAULT_SETTINGS, items: groupItems(DEFAULT_ITEMS), demo: true });
  }
  const doc = await getProfileDoc();
  const items = await Item.find({ visible: true }).sort({ order: 1, createdAt: 1 }).lean();
  res.json({
    profile: doc.data,
    settings: { ...DEFAULT_SETTINGS, ...doc.settings },
    items: groupItems(items),
  });
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/messages', async (req, res) => {
  const { name = '', email = '', subject = '', body = '', company = '' } = req.body || {};
  // "company" is a hidden honeypot field. Bots fill it, humans don't.
  if (company) return res.status(201).json({ ok: true });
  if (!name.trim() || !EMAIL_RE.test(email) || body.trim().length < 5) {
    return res.status(400).json({ error: 'Please add your name, a valid email and a message.' });
  }
  if (!hasDb()) return res.status(503).json({ error: 'Messages are not configured yet. Please email directly.' });
  await ensureSeeded();
  await Message.create({
    name: name.trim().slice(0, 120),
    email: email.trim().slice(0, 200),
    subject: String(subject).trim().slice(0, 200),
    body: body.trim().slice(0, 5000),
  });
  res.status(201).json({ ok: true });
});

router.post('/visit', async (_req, res) => {
  if (!hasDb()) return res.json({ ok: true });
  await ensureSeeded();
  const day = new Date().toISOString().slice(0, 10);
  await Visit.updateOne({ day }, { $inc: { count: 1 } }, { upsert: true });
  res.json({ ok: true });
});

export default router;
