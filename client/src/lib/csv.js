// Small CSV parser (handles quoted fields, commas and line breaks inside quotes)
// plus the mapping from IMDb's export columns to what the server stores.

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  row.push(field);
  if (row.some((v) => v !== '')) rows.push(row);
  return rows;
}

const pick = (headers, ...names) => {
  const lower = headers.map((h) => h.trim().toLowerCase());
  for (const n of names) {
    const i = lower.indexOf(n);
    if (i >= 0) return i;
  }
  return -1;
};

// Returns { rows, guess } where guess is 'watched' (ratings export) or 'want' (watchlist).
export function readImdbCsv(text, fileName = '') {
  const [headers = [], ...lines] = parseCsv(text);
  const col = {
    id: pick(headers, 'const', 'tconst'),
    title: pick(headers, 'title', 'primary title'),
    type: pick(headers, 'title type', 'titletype'),
    year: pick(headers, 'year'),
    rating: pick(headers, 'your rating'),
    imdbRating: pick(headers, 'imdb rating'),
    genres: pick(headers, 'genres'),
    rated: pick(headers, 'date rated'),
    created: pick(headers, 'created', 'date added'),
  };
  if (col.id < 0 || col.title < 0) throw new Error('This does not look like an IMDb export (no Const or Title column).');
  const get = (line, k) => (col[k] >= 0 ? (line[col[k]] || '').trim() : '');
  const rows = lines.map((line) => ({
    id: get(line, 'id'),
    title: get(line, 'title'),
    type: get(line, 'type'),
    year: get(line, 'year'),
    rating: get(line, 'rating'),
    imdbRating: get(line, 'imdbRating'),
    genres: get(line, 'genres'),
    added: get(line, 'rated') || get(line, 'created'),
  }));
  const rated = rows.filter((r) => r.rating).length;
  const name = fileName.toLowerCase();
  const guess = name.includes('watchlist') ? 'want' : name.includes('rating') || rated > rows.length / 2 ? 'watched' : 'want';
  return { rows, guess };
}
