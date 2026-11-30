import { useEffect, useState } from 'react';
import { Tray, Trash, EnvelopeSimple, EnvelopeOpen, ArrowBendUpLeft } from '@phosphor-icons/react';
import { api } from '../lib/api.js';
import { cx } from '../lib/utils.js';
import { PageHeader } from './AdminApp.jsx';
import { useToast } from './Toast.jsx';

const fmt = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function Messages({ onUnreadChange }) {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(null);
  const toast = useToast();

  useEffect(() => {
    api('/admin/messages', { auth: true })
      .then(setList)
      .catch((e) => toast(e.message, 'error'));
  }, [toast]);

  useEffect(() => {
    if (list) onUnreadChange?.(list.filter((m) => !m.read).length);
  }, [list, onUnreadChange]);

  async function setRead(m, read) {
    setList((l) => l.map((x) => (x._id === m._id ? { ...x, read } : x)));
    api(`/admin/messages/${m._id}`, { method: 'PATCH', auth: true, body: { read } }).catch((e) => toast(e.message, 'error'));
  }

  async function remove(m) {
    if (!confirm('Delete this message?')) return;
    try {
      await api(`/admin/messages/${m._id}`, { method: 'DELETE', auth: true });
      setList((l) => l.filter((x) => x._id !== m._id));
      toast('Message deleted');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function expand(m) {
    setOpen(open === m._id ? null : m._id);
    if (!m.read) setRead(m, true);
  }

  return (
    <>
      <PageHeader title="Messages" sub="Sent from the contact form on your site." />
      {!list ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-20 rounded-2xl" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="grid place-items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <Tray size={32} className="text-muted" />
          <p className="mt-3 font-medium">Inbox is empty</p>
          <p className="mt-1 text-sm text-muted">Messages from your contact form will show up here.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {list.map((m) => (
            <li key={m._id} className={cx('rounded-2xl border bg-surface transition', m.read ? 'border-line' : 'border-accent/50')}>
              <button onClick={() => expand(m)} className="flex w-full items-start gap-4 p-4 text-left" aria-expanded={open === m._id}>
                <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', m.read ? 'bg-transparent' : 'bg-accent')} aria-label={m.read ? undefined : 'Unread'} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className={cx('truncate', !m.read && 'font-semibold')}>{m.name}</span>
                    <span className="shrink-0 text-xs text-muted">{fmt(m.createdAt)}</span>
                  </span>
                  <span className="block truncate text-sm text-muted">{m.subject || m.body}</span>
                </span>
              </button>
              {open === m._id && (
                <div className="border-t border-line px-4 pb-4 pl-10 pt-4">
                  <p className="text-sm text-muted">{m.email}</p>
                  {m.subject && <p className="mt-2 font-medium">{m.subject}</p>}
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{m.body}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + (m.subject || 'Your message'))}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-accent-fg"
                    >
                      <ArrowBendUpLeft size={14} /> Reply
                    </a>
                    <button onClick={() => setRead(m, !m.read)} className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-1.5 text-sm">
                      {m.read ? <EnvelopeSimple size={14} /> : <EnvelopeOpen size={14} />} Mark {m.read ? 'unread' : 'read'}
                    </button>
                    <button onClick={() => remove(m)} className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm text-muted hover:text-danger">
                      <Trash size={14} /> Delete
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
