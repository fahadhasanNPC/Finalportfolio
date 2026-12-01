import { Router } from 'express';
import { hasDb } from '../db.js';
import crypto from 'node:crypto';
import { Item, Message, Visit, Library, Suggestion } from '../models.js';
import { ensureSeeded, getProfileDoc } from '../content.js';
import { DEFAULT_PROFILE, DEFAULT_ITEMS } from '../../shared/seed.js';
import { DEFAULT_SETTINGS, SUGGEST_CATEGORIES, groupItems } from '../../shared/schemas.js';
import { getAnimeList, cleanMalUser, malConfigured, posterUrl } from '../media.js';
import { getWebQuotes } from '../quotes.js';

const router = Router();

router.get('/portfolio', async (_req, res) => {
  res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
  if (!hasDb()) {
    return res.json({ profile: DEFAULT_PROFILE, settings: DEFAULT_SETTINGS, items: groupItems(DEFAULT_ITEMS), meta: {}, demo: true });
  }
  const doc = await getProfileDoc();
  const [items, library] = await Promise.all([
    Item.find({ visible: true }).sort({ order: 1, createdAt: 1 }).lean(),
    Library.findOne({ key: 'imdb' }, { 'items.id': 1 }).lean(),
  ]);
  const anime = Boolean(malConfigured() && cleanMalUser(doc.data?.myanimelist));
  res.json({
    profile: doc.data,
    settings: { ...DEFAULT_SETTINGS, ...doc.settings },
    items: groupItems(items),
    // Tells the homepage which optional sections have something to show.
    meta: { watchlist: anime || Boolean(library?.items?.length), suggest: true },
  });
});

// Live quotes from the internet for the homepage line. Cached on the server
// and on Vercel's edge for an hour, so the quote APIs see very few requests.
router.get('/quotes', async (_req, res) => {
  const quotes = await getWebQuotes();
  res.set('Cache-Control', quotes.length ? 'public, s-maxage=3600, stale-while-revalidate=86400' : 'no-store');
  res.json({ quotes });
});

/* ---------- Watchlist ---------- */

// Anime from MyAnimeList (live, cached for an hour) plus movies and shows
// from your IMDb import. The MAL username comes from your profile, never
// from the request, so nobody can use your server to fetch other lists.
router.get('/watchlist', async (_req, res) => {
  if (!hasDb()) return res.json({ anime: [], screen: [] });
  const [doc, library] = await Promise.all([getProfileDoc(), Library.findOne({ key: 'imdb' }).lean()]);
  let anime = [];
  let animeError = '';
  try {
    anime = await getAnimeList(doc.data?.myanimelist);
  } catch (err) {
    animeError = err.message;
  }
  const screen = (library?.items || []).map((x) => ({
    ...x,
    poster: posterUrl(x.poster),
    url: `https://www.imdb.com/title/${x.id}/`,
  }));
  res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  res.json({ anime, screen, animeError: animeError ? 'Anime list unavailable right now.' : '' });
});

/* ---------- Visitor suggestions ---------- */

const ipHash = (req) =>
  crypto
    .createHash('sha256')
    .update(`${req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || ''}|${process.env.JWT_SECRET || ''}`)
    .digest('hex')
    .slice(0, 24);

router.get('/suggestions', async (_req, res) => {
  if (!hasDb()) return res.json({ suggestions: [] });
  const list = await Suggestion.find({ approved: true }, { category: 1, title: 1, note: 1, name: 1, createdAt: 1 })
    .sort({ createdAt: -1 })
    .limit(24)
    .lean();
  res.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=600');
  res.json({ suggestions: list });
});

router.post('/suggestions', async (req, res) => {
  const { category = '', title = '', note = '', name = '', company = '' } = req.body || {};
  if (company) return res.status(201).json({ ok: true }); // honeypot: bots fill it, humans never see it
  const t = String(title).trim();
  if (!SUGGEST_CATEGORIES.includes(category) || t.length < 2) {
    return res.status(400).json({ error: 'Pick a category and add a title.' });
  }
  if (!hasDb()) return res.status(503).json({ error: 'Suggestions are not configured yet.' });
  const hash = ipHash(req);
  // At most 5 suggestions per visitor per hour.
  const recent = await Suggestion.countDocuments({ ipHash: hash, createdAt: { $gt: new Date(Date.now() - 3600_000) } });
  if (recent >= 5) return res.status(429).json({ error: 'Thanks! That is plenty for now. Try again in an hour.' });
  await Suggestion.create({
    category,
    title: t.slice(0, 120),
    note: String(note).trim().slice(0, 400),
    name: String(name).trim().slice(0, 60),
    ipHash: hash,
  });
  res.status(201).json({ ok: true });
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
