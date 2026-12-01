import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Code, GraduationCap, Lightning, FilmSlate, Tray, Eye, Certificate, Lightbulb } from '@phosphor-icons/react';
import { api } from '../lib/api.js';
import { PageHeader } from './AdminApp.jsx';
import { adminPath } from '../lib/owner.js';

const CARDS = [
  ['project', 'Projects', Code, adminPath('projects')],
  ['experience', 'Experience', Briefcase, adminPath('experience')],
  ['education', 'Education', GraduationCap, adminPath('education')],
  ['certification', 'Certifications', Certificate, adminPath('certifications')],
  ['skill', 'Skills', Lightning, adminPath('skills')],
  ['interest', 'Interests', FilmSlate, adminPath('interests')],
];

export default function Overview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/stats', { auth: true }).then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="rounded-2xl border border-danger/40 p-6 text-danger">{error}</p>;

  return (
    <>
      <PageHeader title="Overview" sub="A quick look at your portfolio." />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Eye} label="Visits today" value={stats?.visits.today} />
        <Stat icon={Eye} label="Visits, last 7 days" value={stats?.visits.week} />
        <Link to={adminPath('messages')} className="block">
          <Stat icon={Tray} label="Unread messages" value={stats?.unread} highlight={stats?.unread > 0} />
        </Link>
        <Link to={adminPath('suggestions')} className="block">
          <Stat icon={Lightbulb} label="New suggestions" value={stats?.newSuggestions} highlight={stats?.newSuggestions > 0} />
        </Link>
      </div>

      <h2 className="mb-3 mt-10 font-display text-lg font-semibold">Content</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map(([key, label, Icon, to]) => (
          <Link key={key} to={to} className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:border-accent/50">
            <span className="grid size-10 place-items-center rounded-xl bg-elevated text-accent">
              <Icon size={20} />
            </span>
            <span className="flex-1">
              <span className="block text-sm text-muted">{label}</span>
              {stats ? <span className="font-display text-2xl font-semibold">{stats.counts[key] || 0}</span> : <span className="skeleton mt-1 block h-7 w-10 rounded" />}
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-10 rounded-2xl border border-line bg-surface p-6 text-sm leading-relaxed text-muted">
        <p className="font-medium text-fg">Getting started</p>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5">
          <li>Fill in your <Link to={adminPath('profile')} className="text-accent hover:underline">profile</Link>: name, photo, bio, resume and social links.</li>
          <li>Add your projects, experience, education, skills and interests. Empty sections stay hidden on your site.</li>
          <li>Pick your default theme and section order in <Link to={adminPath('settings')} className="text-accent hover:underline">settings</Link>.</li>
          <li>Change your password in settings, then download a backup.</li>
        </ol>
      </div>
    </>
  );
}

function Stat({ icon: Icon, label, value, highlight }) {
  return (
    <div className={`rounded-2xl border bg-surface p-5 ${highlight ? 'border-accent/60' : 'border-line'}`}>
      <p className="flex items-center gap-2 text-sm text-muted">
        <Icon size={16} /> {label}
      </p>
      {value === undefined ? (
        <span className="skeleton mt-2 block h-9 w-16 rounded" />
      ) : (
        <p className="mt-1 font-display text-3xl font-semibold">{value}</p>
      )}
    </div>
  );
}
