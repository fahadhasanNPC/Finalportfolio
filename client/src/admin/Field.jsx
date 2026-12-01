import { useRef, useState } from 'react';
import { UploadSimple, Trash, FilePdf } from '@phosphor-icons/react';
import { imageToDataUrl, fileToDataUrl, cx } from '../lib/utils.js';

export const inputCls =
  'w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-muted/70 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25';

// Renders the right input for a schema field definition.
export default function Field({ field, value, onChange }) {
  const id = `f-${field.name}`;
  const wide = ['textarea', 'image', 'file', 'tags'].includes(field.type);

  if (field.type === 'boolean') {
    return (
      <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-bg px-4 py-3 sm:col-span-2">
        <span className="text-sm">{field.label}</span>
        <Switch id={id} checked={Boolean(value)} onChange={onChange} />
      </label>
    );
  }

  return (
    <div className={cx('grid gap-2', wide && 'sm:col-span-2')}>
      <label htmlFor={id} className="text-sm text-muted">
        {field.label}
        {field.required && <span className="text-accent"> *</span>}
      </label>
      <Control id={id} field={field} value={value} onChange={onChange} />
      {(field.help || field.max) && (
        <div className="flex items-start justify-between gap-4 text-xs text-muted">
          <p>{field.help}</p>
          {field.max && (
            <span className={cx('shrink-0 font-mono', String(value ?? '').length >= field.max && 'text-accent')}>
              {String(value ?? '').length}/{field.max}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function Control({ id, field, value, onChange }) {
  const v = value ?? '';
  switch (field.type) {
    case 'textarea':
      return <textarea id={id} rows={field.rows || 4} maxLength={field.max} value={v} onChange={(e) => onChange(e.target.value)} className={`${inputCls} resize-y`} />;
    case 'select':
      return (
        <select id={id} value={v} onChange={(e) => onChange(e.target.value)} className={inputCls}>
          <option value="">Select...</option>
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case 'tags':
      return <TagInput id={id} value={Array.isArray(value) ? value : []} onChange={onChange} />;
    case 'number':
      return <input id={id} type="number" min={field.min} max={field.max} value={v ?? ''} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
    case 'month':
      return <input id={id} type="month" value={v} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
    case 'image':
      return <ImageInput id={id} value={v} onChange={onChange} />;
    case 'file':
      return <FileInput id={id} value={v} onChange={onChange} accept={field.accept} />;
    default:
      return (
        <input
          id={id}
          type={field.type === 'url' ? 'url' : field.type === 'email' ? 'email' : 'text'}
          placeholder={field.type === 'url' ? 'https://' : undefined}
          maxLength={field.max}
          value={v}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls}
        />
      );
  }
}

export function Switch({ id, checked, onChange, label }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-accent' : 'bg-line')}
    >
      <span className={cx('absolute top-0.5 size-5 rounded-full bg-fg transition-all', checked ? 'left-[22px] bg-accent-fg' : 'left-0.5')} />
    </button>
  );
}

function TagInput({ id, value, onChange }) {
  const [draft, setDraft] = useState('');
  const add = (raw) => {
    const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length) onChange([...new Set([...value, ...parts])]);
    setDraft('');
  };
  return (
    <div className={cx(inputCls, 'flex flex-wrap items-center gap-1.5 py-2')}>
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs text-fg">
          {t}
          <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="text-muted hover:text-fg">
            ×
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add(draft);
          } else if (e.key === 'Backspace' && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => draft && add(draft)}
        placeholder={value.length ? '' : 'Type and press Enter'}
        className="min-w-[8rem] flex-1 bg-transparent py-0.5 focus:outline-none"
      />
    </div>
  );
}

function ImageInput({ id, value, onChange }) {
  const ref = useRef(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const isData = value?.startsWith('data:');

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setBusy(true);
    try {
      onChange(await imageToDataUrl(file));
    } catch (er) {
      setErr(er.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-3">
      <div className="size-20 shrink-0 overflow-hidden rounded-xl border border-line bg-bg">
        {value && <img src={value} alt="" className="size-full object-cover" />}
      </div>
      <div className="grid flex-1 gap-2">
        <input
          id={id}
          type="url"
          placeholder="Paste an image URL, or upload"
          value={isData ? '' : value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => ref.current?.click()} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs hover:border-accent/60">
            <UploadSimple size={14} /> {busy ? 'Processing...' : 'Upload image'}
          </button>
          {value && (
            <button type="button" onClick={() => onChange('')} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-muted hover:text-danger">
              <Trash size={14} /> Remove
            </button>
          )}
          {isData && <span className="text-xs text-muted">Uploaded (auto-compressed)</span>}
          {err && <span className="text-xs text-danger">{err}</span>}
        </div>
        <input ref={ref} type="file" accept="image/*" onChange={pick} className="hidden" />
      </div>
    </div>
  );
}

function FileInput({ id, value, onChange, accept }) {
  const ref = useRef(null);
  const [err, setErr] = useState('');
  const isData = value?.startsWith('data:');

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return setErr('Max 3 MB. Host bigger files on Google Drive and paste the link.');
    setErr('');
    onChange(await fileToDataUrl(file));
  }

  return (
    <div className="grid gap-2">
      <input id={id} type="url" placeholder="Paste a link (Google Drive, etc.) or upload a PDF" value={isData ? '' : value || ''} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => ref.current?.click()} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs hover:border-accent/60">
          <UploadSimple size={14} /> Upload file
        </button>
        {value && (
          <>
            <a href={value} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-accent">
              <FilePdf size={14} /> {isData ? 'Uploaded file' : 'Open link'}
            </a>
            <button type="button" onClick={() => onChange('')} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-muted hover:text-danger">
              <Trash size={14} /> Remove
            </button>
          </>
        )}
        {err && <span className="text-xs text-danger">{err}</span>}
      </div>
      <input ref={ref} type="file" accept={accept} onChange={pick} className="hidden" />
    </div>
  );
}
