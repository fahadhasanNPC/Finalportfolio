import { Router } from 'express';
import mongoose from 'mongoose';
import { Item, Message, Visit, Profile, Library, Suggestion } from '../models.js';
import { cleanImdbRows, mergeLibrary, fillPosters, malConfigured, tmdbConfigured, posterUrl } from '../media.js';
import { getProfileDoc, cleanItemData, cleanProfileData, cleanSettings, missingRequired } from '../content.js';
import { SCHEMAS, DEFAULT_SETTINGS } from '../../shared/schemas.js';

const router = Router();
const TYPES = Object.keys(SCHEMAS);
const isId = (id) => mongoose.isValidObjectId(id);

/* ---------- Items (experience, projects, education, ...) ---------- */

router.get('/items', async (req, res) => {
  const { type } = req.query;
  if (type && !TYPES.includes(type)) return res.status(400).json({ error: 'Unknown type.' });
  const items = await Item.find(type ? { type } : {}).sort({ order: 1, createdAt: 1 }).lean();
  res.json(items);
});

router.post('/items', async (req, res) => {
  const { type, data = {}, visible = true } = req.body || {};
  if (!TYPES.includes(type)) return res.status(400).json({ error: 'Unknown type.' });
  const clean = cleanItemData(type, data);
  const missing = missingRequired(SCHEMAS[type].fields, clean);
  if (missing.length) return res.status(400).json({ error: `Required: ${missing.join(', ')}` });
  const last = await Item.findOne({ type }).sort({ order: -1 }).lean();
  const item = await Item.create({ type, data: clean, visible: Boolean(visible), order: last ? last.order + 1 : 0 });
  res.status(201).json(item);
});

router.put('/items/:id', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found.' });
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found.' });
  const { data, visible } = req.body || {};
  if (data) {
    const clean = cleanItemData(item.type, data);
    const missing = missingRequired(SCHEMAS[item.type].fields, clean);
    if (missing.length) return res.status(400).json({ error: `Required: ${missing.join(', ')}` });
    item.data = clean;
    item.markModified('data');
  }
  if (typeof visible === 'boolean') item.visible = visible;
  await item.save();
  res.json(item);
});

router.delete('/items/:id', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found.' });
  await Item.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

router.post('/items/reorder', async (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids) || !ids.every(isId)) return res.status(400).json({ error: 'ids must be an array.' });
  await Item.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i } } } })));
  res.json({ ok: true });
});

/* ---------- Profile & settings ---------- */

router.get('/profile', async (_req, res) => {
  const doc = await getProfileDoc();
  res.json({ data: doc.data, settings: { ...DEFAULT_SETTINGS, ...doc.settings } });
});

router.put('/profile', async (req, res) => {
  const doc = await getProfileDoc();
  const { data, settings } = req.body || {};
  if (data) {
    doc.data = { ...doc.data, ...cleanProfileData(data) };
    doc.markModified('data');
  }
  if (settings) {
    doc.settings = { ...doc.settings, ...cleanSettings(settings) };
    doc.markModified('settings');
  }
  await doc.save();
  res.json({ data: doc.data, settings: { ...DEFAULT_SETTINGS, ...doc.settings } });
});

/* ---------- Messages ---------- */

router.get('/messages', async (_req, res) => {
  res.json(await Message.find().sort({ createdAt: -1 }).limit(500).lean());
});

router.patch('/messages/:id', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found.' });
  const msg = await Message.findByIdAndUpdate(req.params.id, { read: Boolean(req.body?.read) }, { new: true });
  res.json(msg);
});

router.delete('/messages/:id', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found.' });
  await Message.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

/* ---------- Overview stats ---------- */

/* ---------- Watchlist (IMDb import) ---------- */

async function libraryDoc() {
  return (await Library.findOne({ key: 'imdb' })) || new Library({ key: 'imdb', items: [] });
}

function librarySummary(doc) {
  const items = doc.items || [];
  return {
    total: items.length,
    watched: items.filter((x) => x.status === 'watched').length,
    want: items.filter((x) => x.status === 'want').length,
    withPoster: items.filter((x) => x.poster && x.poster !== 'none').length,
    missingPoster: items.filter((x) => !x.poster).length,
    updatedAt: doc.updatedAt || null,
    malConfigured: malConfigured(),
    tmdbConfigured: tmdbConfigured(),
    preview: items.slice(0, 12).map((x) => ({ id: x.id, title: x.title, year: x.year, status: x.status, poster: posterUrl(x.poster) })),
  };
}

router.get('/library', async (_req, res) => {
  res.json(librarySummary(await libraryDoc()));
});

router.post('/library/imdb', async (req, res) => {
  const { rows, status } = req.body || {};
  if (!['watched', 'want'].includes(status)) return res.status(400).json({ error: 'Choose which list this file is.' });
  const incoming = cleanImdbRows(rows, status);
  if (!incoming.length) return res.status(400).json({ error: 'No movies or shows found in that file. Is it an IMDb CSV export?' });
  const doc = await libraryDoc();
  doc.items = mergeLibrary(doc.items.map((x) => x.toObject?.() || x), incoming, status);
  await doc.save();
  res.json({ imported: incoming.length, ...librarySummary(doc) });
});

// Looks up posters in small batches; the dashboard calls this until done.
router.post('/library/posters', async (_req, res) => {
  if (!tmdbConfigured()) return res.status(400).json({ error: 'Add TMDB_API_KEY on the server to load posters.' });
  const doc = await libraryDoc();
  const items = doc.items.map((x) => x.toObject?.() || x);
  const result = await fillPosters(items, 40);
  doc.items = items;
  await doc.save();
  res.json({ ...result, ...librarySummary(doc) });
});

router.delete('/library/imdb', async (req, res) => {
  const { status } = req.query;
  const doc = await libraryDoc();
  doc.items = ['watched', 'want'].includes(status) ? doc.items.filter((x) => x.status !== status) : [];
  await doc.save();
  res.json(librarySummary(doc));
});

/* ---------- Visitor suggestions ---------- */

router.get('/suggestions', async (_req, res) => {
  res.json(await Suggestion.find({}, { ipHash: 0 }).sort({ createdAt: -1 }).limit(500).lean());
});

router.post('/suggestions/seen', async (_req, res) => {
  await Suggestion.updateMany({ seen: false }, { seen: true });
  res.json({ ok: true });
});

router.patch('/suggestions/:id', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found.' });
  const s = await Suggestion.findByIdAndUpdate(req.params.id, { approved: Boolean(req.body?.approved), seen: true }, { new: true, projection: { ipHash: 0 } }).lean();
  if (!s) return res.status(404).json({ error: 'Not found.' });
  res.json(s);
});

router.delete('/suggestions/:id', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Not found.' });
  await Suggestion.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

router.get('/stats', async (_req, res) => {
  const [byType, unread, totalMessages, visits, newSuggestions] = await Promise.all([
    Item.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
    Message.countDocuments({ read: false }),
    Message.countDocuments(),
    Visit.find().sort({ day: -1 }).limit(30).lean(),
    Suggestion.countDocuments({ seen: false }),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  res.json({
    counts: Object.fromEntries(byType.map((t) => [t._id, t.count])),
    unread,
    totalMessages,
    newSuggestions,
    visits: {
      today: visits.find((v) => v.day === today)?.count || 0,
      week: visits.filter((v) => v.day >= weekAgo).reduce((a, v) => a + v.count, 0),
      month: visits.reduce((a, v) => a + v.count, 0),
      days: visits.reverse(),
    },
  });
});

/* ---------- Backup ---------- */

router.get('/export', async (_req, res) => {
  const doc = await getProfileDoc();
  const items = await Item.find().sort({ type: 1, order: 1 }).lean();
  res.json({
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: doc.data,
    settings: doc.settings,
    items: items.map(({ type, data, order, visible }) => ({ type, data, order, visible })),
  });
});

router.post('/import', async (req, res) => {
  const { profile, settings, items } = req.body || {};
  if (!profile || !Array.isArray(items)) return res.status(400).json({ error: 'Invalid backup file.' });
  const cleanItems = items
    .filter((it) => TYPES.includes(it.type))
    .map((it, i) => ({
      type: it.type,
      data: cleanItemData(it.type, it.data || {}),
      order: Number.isFinite(it.order) ? it.order : i,
      visible: it.visible !== false,
    }));
  await Item.deleteMany({});
  if (cleanItems.length) await Item.insertMany(cleanItems);
  await Profile.updateOne(
    { key: 'main' },
    { $set: { data: cleanProfileData(profile), settings: { ...DEFAULT_SETTINGS, ...cleanSettings(settings || {}) } } },
    { upsert: true }
  );
  res.json({ ok: true, imported: cleanItems.length });
});

export default router;
