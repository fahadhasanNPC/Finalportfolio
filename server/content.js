import { Profile, Item } from './models.js';
import { connectDB } from './db.js';
import { DEFAULT_PROFILE, DEFAULT_ITEMS } from '../shared/seed.js';
import { DEFAULT_SETTINGS, SCHEMAS, PROFILE_FIELDS, THEMES, SECTIONS } from '../shared/schemas.js';

let seededOnce = false;

// Seed sample content the very first time the database is used.
export async function ensureSeeded() {
  await connectDB();
  if (seededOnce) return;
  const exists = await Profile.exists({ key: 'main' });
  if (!exists) {
    await Profile.create({ key: 'main', data: DEFAULT_PROFILE, settings: DEFAULT_SETTINGS });
    if (DEFAULT_ITEMS.length && (await Item.estimatedDocumentCount()) === 0) {
      await Item.insertMany(DEFAULT_ITEMS.map(({ _id, ...rest }) => rest));
    }
  }
  seededOnce = true;
}

export async function getProfileDoc() {
  await ensureSeeded();
  return Profile.findOne({ key: 'main' });
}

const str = (v, max = 20000) => (v == null ? '' : String(v).slice(0, max));

export function cleanFields(fields, data = {}) {
  const out = {};
  for (const f of fields) {
    if (!(f.name in data)) continue;
    let v = data[f.name];
    if (f.type === 'tags') {
      v = (Array.isArray(v) ? v : String(v || '').split(','))
        .map((s) => String(s).trim())
        .filter(Boolean)
        .slice(0, 30);
    } else if (f.type === 'boolean') {
      v = Boolean(v);
    } else if (f.type === 'number') {
      v = v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v);
    } else if (f.type === 'image' || f.type === 'file') {
      v = str(v, 4_500_000); // allows compressed data URLs
    } else {
      v = str(v);
    }
    out[f.name] = v;
  }
  return out;
}

export function missingRequired(fields, data) {
  return fields.filter((f) => f.required && !String(data[f.name] ?? '').trim()).map((f) => f.label);
}

export const cleanItemData = (type, data) => cleanFields(SCHEMAS[type].fields, data);
export const cleanProfileData = (data) => cleanFields(PROFILE_FIELDS, data);

export function cleanSettings(s = {}) {
  const out = {};
  if (s.theme && THEMES.some((t) => t.id === s.theme)) out.theme = s.theme;
  if ('seoDescription' in s) out.seoDescription = str(s.seoDescription, 300);
  if (Array.isArray(s.sections)) {
    const valid = new Set(SECTIONS.map((x) => x.key));
    const seen = new Set();
    out.sections = s.sections
      .filter((x) => x && valid.has(x.key) && !seen.has(x.key) && seen.add(x.key))
      .map((x) => ({ key: x.key, visible: x.visible !== false }));
    // Append any section missing from the list so nothing gets lost.
    for (const sec of SECTIONS) if (!seen.has(sec.key)) out.sections.push({ key: sec.key, visible: true });
  }
  return out;
}
