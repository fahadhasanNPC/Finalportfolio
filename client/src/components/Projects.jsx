import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, GithubLogo, X } from '@phosphor-icons/react';
import { Section, SectionHeading, Tag, Img, Button } from './ui.jsx';
import { cx, paragraphs } from '../lib/utils.js';

export default function Projects({ items }) {
  const [filter, setFilter] = useState('All');
  const [active, setActive] = useState(null);
  const reduce = useReducedMotion();

  const tags = useMemo(() => {
    const count = new Map();
    items.forEach((p) => (p.tags || []).forEach((t) => count.set(t, (count.get(t) || 0) + 1)));
    return ['All', ...[...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => t)];
  }, [items]);

  const shown = filter === 'All' ? items : items.filter((p) => p.tags?.includes(filter));
  // Featured projects first.
  const ordered = [...shown].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  // Widen the last card so the 3-column grid never ends with empty cells.
  const slots = ordered.reduce((n, p) => n + (p.featured ? 2 : 1), 0);
  const lastSpan = { 0: 0, 1: 3, 2: 2 }[slots % 3];
  const spanOf = (p, i) => {
    if (i === ordered.length - 1 && lastSpan && !p.featured) return lastSpan;
    if (i === ordered.length - 1 && slots % 3 === 1 && p.featured) return 3;
    return p.featured ? 2 : 1;
  };

  return (
    <Section id="projects">
      <SectionHeading title="Selected projects" sub="Things I have designed, built and shipped. Open any project for details." />

      {tags.length > 2 && (
        <div className="no-scrollbar -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
          {tags.map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              aria-pressed={filter === t}
              className={cx(
                'shrink-0 rounded-full border px-4 py-1.5 text-sm transition',
                filter === t ? 'border-accent bg-accent text-accent-fg' : 'border-line text-muted hover:text-fg'
              )}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      <motion.div layout={!reduce} className="grid grid-flow-dense gap-4 md:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {ordered.map((p, i) => {
            const span = spanOf(p, i);
            return (
            <motion.button
              layout={!reduce}
              key={p._id}
              initial={reduce ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 220, damping: 26 }}
              onClick={() => setActive(p)}
              className={cx(
                'group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface text-left transition-colors hover:border-accent/50',
                span === 2 && 'md:col-span-2',
                span === 3 && 'md:col-span-3'
              )}
            >
              <div className={cx('relative overflow-hidden bg-elevated', span === 3 ? 'aspect-[16/9] md:aspect-[21/8]' : span === 2 ? 'aspect-[16/9]' : 'aspect-[4/3]')}>
                <Img src={p.cover} alt="" className="size-full object-cover transition duration-700 group-hover:scale-[1.04]" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-display text-xl font-semibold leading-tight">{p.title}</h3>
                  <ArrowUpRight size={18} className="mt-1 shrink-0 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                </div>
                {p.summary && <p className="mt-2 text-sm leading-relaxed text-muted">{p.summary}</p>}
                {p.tags?.length > 0 && (
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
                    {p.tags.slice(0, 4).map((t) => (
                      <Tag key={t}>{t}</Tag>
                    ))}
                  </div>
                )}
              </div>
            </motion.button>
            );
          })}
        </AnimatePresence>
      </motion.div>

      {ordered.length === 0 && <p className="py-16 text-center text-muted">No projects with this tag yet.</p>}

      <ProjectModal project={active} onClose={() => setActive(null)} />
    </Section>
  );
}

function ProjectModal({ project, onClose }) {
  useEffect(() => {
    if (!project) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm md:items-center md:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.article
            role="dialog"
            aria-modal="true"
            aria-label={project.title}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-line bg-elevated md:rounded-3xl"
          >
            <div className="relative aspect-[16/8] bg-surface">
              <Img src={project.cover} alt="" className="size-full object-cover" />
              <button
                onClick={onClose}
                aria-label="Close"
                className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-bg/80 text-fg backdrop-blur transition hover:bg-bg"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 md:p-10">
              <p className="font-mono text-xs text-muted">{[project.year, project.status].filter(Boolean).join(' · ')}</p>
              <h3 className="mt-2 font-display text-3xl font-semibold tracking-tight">{project.title}</h3>
              <div className="mt-5 space-y-4 leading-relaxed text-muted">
                {paragraphs(project.description || project.summary).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              {project.tags?.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-1.5">
                  {project.tags.map((t) => (
                    <Tag key={t}>{t}</Tag>
                  ))}
                </div>
              )}
              {(project.live || project.repo) && (
                <div className="mt-8 flex flex-wrap gap-3">
                  {project.live && (
                    <Button as="a" href={project.live} target="_blank" rel="noreferrer">
                      Live demo <ArrowUpRight size={16} />
                    </Button>
                  )}
                  {project.repo && (
                    <Button as="a" variant="ghost" href={project.repo} target="_blank" rel="noreferrer">
                      <GithubLogo size={16} /> Source
                    </Button>
                  )}
                </div>
              )}
            </div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
