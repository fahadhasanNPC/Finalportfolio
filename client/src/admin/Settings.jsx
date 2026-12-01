import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowDown, FloppyDisk, DownloadSimple, UploadSimple, Check } from '@phosphor-icons/react';
import { SECTIONS, THEMES, LINE_SOURCES, withAllSections } from '@shared/schemas.js';
import { api } from '../lib/api.js';
import { cx } from '../lib/utils.js';
import { Button } from '../components/ui.jsx';
import { PageHeader } from './AdminApp.jsx';
import { Switch, inputCls } from './Field.jsx';
import { useToast } from './Toast.jsx';
import { useAuth } from './AdminApp.jsx';
import { TwoFactorCard, DevicesCard } from './Security.jsx';

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api('/admin/profile', { auth: true })
      .then((r) => setSettings({ ...r.settings, sections: withAllSections(r.settings.sections) }))
      .catch((e) => toast(e.message, 'error'));
  }, [toast]);

  async function save() {
    setSaving(true);
    try {
      const r = await api('/admin/profile', { method: 'PUT', auth: true, body: { settings } });
      setSettings({ ...r.settings, sections: withAllSections(r.settings.sections) });
      toast('Settings saved');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <div className="skeleton h-96 rounded-3xl" />;

  const sections = settings.sections;
  const setSections = (next) => setSettings((s) => ({ ...s, sections: next }));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j], next[i]];
    setSections(next);
  };

  return (
    <>
      <PageHeader title="Settings" sub="Appearance, layout, security and backups.">
        <Button onClick={save} disabled={saving}>
          <FloppyDisk size={16} /> {saving ? 'Saving...' : 'Save settings'}
        </Button>
      </PageHeader>

      <div className="space-y-6">
        <Card title="Default theme" sub="What new visitors see. They can still switch themes themselves.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSettings((s) => ({ ...s, theme: t.id }))}
                aria-pressed={settings.theme === t.id}
                className={cx('overflow-hidden rounded-2xl border text-left transition', settings.theme === t.id ? 'border-accent ring-2 ring-accent/30' : 'border-line hover:border-muted')}
              >
                <div className="flex h-20 items-end gap-2 p-3" style={{ background: t.swatch[0] }}>
                  <span className="h-2 w-10 rounded-full" style={{ background: t.swatch[1] }} />
                  <span className="h-2 w-6 rounded-full opacity-40" style={{ background: t.mode === 'dark' ? '#fff' : '#000' }} />
                </div>
                <div className="flex items-center justify-between bg-surface px-3 py-2 text-sm">
                  {t.name}
                  {settings.theme === t.id && <Check size={14} className="text-accent" />}
                </div>
              </button>
            ))}
          </div>
        </Card>

        <Card title="Homepage line" sub="Where the poetry, advice or motivational line under your intro comes from. A new one shows on every refresh.">
          <div className="grid gap-3 sm:grid-cols-3">
            {LINE_SOURCES.map((o) => {
              const active = (settings.lineSource || 'web') === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, lineSource: o.id }))}
                  aria-pressed={active}
                  className={cx('rounded-2xl border p-4 text-left transition', active ? 'border-accent ring-2 ring-accent/30' : 'border-line hover:border-muted')}
                >
                  <span className="flex items-center justify-between text-sm font-medium">
                    {o.label}
                    {active && <Check size={14} className="text-accent" />}
                  </span>
                  <span className="mt-1 block text-xs text-muted">{o.help}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card title="Sections" sub="Turn sections on or off and change their order on the homepage.">
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {sections.map((s, i) => (
              <li key={s.key} className="flex items-center gap-3 px-4 py-2.5">
                <span className={cx('flex-1 text-sm', !s.visible && 'text-muted line-through')}>{SECTIONS.find((x) => x.key === s.key)?.label}</span>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="grid size-8 place-items-center rounded-full text-muted hover:text-fg disabled:opacity-30">
                  <ArrowUp size={15} />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === sections.length - 1} aria-label="Move down" className="grid size-8 place-items-center rounded-full text-muted hover:text-fg disabled:opacity-30">
                  <ArrowDown size={15} />
                </button>
                <Switch label={`Show ${s.key}`} checked={s.visible} onChange={(v) => setSections(sections.map((x) => (x.key === s.key ? { ...x, visible: v } : x)))} />
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Search & sharing" sub="Shown in Google results and link previews. Defaults to your intro.">
          <textarea
            rows={3}
            maxLength={300}
            value={settings.seoDescription || ''}
            onChange={(e) => setSettings((s) => ({ ...s, seoDescription: e.target.value }))}
            className={`${inputCls} resize-y`}
            aria-label="SEO description"
          />
        </Card>

        <PasswordCard />
        <TwoFactorCard />
        <DevicesCard />
        <BackupCard />
      </div>
    </>
  );
}

function Card({ title, sub, children }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-6">
      <h2 className="font-display text-base font-semibold">{title}</h2>
      {sub && <p className="mb-5 mt-1 text-sm text-muted">{sub}</p>}
      {children}
    </section>
  );
}

function PasswordCard() {
  const [form, setForm] = useState({ current: '', next: '' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const { login } = useAuth();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api('/auth/password', { method: 'PUT', auth: true, body: form });
      login(r.token); // stay signed in here; every other device is signed out
      setForm({ current: '', next: '' });
      toast('Password updated. Other devices were signed out.');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Change password" sub="Use at least 8 characters.">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="grid gap-2 text-sm">
          <span className="text-muted">Current password</span>
          <input type="password" autoComplete="current-password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} className={inputCls} />
        </label>
        <label className="grid gap-2 text-sm">
          <span className="text-muted">New password</span>
          <input type="password" autoComplete="new-password" minLength={8} value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} className={inputCls} />
        </label>
        <Button type="submit" variant="ghost" disabled={busy || !form.current || form.next.length < 8}>
          Update
        </Button>
      </form>
    </Card>
  );
}

function BackupCard() {
  const ref = useRef(null);
  const toast = useToast();

  async function exportData() {
    try {
      const data = await api('/admin/export', { auth: true });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function importData(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!confirm('Importing replaces ALL current content (not messages). Continue?')) return;
    try {
      const json = JSON.parse(await file.text());
      const r = await api('/admin/import', { method: 'POST', auth: true, body: json });
      toast(`Imported ${r.imported} items`);
    } catch (err) {
      toast(err.message || 'Invalid file', 'error');
    }
  }

  return (
    <Card title="Backup" sub="Download all your content as a JSON file, or restore from one.">
      <div className="flex flex-wrap gap-3">
        <Button variant="ghost" onClick={exportData}>
          <DownloadSimple size={16} /> Download backup
        </Button>
        <Button variant="ghost" onClick={() => ref.current?.click()}>
          <UploadSimple size={16} /> Restore backup
        </Button>
        <input ref={ref} type="file" accept="application/json" onChange={importData} className="hidden" />
      </div>
    </Card>
  );
}
