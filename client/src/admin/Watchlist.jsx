import { useEffect, useRef, useState } from 'react';
import { UploadSimple, ImageSquare, Trash, CheckCircle, WarningCircle, ArrowSquareOut } from '@phosphor-icons/react';
import { api } from '../lib/api.js';
import { readImdbCsv } from '../lib/csv.js';
import { cx } from '../lib/utils.js';
import { Button } from '../components/ui.jsx';
import { inputCls } from './Field.jsx';
import { PageHeader } from './AdminApp.jsx';
import { useToast } from './Toast.jsx';

function Card({ title, sub, children }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-6">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function EnvBadge({ ok, name }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px]', ok ? 'border-accent/40 text-accent' : 'border-line text-muted')}>
      {ok ? <CheckCircle size={12} weight="fill" /> : <WarningCircle size={12} />} {name} {ok ? 'set' : 'missing'}
    </span>
  );
}

export default function Watchlist() {
  const toast = useToast();
  const [info, setInfo] = useState(null);
  const [mal, setMal] = useState('');
  const [savingMal, setSavingMal] = useState(false);
  const [parsed, setParsed] = useState(null); // { rows, status, fileName }
  const [busy, setBusy] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    api('/admin/library', { auth: true }).then(setInfo).catch((e) => toast(e.message, 'error'));
    api('/admin/profile', { auth: true })
      .then((r) => setMal(r.data?.myanimelist || ''))
      .catch(() => {});
  }, [toast]);

  async function saveMal(e) {
    e.preventDefault();
    setSavingMal(true);
    try {
      await api('/admin/profile', { method: 'PUT', auth: true, body: { data: { myanimelist: mal.trim() } } });
      toast(mal.trim() ? 'MyAnimeList connected' : 'MyAnimeList removed');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSavingMal(false);
    }
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { rows, guess } = readImdbCsv(await file.text(), file.name);
      if (!rows.length) throw new Error('That file has no rows.');
      setParsed({ rows, status: guess, fileName: file.name });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function fetchPosters() {
    setBusy('posters');
    try {
      let last = Infinity;
      // Ask for 40 at a time until nothing is left or no progress is made.
      for (let i = 0; i < 200; i++) {
        const r = await api('/admin/library/posters', { method: 'POST', auth: true });
        setInfo(r);
        if (!r.missingPoster || r.missingPoster >= last) break;
        last = r.missingPoster;
      }
      toast('Posters updated');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy('');
    }
  }

  async function upload() {
    setBusy('upload');
    try {
      const r = await api('/admin/library/imdb', { method: 'POST', auth: true, body: { rows: parsed.rows, status: parsed.status } });
      setInfo(r);
      setParsed(null);
      toast(`Imported ${r.imported} titles`);
      if (r.tmdbConfigured && r.missingPoster) fetchPosters();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy((b) => (b === 'upload' ? '' : b));
    }
  }

  async function clear(status) {
    const label = status === 'want' ? 'your watchlist' : status === 'watched' ? 'your watched titles' : 'all imported titles';
    if (!confirm(`Remove ${label}? You can import the CSV again any time.`)) return;
    try {
      setInfo(await api(`/admin/library/imdb${status ? `?status=${status}` : ''}`, { method: 'DELETE', auth: true }));
      toast('Removed');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <>
      <PageHeader title="Watchlist" sub="Show the anime, movies and shows you have watched or want to watch." />
      {!info ? (
        <div className="skeleton h-96 rounded-3xl" />
      ) : (
        <div className="space-y-6">
          <Card title="Anime from MyAnimeList" sub="Your public anime list loads live and refreshes every hour. Dropped titles are left out.">
            <form onSubmit={saveMal} className="flex flex-wrap items-center gap-3">
              <input
                value={mal}
                onChange={(e) => setMal(e.target.value)}
                placeholder="Your MyAnimeList username"
                maxLength={40}
                aria-label="MyAnimeList username"
                className={cx(inputCls, 'max-w-xs')}
              />
              <Button type="submit" disabled={savingMal}>{savingMal ? 'Saving...' : 'Save'}</Button>
              <EnvBadge ok={info.malConfigured} name="MAL_CLIENT_ID" />
            </form>
            {!info.malConfigured && (
              <p className="mt-3 text-xs text-muted">
                Create a free app at{' '}
                <a className="text-accent hover:underline" href="https://myanimelist.net/apiconfig" target="_blank" rel="noreferrer">myanimelist.net/apiconfig</a>, then add its Client ID as MAL_CLIENT_ID in your .env and on Vercel.
              </p>
            )}
          </Card>

          <Card title="Movies and shows from IMDb" sub="IMDb has no free API, so import your lists as CSV. On IMDb open Your watchlist or Your ratings, click the three dots, choose Export, then upload the file here. Upload again whenever your list changes.">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-line p-4">
                <p className="font-display text-2xl font-semibold">{info.watched}</p>
                <p className="text-xs text-muted">Watched</p>
              </div>
              <div className="rounded-2xl border border-line p-4">
                <p className="font-display text-2xl font-semibold">{info.want}</p>
                <p className="text-xs text-muted">Want to watch</p>
              </div>
              <div className="rounded-2xl border border-line p-4">
                <p className="font-display text-2xl font-semibold">
                  {info.withPoster}
                  <span className="text-base text-muted">/{info.total}</span>
                </p>
                <p className="text-xs text-muted">With posters</p>
              </div>
            </div>

            {parsed ? (
              <div className="mt-5 rounded-2xl border border-accent/40 p-4">
                <p className="text-sm">
                  <span className="font-medium">{parsed.fileName}</span>: {parsed.rows.length} rows found. Which list is this?
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    ['watched', 'Watched / Ratings'],
                    ['want', 'Watchlist (want to watch)'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setParsed((p) => ({ ...p, status: id }))}
                      aria-pressed={parsed.status === id}
                      className={cx('rounded-full border px-3.5 py-1.5 text-sm transition', parsed.status === id ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:text-fg')}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted">This replaces the titles currently in that list. Episodes, games and podcasts are skipped.</p>
                <div className="mt-4 flex gap-2">
                  <Button type="button" onClick={upload} disabled={busy === 'upload'}>{busy === 'upload' ? 'Importing...' : 'Import'}</Button>
                  <Button type="button" variant="ghost" onClick={() => setParsed(null)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} className="hidden" />
                <Button type="button" onClick={() => fileRef.current?.click()}>
                  <UploadSimple size={16} /> Upload IMDb CSV
                </Button>
                <Button type="button" variant="ghost" onClick={fetchPosters} disabled={!info.tmdbConfigured || !info.missingPoster || busy === 'posters'}>
                  <ImageSquare size={16} /> {busy === 'posters' ? `Loading posters... ${info.missingPoster} left` : 'Load missing posters'}
                </Button>
                <EnvBadge ok={info.tmdbConfigured} name="TMDB_API_KEY" />
                {info.total > 0 && (
                  <Button type="button" variant="danger" onClick={() => clear()}>
                    <Trash size={16} /> Remove all
                  </Button>
                )}
              </div>
            )}
            {!info.tmdbConfigured && (
              <p className="mt-3 text-xs text-muted">
                Posters are optional. For them, get a free API key at{' '}
                <a className="text-accent hover:underline" href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">themoviedb.org</a> and add it as TMDB_API_KEY. Without one, titles show as clean text cards.
              </p>
            )}

            {info.preview?.length > 0 && (
              <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6">
                {info.preview.map((x) => (
                  <a key={x.id} href={`https://www.imdb.com/title/${x.id}/`} target="_blank" rel="noreferrer" className="group" title={x.title}>
                    <div className="aspect-[2/3] overflow-hidden rounded-xl border border-line bg-bg">
                      {x.poster ? (
                        <img src={x.poster} alt="" loading="lazy" className="size-full object-cover" />
                      ) : (
                        <div className="grid size-full place-items-center p-2 text-center text-[11px] text-muted">{x.title}</div>
                      )}
                    </div>
                    <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted group-hover:text-fg">
                      {x.title} <ArrowSquareOut size={10} className="shrink-0" />
                    </p>
                  </a>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
