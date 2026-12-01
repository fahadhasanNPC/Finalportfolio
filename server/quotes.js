// Fetches quotes from free public APIs on the server, so the browser never
// hits their rate limits or CORS rules. One batch is cached for an hour.
//
// Sources, tried in order:
// 1. ZenQuotes (https://zenquotes.io): 50 quotes per call. The free tier allows
//    5 requests per 30 seconds and requires a visible link back, which the
//    homepage shows as "via ZenQuotes".
// 2. DummyJSON (https://dummyjson.com/docs/quotes): a large collection of
//    attributed quotes; used if ZenQuotes is down or rate limited.
import { LINE_MAX } from '../shared/schemas.js';

const TTL = 60 * 60 * 1000;
let cache = { at: 0, data: null };

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();

function normalize(list, source) {
  const seen = new Set();
  return list
    .map((q) => ({ text: clean(q.text), author: clean(q.author) }))
    // Keep lines that fit the fixed space on the homepage.
    .filter((q) => q.text.length >= 12 && q.text.length <= LINE_MAX)
    .filter((q) => !seen.has(q.text) && seen.add(q.text))
    .map((q, i) => ({ _id: `${source}-${i}-${q.text.length}`, text: q.text, author: q.author, kind: 'Quote', source }));
}

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(4000), headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
}

async function fromZenQuotes() {
  const data = await getJson('https://zenquotes.io/api/quotes');
  if (!Array.isArray(data)) throw new Error('ZenQuotes: unexpected response');
  // When rate limited, ZenQuotes answers with a single notice "quote" by zenquotes.io.
  const list = data.filter((q) => q && q.q && !/zenquotes\.io/i.test(q.a || ''));
  return normalize(list.map((q) => ({ text: q.q, author: q.a })), 'zenquotes');
}

async function fromDummyJson() {
  const skip = Math.floor(Math.random() * 1200);
  const data = await getJson(`https://dummyjson.com/quotes?limit=100&skip=${skip}`);
  if (!Array.isArray(data?.quotes)) throw new Error('DummyJSON: unexpected response');
  return normalize(data.quotes.map((q) => ({ text: q.quote, author: q.author })), 'dummyjson');
}

export async function getWebQuotes() {
  if (cache.data && Date.now() - cache.at < TTL) return cache.data;
  for (const source of [fromZenQuotes, fromDummyJson]) {
    try {
      const quotes = await source();
      if (quotes.length >= 5) {
        cache = { at: Date.now(), data: quotes };
        return quotes;
      }
    } catch (err) {
      console.warn('[quotes]', err.message);
    }
  }
  // Every source failed: serve the last good batch if there is one.
  return cache.data || [];
}
