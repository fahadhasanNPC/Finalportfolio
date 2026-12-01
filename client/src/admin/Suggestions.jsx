import { useEffect, useMemo, useState } from 'react';
import { Lightbulb, Trash, Eye, EyeSlash } from '@phosphor-icons/react';
import { SUGGEST_CATEGORIES } from '@shared/schemas.js';
import { api } from '../lib/api.js';
import { cx } from '../lib/utils.js';
import { PageHeader } from './AdminApp.jsx';
import { useToast } from './Toast.jsx';

const fmt = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function Suggestions() {
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState('All');
  const toast = useToast();

  useEffect(() => {
    api('/admin/suggestions', { auth: true })
      .then((l) => {
        setList(l);
        if (l.some((s) => !s.seen)) api('/admin/suggestions/seen', { method: 'POST', auth: true }).catch(() => {});
      })
      .catch((e) => toast(e.message, 'error'));
  }, [toast]);

  const shown = useMemo(() => (list || []).filter((s) => filter === 'All' || s.category === filter), [list, filter]);

  async function toggle(s) {
    const approved = !s.approved;
    setList((l) => l.map((x) => (x._id === s._id ? { ...x, approved } : x)));
    try {
      await api(`/admin/suggestions/${s._id}`, { method: 'PATCH', auth: true, body: { approved } });
      toast(approved ? 'Now shown on your site' : 'Hidden from your site');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function remove(s) {
    if (!confirm(`Delete the suggestion "${s.title}"?`)) return;
    try {
      await api(`/admin/suggestions/${s._id}`, { method: 'DELETE', auth: true });
      setList((l) => l.filter((x) => x._id !== s._id));
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  return (
    <>
      <PageHeader title="Suggestions" sub="What visitors think you should watch, play, hear or read. Only the ones you choose to show appear on your site." />
      <div className="mb-5 flex flex-wrap gap-2">
        {['All', ...SUGGEST_CATEGORIES].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilter(c)}
            aria-pressed={filter === c}
            className={cx('rounded-full border px-3 py-1 text-sm transition', filter === c ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:text-fg')}
          >
            {c}
            {list && c !== 'All' && <span className="ml-1.5 text-xs opacity-70">{list.filter((s) => s.category === c).length}</span>}
          </button>
        ))}
      </div>

      {!list ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-20 rounded-2xl" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <div className="grid place-items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <Lightbulb size={32} className="text-muted" />
          <p className="mt-3 font-medium">No suggestions yet</p>
          <p className="mt-1 text-sm text-muted">When visitors use the Suggest section on your site, their ideas land here.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {shown.map((s) => (
            <li key={s._id} className="flex items-start gap-4 rounded-2xl border border-line bg-surface p-4">
              <span className="mt-0.5 shrink-0 rounded-full border border-line px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-accent">{s.category}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {s.title}
                  {!s.seen && <span className="ml-2 rounded-full bg-accent px-1.5 py-0.5 align-middle text-[10px] font-semibold text-accent-fg">NEW</span>}
                </p>
                {s.note && <p className="mt-1 text-sm text-muted">{s.note}</p>}
                <p className="mt-2 text-xs text-muted">
                  {s.name ? `From ${s.name}` : 'Anonymous'} · {fmt(s.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggle(s)}
                className={cx('inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition', s.approved ? 'border-accent/50 text-accent' : 'border-line text-muted hover:text-fg')}
              >
                {s.approved ? <Eye size={14} /> : <EyeSlash size={14} />} {s.approved ? 'Shown' : 'Hidden'}
              </button>
              <button type="button" onClick={() => remove(s)} aria-label="Delete suggestion" className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger">
                <Trash size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
