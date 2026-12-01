import { useEffect, useMemo, useState } from 'react';
import { Star } from '@phosphor-icons/react';
import { WATCH_STATUSES } from '@shared/schemas.js';
import { api } from '../lib/api.js';
import { cx } from '../lib/utils.js';
import { Section, SectionHeading, Reveal } from './ui.jsx';

// Anime (live from MyAnimeList) and movies/shows (from your IMDb import),
// filterable by Watching / Watched / Want to watch.

const PAGE = 12;
const STATUS_LABEL = { watching: 'Watching', watched: 'Watched', want: 'Want to watch' };

function Poster({ item }) {
  const [broken, setBroken] = useState(false);
  return (
    <a href={item.url} target="_blank" rel="noreferrer" className="group block" title={item.title}>
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-line bg-surface">
        {item.poster && !broken ? (
          <img
            src={item.poster}
            alt={`Poster of ${item.title}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
            className="size-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          // No poster: a typographic card instead.
          <div
            className="flex size-full flex-col justify-end p-3"
            style={{ background: 'radial-gradient(circle at 30% 20%, color-mix(in oklab, var(--accent) 18%, transparent), transparent 70%)' }}
          >
            <p className="line-clamp-4 font-display text-base font-semibold leading-tight">{item.title}</p>
            {item.year && <p className="mt-1 font-mono text-[11px] text-muted">{item.year}</p>}
          </div>
        )}
        {item.status === 'watching' && (
          <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-fg">
            {item.progress || 'Watching'}
          </span>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent opacity-0 transition group-hover:opacity-100" />
      </div>
      {/* Text cards already show the title and year, so skip them here */}
      {item.poster && !broken && <p className="mt-2 truncate text-sm font-medium group-hover:text-accent">{item.title}</p>}
      <p className={cx('flex items-center gap-2 font-mono text-[11px] text-muted', !(item.poster && !broken) && 'mt-2')}>
        {item.poster && !broken && item.year && <span>{item.year}</span>}
        {item.rating ? (
          <span className="inline-flex items-center gap-0.5 text-accent" title="My rating">
            <Star size={11} weight="fill" /> {item.rating}/10
          </span>
        ) : null}
        {item.status !== 'watching' && <span className="truncate">{STATUS_LABEL[item.status]}</span>}
      </p>
    </a>
  );
}

export default function Watchlist() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState(null);
  const [status, setStatus] = useState('all');
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    api('/watchlist')
      .then(setData)
      .catch(() => setData({ anime: [], screen: [] }));
  }, []);

  const tabs = useMemo(() => {
    if (!data) return [];
    const screen = [...data.screen].sort((a, b) => (b.added || '').localeCompare(a.added || ''));
    return [
      { id: 'screen', label: 'Movies & TV', items: screen, credit: 'Lists from IMDb. Posters from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.' },
      { id: 'anime', label: 'Anime', items: data.anime, credit: 'Anime list live from MyAnimeList.' },
    ].filter((t) => t.items.length);
  }, [data]);

  const current = tabs.find((t) => t.id === tab) || tabs[0];
  const statuses = WATCH_STATUSES.filter((s) => s.id === 'all' || current?.items.some((x) => x.status === s.id));
  const items = (current?.items || []).filter((x) => status === 'all' || x.status === status);

  if (data && !tabs.length) return null;

  return (
    <Section id="watchlist">
      <SectionHeading title="Watchlist" sub="What I am watching now, what I have watched and what is next on the list." />

      {!data ? (
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="skeleton aspect-[2/3] rounded-2xl" />
          ))}
        </div>
      ) : (
        <Reveal>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            {tabs.length > 1 && (
              <div role="tablist" className="inline-flex rounded-full border border-line p-1">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={current.id === t.id}
                    onClick={() => {
                      setTab(t.id);
                      setStatus('all');
                      setLimit(PAGE);
                    }}
                    className={cx('rounded-full px-4 py-1.5 text-sm transition', current.id === t.id ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg')}
                  >
                    {t.label} <span className="ml-1 text-xs opacity-70">{t.items.length}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {statuses.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setStatus(s.id);
                    setLimit(PAGE);
                  }}
                  aria-pressed={status === s.id}
                  className={cx('rounded-full border px-3 py-1 text-sm transition', status === s.id ? 'border-accent/60 text-accent' : 'border-line text-muted hover:text-fg')}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
            {items.slice(0, limit).map((x) => (
              <Poster key={x.id} item={x} />
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-[60ch] text-xs text-muted">{current.credit}</p>
            {items.length > limit && (
              <button onClick={() => setLimit((l) => l + PAGE * 2)} className="rounded-full border border-line px-4 py-2 text-sm transition hover:border-accent/60">
                Show more ({items.length - limit} left)
              </button>
            )}
          </div>
        </Reveal>
      )}
    </Section>
  );
}
