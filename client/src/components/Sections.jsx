import { ArrowUpRight, Certificate, GraduationCap, MapPin } from '@phosphor-icons/react';
import { Reveal, Section, SectionHeading, Tag, Img } from './ui.jsx';
import { fmtMonth, fmtRange, lines, paragraphs } from '../lib/utils.js';
import { SKILL_CATEGORIES } from '@shared/schemas.js';

/* ---------------- About ---------------- */

export function About({ profile, items }) {
  const stats = [
    { label: 'Projects', value: items.project.length },
    { label: 'Roles', value: items.experience.length },
    { label: 'Skills', value: items.skill.length },
    { label: 'Certificates', value: items.certification.length },
  ].filter((s) => s.value > 0);

  return (
    <Section id="about">
      <div className="grid gap-12 md:grid-cols-[1.4fr_1fr] md:gap-20">
        <Reveal>
          <h2 className="font-display text-3xl font-semibold tracking-tight md:text-5xl">About</h2>
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-muted md:text-xl">
            {paragraphs(profile.bio).map((p, i) => (
              <p key={i} className={i === 0 ? 'text-fg' : undefined}>
                {p}
              </p>
            ))}
          </div>
        </Reveal>
        {stats.length > 0 && (
          <Reveal delay={0.1} className="grid grid-cols-2 content-start gap-3 self-end">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-line bg-surface p-6">
                <p className="font-display text-4xl font-semibold text-fg">{s.value}</p>
                <p className="mt-1 text-sm text-muted">{s.label}</p>
              </div>
            ))}
          </Reveal>
        )}
      </div>
    </Section>
  );
}

/* ---------------- Experience (timeline) ---------------- */

export function Experience({ items }) {
  return (
    <Section id="experience">
      <SectionHeading title="Experience" />
      <ol className="relative border-l border-line md:ml-[11rem]">
        {items.map((job, i) => (
          <Reveal key={job._id} delay={i * 0.05}>
            <li className="relative pb-12 pl-8 last:pb-0 md:pl-10">
              <span className="absolute -left-[5px] top-2 size-[9px] rounded-full border-2 border-accent bg-bg" />
              <p className="font-mono text-xs text-muted md:absolute md:-left-[11rem] md:top-1.5 md:w-36 md:text-right">
                {fmtRange(job.start, job.end)}
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold md:mt-0">{job.role}</h3>
              <p className="mt-1 text-sm text-muted">
                {job.url ? (
                  <a href={job.url} target="_blank" rel="noreferrer" className="text-fg underline-offset-4 hover:underline">
                    {job.company}
                  </a>
                ) : (
                  <span className="text-fg">{job.company}</span>
                )}
                {job.employment && <> · {job.employment}</>}
                {job.location && <> · {job.location}</>}
              </p>
              {lines(job.description).length > 0 && (
                <ul className="mt-4 max-w-[68ch] space-y-2 text-[15px] leading-relaxed text-muted">
                  {lines(job.description).map((l, j) => (
                    <li key={j} className="relative pl-4 before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2 before:bg-accent/70">
                      {l}
                    </li>
                  ))}
                </ul>
              )}
              {job.tech?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {job.tech.map((t) => (
                    <Tag key={t}>{t}</Tag>
                  ))}
                </div>
              )}
            </li>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}

/* ---------------- Education + certifications ---------------- */

export function Education({ education, certifications }) {
  return (
    <Section id="education">
      <SectionHeading title="Education" />
      <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          {education.map((e, i) => (
            <Reveal key={e._id} delay={i * 0.06}>
              <article className="flex gap-5 rounded-3xl border border-line bg-surface p-6 md:p-8">
                <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-elevated text-accent">
                  {e.logo ? <Img src={e.logo} alt="" className="size-full object-cover" /> : <GraduationCap size={22} />}
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted">{fmtRange(e.start, e.end)}</p>
                  <h3 className="mt-1 font-display text-lg font-semibold leading-snug md:text-xl">{e.degree}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {e.institution}
                    {e.location && ` · ${e.location}`}
                  </p>
                  {e.grade && <p className="mt-3 inline-block rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">{e.grade}</p>}
                  {e.description && <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-muted">{e.description}</p>}
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        {certifications.length > 0 && (
          <Reveal delay={0.1}>
            <h3 className="mb-4 font-display text-lg font-semibold">Certifications</h3>
            <ul className="divide-y divide-line rounded-3xl border border-line">
              {certifications.map((c) => {
                const Inner = (
                  <>
                    <Certificate size={20} className="mt-0.5 shrink-0 text-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-fg">{c.title}</span>
                      <span className="block text-sm text-muted">
                        {[c.issuer, fmtMonth(c.date)].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    {c.url && <ArrowUpRight size={16} className="mt-1 text-muted transition group-hover:text-accent" />}
                  </>
                );
                return (
                  <li key={c._id}>
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noreferrer" className="group flex gap-3 p-5 transition hover:bg-surface">
                        {Inner}
                      </a>
                    ) : (
                      <div className="flex gap-3 p-5">{Inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Reveal>
        )}
      </div>
    </Section>
  );
}

/* ---------------- Skills (grouped bento) ---------------- */

const LEVEL_STYLE = {
  Strong: 'border-accent/50 text-fg',
  Comfortable: 'border-line text-fg',
  Learning: 'border-dashed border-line text-muted',
};

// Widen tiles so the 3-column grid never ends with an empty cell.
const wide = (i, n) => (n % 3 === 2 && i === 0) || (n % 3 === 1 && n > 1 && (i === 0 || i === n - 1));

export function Skills({ items }) {
  const groups = SKILL_CATEGORIES.map((cat) => ({ cat, list: items.filter((s) => (s.category || 'Other') === cat) })).filter(
    (g) => g.list.length
  );
  return (
    <Section id="skills">
      <SectionHeading title="Skills & tools" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g, i) => (
          <Reveal key={g.cat} delay={i * 0.05} className={wide(i, groups.length) ? 'lg:col-span-2' : undefined}>
            <div className="h-full rounded-3xl border border-line bg-surface p-6">
              <h3 className="font-display text-base font-semibold text-muted">{g.cat}</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {g.list.map((s) => (
                  <span
                    key={s._id}
                    title={s.level}
                    className={`rounded-full border px-3.5 py-1.5 text-sm ${LEVEL_STYLE[s.level] || LEVEL_STYLE.Comfortable}`}
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <p className="mt-6 flex flex-wrap gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-2"><span className="h-3 w-5 rounded-full border border-accent/50" />Strong</span>
        <span className="inline-flex items-center gap-2"><span className="h-3 w-5 rounded-full border border-line" />Comfortable</span>
        <span className="inline-flex items-center gap-2"><span className="h-3 w-5 rounded-full border border-dashed border-line" />Learning</span>
      </p>
    </Section>
  );
}

export function LocationLine({ location }) {
  if (!location) return null;
  return (
    <span className="inline-flex items-center gap-1.5">
      <MapPin size={14} /> {location}
    </span>
  );
}
