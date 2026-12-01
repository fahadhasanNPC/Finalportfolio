// Watchlist data: anime live from MyAnimeList, movies and shows from an
// IMDb CSV export, with posters looked up on TMDB.
//
// Environment variables (both optional, both free):
//   MAL_CLIENT_ID  - create an app at https://myanimelist.net/apiconfig
//   TMDB_API_KEY   - create a key at https://www.themoviedb.org/settings/api

export const malConfigured = () => Boolean(process.env.MAL_CLIENT_ID);
export const tmdbConfigured = () => Boolean(process.env.TMDB_API_KEY);

const TMDB_IMG = 'https://image.tmdb.org/t/p/w342';

/* ---------------- MyAnimeList ---------------- */

const MAL_TTL = 60 * 60 * 1000;
const malCache = new Map();

// MAL list statuses mapped onto the three the site shows.
const MAL_STATUS = { watching: 'watching', on_hold: 'watching', completed: 'watched', plan_to_watch: 'want' };

export function cleanMalUser(u) {
  const v = String(u || '').trim().replace(/^https?:\/\/(www\.)?myanimelist\.net\/(profile|animelist)\//i, '').replace(/[/?#].*$/, '');
  return /^[A-Za-z0-9_-]{2,40}$/.test(v) ? v : '';
}

export async function getAnimeList(username) {
  const user = cleanMalUser(username);
  if (!user || !malConfigured()) return [];
  const hit = malCache.get(user);
  if (hit && Date.now() - hit.at < MAL_TTL) return hit.items;

  const items = [];
  let url =
    `https://api.myanimelist.net/v2/users/${encodeURIComponent(user)}/animelist` +
    '?fields=list_status,num_episodes,start_season,mean,media_type&limit=500&nsfw=false&sort=list_updated_at';
  // Follow paging, but cap it so a huge list cannot slow the page down.
  for (let page = 0; url && page < 3; page++) {
    const res = await fetch(url, { headers: { 'X-MAL-CLIENT-ID': process.env.MAL_CLIENT_ID }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) {
      if (hit) return hit.items; // serve the last good copy
      throw new Error(res.status === 403 || res.status === 404 ? 'MyAnimeList list is private or the username is wrong.' : `MyAnimeList answered ${res.status}`);
    }
    const data = await res.json();
    for (const { node, list_status: ls } of data.data || []) {
      const status = MAL_STATUS[ls?.status];
      if (!status) continue; // dropped titles stay off the site
      items.push({
        id: `mal-${node.id}`,
        title: node.title,
        year: node.start_season?.year ? String(node.start_season.year) : '',
        kind: node.media_type === 'movie' ? 'anime movie' : 'anime',
        status,
        rating: ls.score || null,
        score: node.mean || null,
        progress: status === 'watching' && node.num_episodes ? `${ls.num_episodes_watched || 0}/${node.num_episodes} eps` : '',
        poster: node.main_picture?.large || node.main_picture?.medium || '',
        url: `https://myanimelist.net/anime/${node.id}`,
      });
    }
    url = data.paging?.next || '';
  }
  malCache.set(user, { at: Date.now(), items });
  return items;
}

/* ---------------- IMDb CSV ---------------- */

const TV_TYPES = /tv series|tv mini series|tvseries|tvminiseries/i;
const MOVIE_TYPES = /^(movie|tv movie|tv special|short|video|tvmovie|tvspecial|tvshort)$/i;

const num = (v, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

// Rows arrive already parsed by the dashboard; this validates and trims them.
export function cleanImdbRows(rows, status) {
  if (!Array.isArray(rows)) return [];
  const out = new Map();
  for (const r of rows.slice(0, 3000)) {
    const id = String(r?.id || '').trim();
    const type = String(r?.type || '').trim();
    if (!/^tt\d{5,10}$/.test(id) || !r.title) continue;
    const kind = TV_TYPES.test(type) ? 'tv' : MOVIE_TYPES.test(type) || !type ? 'movie' : null;
    if (!kind) continue; // skips episodes, games and podcasts
    out.set(id, {
      id,
      title: String(r.title).slice(0, 300),
      year: String(r.year || '').replace(/[^\d–-]/g, '').slice(0, 9),
      kind,
      status: status === 'want' ? 'want' : 'watched',
      rating: num(r.rating, 1, 10),
      imdbRating: num(r.imdbRating, 0, 10),
      genres: String(r.genres || '').slice(0, 120),
      poster: '',
      added: String(r.added || '').slice(0, 10),
    });
  }
  return [...out.values()];
}

// Merge a new upload into the library. An upload replaces everything with
// the same status; a title in both lists counts as watched.
export function mergeLibrary(existing, incoming, status) {
  const posters = new Map(existing.filter((x) => x.poster).map((x) => [x.id, x.poster]));
  const keep = existing.filter((x) => x.status !== status);
  const map = new Map(keep.map((x) => [x.id, x]));
  for (const item of incoming) {
    const prev = map.get(item.id);
    if (prev && prev.status === 'watched' && item.status === 'want') continue;
    map.set(item.id, { ...item, poster: posters.get(item.id) || '' });
  }
  return [...map.values()];
}

/* ---------------- TMDB posters ---------------- */

async function tmdbPoster(imdbId) {
  const url = `https://api.themoviedb.org/3/find/${imdbId}?external_source=imdb_id&api_key=${encodeURIComponent(process.env.TMDB_API_KEY)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (res.status === 401) throw Object.assign(new Error('TMDB_API_KEY was rejected by TMDB.'), { status: 400 });
  if (!res.ok) return res.status === 429 ? '' : 'none'; // 429 = try again later
  const data = await res.json();
  const hit = data.movie_results?.[0] || data.tv_results?.[0];
  return hit?.poster_path || 'none';
}

// Looks up posters for up to `limit` titles that have none yet.
export async function fillPosters(items, limit = 40) {
  const todo = items.filter((x) => !x.poster).slice(0, limit);
  const queue = [...todo];
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const item = queue.shift();
      try {
        item.poster = (await tmdbPoster(item.id)) || '';
      } catch (err) {
        if (err.status === 400) throw err;
      }
    }
  });
  await Promise.all(workers);
  return { looked: todo.length, remaining: items.filter((x) => !x.poster).length };
}

export const posterUrl = (p) => (p && p !== 'none' ? (p.startsWith('http') ? p : TMDB_IMG + p) : '');
