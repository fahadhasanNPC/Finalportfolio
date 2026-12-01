import { useEffect, useState } from 'react';
import { PaperPlaneTilt, CheckCircle } from '@phosphor-icons/react';
import { SUGGEST_CATEGORIES } from '@shared/schemas.js';
import { api } from '../lib/api.js';
import { cx } from '../lib/utils.js';
import { Section, SectionHeading, Reveal, Button } from './ui.jsx';

// Visitors suggest movies, shows, games, music and more. Suggestions go to
// your dashboard; only the ones you approve show up in the wall here.

const field =
  'w-full rounded-xl border border-line bg-bg px-4 py-3 text-fg placeholder:text-muted/70 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25';

const PLACEHOLDER = {
  Movie: 'e.g. a film you think I would love',
  Show: 'e.g. a series worth binging',
  Anime: 'e.g. an anime I should not miss',
  Game: 'e.g. a game to play next',
  Music: 'e.g. an album, artist or song',
  Book: 'e.g. a book that changed your mind',
  Other: 'Anything else: a podcast, a tool, a place',
};

const EMPTY = { category: 'Movie', title: '', note: '', name: '', company: '' };

export default function Suggest() {
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState({ s: 'idle', msg: '' });
  const [wall, setWall] = useState([]);

  useEffect(() => {
    api('/suggestions')
      .then((r) => setWall(r.suggestions || []))
      .catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setState({ s: 'loading', msg: '' });
    try {
      await api('/suggestions', { method: 'POST', body: form });
      setState({ s: 'done', msg: 'Thanks! Your suggestion is on my list.' });
      setForm((f) => ({ ...EMPTY, category: f.category, name: f.name }));
    } catch (err) {
      setState({ s: 'error', msg: err.message });
    }
  }

  return (
    <Section id="suggest">
      <SectionHeading title="Suggest something" sub="Think I would love a movie, show, game, album or book? Tell me. I read every one." />
      <div className="grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-14">
        <Reveal>
          <form onSubmit={submit} className="rounded-3xl border border-line bg-surface p-6 md:p-8">
            <fieldset>
              <legend className="mb-3 text-sm text-muted">What kind of thing?</legend>
              <div className="flex flex-wrap gap-2">
                {SUGGEST_CATEGORIES.map((c) => (
                  <label
                    key={c}
                    className={cx(
                      'cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40',
                      form.category === c ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:text-fg',
                    )}
                  >
                    <input type="radio" name="category" value={c} checked={form.category === c} onChange={set('category')} className="sr-only" />
                    {c}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 grid gap-4">
              <label className="grid gap-2">
                <span className="text-sm text-muted">Title</span>
                <input required minLength={2} maxLength={120} value={form.title} onChange={set('title')} placeholder={PLACEHOLDER[form.category]} className={field} />
              </label>
              <label className="grid gap-2">
                <span className="text-sm text-muted">Why? <span className="opacity-60">(optional)</span></span>
                <textarea rows={3} maxLength={400} value={form.note} onChange={set('note')} placeholder="What makes it worth it?" className={cx(field, 'resize-y')} />
              </label>
              <label className="grid gap-2">
                <span className="text-sm text-muted">Your name <span className="opacity-60">(optional, shown if I feature it)</span></span>
                <input maxLength={60} value={form.name} onChange={set('name')} className={field} />
              </label>
              {/* Honeypot: hidden from people, bots fill it in */}
              <input type="text" tabIndex={-1} autoComplete="off" value={form.company} onChange={set('company')} className="hidden" aria-hidden="true" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Button type="submit" disabled={state.s === 'loading'}>
                {state.s === 'loading' ? 'Sending...' : 'Send suggestion'} <PaperPlaneTilt size={16} />
              </Button>
              {state.msg && (
                <p role="status" className={cx('inline-flex items-center gap-1.5 text-sm', state.s === 'error' ? 'text-danger' : 'text-accent')}>
                  {state.s === 'done' && <CheckCircle size={16} weight="fill" />} {state.msg}
                </p>
              )}
            </div>
          </form>
        </Reveal>

        <Reveal delay={0.08}>
          <h3 className="font-display text-lg font-semibold">From visitors</h3>
          {wall.length === 0 ? (
            <p className="mt-3 text-sm text-muted">The best suggestions get featured here. Yours could be first.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {wall.slice(0, 8).map((s) => (
                <li key={s._id} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">{s.title}</p>
                    <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-accent">{s.category}</span>
                  </div>
                  {s.note && <p className="mt-1 line-clamp-3 text-sm text-muted">{s.note}</p>}
                  <p className="mt-2 text-xs text-muted">{s.name ? `Suggested by ${s.name}` : 'Suggested by a visitor'}</p>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>
    </Section>
  );
}
