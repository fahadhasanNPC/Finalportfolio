import { useState } from 'react';
import { CheckCircle, EnvelopeSimple, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { Section, Reveal, Button } from './ui.jsx';
import Socials from './Socials.jsx';
import { api } from '../lib/api.js';

const field =
  'w-full rounded-xl border border-line bg-bg px-4 py-3 text-fg placeholder:text-muted/70 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25';

export default function Contact({ profile }) {
  const [form, setForm] = useState({ name: '', email: '', subject: '', body: '', company: '' });
  const [status, setStatus] = useState({ state: 'idle', msg: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setStatus({ state: 'loading', msg: '' });
    try {
      await api('/messages', { method: 'POST', body: form });
      setStatus({ state: 'done', msg: 'Thanks! Your message is on its way. I will reply soon.' });
      setForm({ name: '', email: '', subject: '', body: '', company: '' });
    } catch (err) {
      setStatus({ state: 'error', msg: err.message });
    }
  }

  return (
    <Section id="contact">
      <div className="grid gap-12 rounded-[2rem] border border-line bg-surface p-6 md:grid-cols-[1fr_1.2fr] md:gap-16 md:p-14">
        <Reveal>
          <h2 className="font-display text-3xl font-semibold tracking-tight md:text-5xl">Let&apos;s work together</h2>
          <p className="mt-5 max-w-[42ch] leading-relaxed text-muted">
            Hiring, collaborating, or just want to talk about a film? Send a message and I will get back to you.
          </p>
          {profile.email && (
            <a href={`mailto:${profile.email}`} className="mt-8 inline-flex items-center gap-2 font-display text-lg text-fg underline-offset-4 hover:text-accent hover:underline">
              <EnvelopeSimple size={20} /> {profile.email}
            </a>
          )}
          <Socials profile={profile} className="-ml-2 mt-6" />
        </Reveal>

        <Reveal delay={0.1}>
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm">
                <span className="text-muted">Name</span>
                <input required value={form.name} onChange={set('name')} className={field} autoComplete="name" />
              </label>
              <label className="grid gap-2 text-sm">
                <span className="text-muted">Email</span>
                <input required type="email" value={form.email} onChange={set('email')} className={field} autoComplete="email" />
              </label>
            </div>
            <label className="grid gap-2 text-sm">
              <span className="text-muted">Subject (optional)</span>
              <input value={form.subject} onChange={set('subject')} className={field} />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-muted">Message</span>
              <textarea required rows={5} value={form.body} onChange={set('body')} className={`${field} resize-y`} />
            </label>
            {/* Honeypot: hidden from people, visible to bots */}
            <input type="text" tabIndex={-1} autoComplete="off" value={form.company} onChange={set('company')} className="hidden" aria-hidden="true" />

            {status.state === 'error' && (
              <p role="alert" className="flex items-center gap-2 text-sm text-danger">
                <WarningCircle size={16} /> {status.msg}
              </p>
            )}
            {status.state === 'done' && (
              <p role="status" className="flex items-center gap-2 text-sm text-accent">
                <CheckCircle size={16} /> {status.msg}
              </p>
            )}
            <Button type="submit" disabled={status.state === 'loading'} className="justify-self-start">
              {status.state === 'loading' ? 'Sending...' : 'Send message'} <PaperPlaneTilt size={16} />
            </Button>
          </form>
        </Reveal>
      </div>
    </Section>
  );
}
