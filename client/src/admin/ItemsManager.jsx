import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, PencilSimple, Trash, ArrowUp, ArrowDown, Eye, EyeSlash, X, Star, Tray } from '@phosphor-icons/react';
import { SCHEMAS } from '@shared/schemas.js';
import { api } from '../lib/api.js';
import { cx } from '../lib/utils.js';
import { Button } from '../components/ui.jsx';
import { PageHeader } from './AdminApp.jsx';
import Field from './Field.jsx';
import { useToast } from './Toast.jsx';

export default function ItemsManager({ type }) {
  const schema = SCHEMAS[type];
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null); // null | {} (new) | item
  const toast = useToast();

  const load = useCallback(() => {
    api(`/admin/items?type=${type}`, { auth: true })
      .then(setItems)
      .catch((e) => toast(e.message, 'error'));
  }, [type, toast]);

  useEffect(() => {
    setItems(null);
    setEditing(null);
    load();
  }, [load]);

  async function toggleVisible(item) {
    const prev = items;
    setItems((list) => list.map((i) => (i._id === item._id ? { ...i, visible: !i.visible } : i)));
    try {
      await api(`/admin/items/${item._id}`, { method: 'PUT', auth: true, body: { visible: !item.visible } });
    } catch (e) {
      setItems(prev);
      toast(e.message, 'error');
    }
  }

  async function move(index, dir) {
    const next = [...items];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setItems(next);
    try {
      await api('/admin/items/reorder', { method: 'POST', auth: true, body: { ids: next.map((i) => i._id) } });
    } catch (e) {
      toast(e.message, 'error');
      load();
    }
  }

  async function remove(item) {
    if (!confirm(`Delete "${item.data[schema.title] || 'this item'}"? This cannot be undone.`)) return;
    try {
      await api(`/admin/items/${item._id}`, { method: 'DELETE', auth: true });
      setItems((list) => list.filter((i) => i._id !== item._id));
      toast('Deleted');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function save(data) {
    const isNew = !editing?._id;
    const saved = await api(isNew ? '/admin/items' : `/admin/items/${editing._id}`, {
      method: isNew ? 'POST' : 'PUT',
      auth: true,
      body: isNew ? { type, data } : { data },
    });
    setItems((list) => (isNew ? [...list, saved] : list.map((i) => (i._id === saved._id ? saved : i))));
    setEditing(null);
    toast(isNew ? 'Added' : 'Saved');
  }

  return (
    <>
      <PageHeader title={schema.label} sub="Reorder with the arrows. Hidden items stay saved but are not shown on your site.">
        <Button onClick={() => setEditing({})}>
          <Plus size={16} weight="bold" /> Add {schema.singular}
        </Button>
      </PageHeader>

      {!items ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-[72px] rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="grid place-items-center rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <Tray size={32} className="text-muted" />
          <p className="mt-3 font-medium">No {schema.label.toLowerCase()} yet</p>
          <p className="mt-1 text-sm text-muted">Add your first {schema.singular} and it will appear on your site.</p>
          <Button className="mt-5" onClick={() => setEditing({})}>
            <Plus size={16} /> Add {schema.singular}
          </Button>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li
              key={item._id}
              className={cx('flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 pl-4 transition', !item.visible && 'opacity-55')}
            >
              {(item.data.cover || item.data.image || item.data.logo) && (
                <img src={item.data.cover || item.data.image || item.data.logo} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate font-medium">
                  {item.data[schema.title] || 'Untitled'}
                  {item.data.featured && <Star size={14} weight="fill" className="shrink-0 text-accent" aria-label="Featured" />}
                </p>
                <p className="truncate text-sm text-muted">{item.data[schema.subtitle]}</p>
              </div>
              <div className="flex shrink-0 items-center">
                <IconBtn label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                  <ArrowUp size={16} />
                </IconBtn>
                <IconBtn label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                  <ArrowDown size={16} />
                </IconBtn>
                <IconBtn label={item.visible ? 'Hide' : 'Show'} onClick={() => toggleVisible(item)}>
                  {item.visible ? <Eye size={16} /> : <EyeSlash size={16} />}
                </IconBtn>
                <IconBtn label="Edit" onClick={() => setEditing(item)}>
                  <PencilSimple size={16} />
                </IconBtn>
                <IconBtn label="Delete" onClick={() => remove(item)} danger>
                  <Trash size={16} />
                </IconBtn>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Editor schema={schema} item={editing} onClose={() => setEditing(null)} onSave={save} />
    </>
  );
}

function IconBtn({ label, children, danger, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'grid size-9 place-items-center rounded-full text-muted transition disabled:opacity-30',
        danger ? 'hover:bg-danger/10 hover:text-danger' : 'hover:bg-elevated hover:text-fg'
      )}
      {...props}
    >
      {children}
    </button>
  );
}

function Editor({ schema, item, onClose, onSave }) {
  const [data, setData] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setData(item.data ? { ...item.data } : {});
      setError('');
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  async function submit(e) {
    e.preventDefault();
    const missing = schema.fields.filter((f) => f.required && !String(data[f.name] ?? '').trim());
    if (missing.length) return setError(`Please fill in: ${missing.map((f) => f.label).join(', ')}`);
    setSaving(true);
    setError('');
    try {
      await onSave(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {item && (
        <motion.div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="flex h-full w-full max-w-xl flex-col border-l border-line bg-elevated"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="font-display text-lg font-semibold">
                {item._id ? 'Edit' : 'Add'} {schema.singular}
              </h2>
              <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-fg">
                <X size={18} />
              </button>
            </div>
            <div className="grid flex-1 content-start gap-5 overflow-y-auto p-6 sm:grid-cols-2">
              {schema.fields.map((f) => (
                <Field key={f.name} field={f} value={data[f.name]} onChange={(v) => setData((d) => ({ ...d, [f.name]: v }))} />
              ))}
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
              {error && <p className="mr-auto text-sm text-danger">{error}</p>}
              <Button type="button" variant="subtle" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
