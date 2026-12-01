import { useEffect, useState } from 'react';
import { FloppyDisk } from '@phosphor-icons/react';
import { PROFILE_FIELDS } from '@shared/schemas.js';
import { api } from '../lib/api.js';
import { Button } from '../components/ui.jsx';
import { PageHeader } from './AdminApp.jsx';
import Field from './Field.jsx';
import { useToast } from './Toast.jsx';

const GROUPS = [
  { title: 'Basics', names: ['name', 'title', 'tagline', 'bio', 'avatar', 'available'] },
  { title: 'Contact', names: ['location', 'email', 'phone', 'resumeUrl'] },
  { title: 'Social links', names: ['github', 'linkedin', 'x', 'facebook', 'website', 'myanimelist'] },
  { title: 'Signal', names: ['signalEmblem'] },
];

export default function ProfileEditor() {
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api('/admin/profile', { auth: true })
      .then((r) => setData(r.data))
      .catch((e) => toast(e.message, 'error'));
  }, [toast]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await api('/admin/profile', { method: 'PUT', auth: true, body: { data } });
      setData(r.data);
      toast('Profile saved');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (!data) return <div className="skeleton h-96 rounded-3xl" />;

  return (
    <form onSubmit={save}>
      <PageHeader title="Profile" sub="Your name, intro, photo and links.">
        <Button type="submit" disabled={saving}>
          <FloppyDisk size={16} /> {saving ? 'Saving...' : 'Save changes'}
        </Button>
      </PageHeader>
      <div className="space-y-6">
        {GROUPS.map((g) => (
          <fieldset key={g.title} className="rounded-3xl border border-line bg-surface p-6">
            <legend className="px-2 font-display text-base font-semibold">{g.title}</legend>
            <div className="grid gap-5 sm:grid-cols-2">
              {PROFILE_FIELDS.filter((f) => g.names.includes(f.name)).map((f) => (
                <Field key={f.name} field={f} value={data[f.name]} onChange={(v) => setData((d) => ({ ...d, [f.name]: v }))} />
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </form>
  );
}
