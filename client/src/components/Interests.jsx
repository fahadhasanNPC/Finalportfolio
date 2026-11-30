import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FilmSlate, MusicNotes, SoccerBall, BookOpen, Sparkle, Star, ArrowUpRight } from '@phosphor-icons/react';
import { Section, SectionHeading, Img } from './ui.jsx';
import { INTEREST_CATEGORIES } from '@shared/schemas.js';
import { cx } from '../lib/utils.js';

const ICONS = { Movies: FilmSlate, Music: MusicNotes, Sports: SoccerBall, 'Books & Learning': BookOpen, Other: Sparkle };
const RATIO = { Movies: 'aspect-[2/3]', 'Books & Learning': 'aspect-[2/3]', Music: 'aspect-square', Sports: 'aspect-[4/3]', Other: 'aspect-[4/3]' };
const WIDTH = { Movies: 'w-48 md:w-56', 'Books & Learning': 'w-48 md:w-56', Music: 'w-56 md:w-64', Sports: 'w-72 md:w-80', Other: 'w-72 md:w-80' };

export default function Interests({ items }) {
  const cats = useMemo(() => INTEREST_CATEGORIES.filter((c) => items.some((i) => i.category === c)), [items]);
  const [tab, setTab] = useState(cats[0]);
  const reduce = useReducedMotion();
  const current = cats.includes(tab) ? tab : cats[0];
  const list = items.filter((i) => i.category === current);

  return (
    <Section id="interests">
      <SectionHeading title="Off the clock" sub="Films, music, sport and the things I keep learning about." />

      <div role="tablist" className="no-scrollbar -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
        {cats.map((c) => {
          const Icon = ICONS[c] || Sparkle;
          const on = c === current;
          return (
            <button
              key={c}
              role="tab"
              aria-selected={on}
              onClick={() => setTab(c)}
              className={cx(
                'relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition',
                on ? 'text-accent-fg' : 'text-muted hover:text-fg'
              )}
            >
              {on && (
                <motion.span
                  layoutId="interest-pill"
                  className="absolute inset-0 rounded-full bg-accent"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <Icon size={16} className="relative" weight={on ? 'fill' : 'regular'} />
              <span className="relative">{c}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          role="tabpanel"
          initial={reduce ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -24 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:mx-0 md:px-0"
        >
          {list.map((it) => {
            const Wrapper = it.link ? 'a' : 'div';
            return (
              <Wrapper
                key={it._id}
                {...(it.link ? { href: it.link, target: '_blank', rel: 'noreferrer' } : {})}
                className={cx('group shrink-0 snap-start', WIDTH[current])}
              >
                <div className={cx('relative overflow-hidden rounded-2xl border border-line bg-surface', RATIO[current])}>
                  <Img src={it.image} alt="" className="size-full object-cover transition duration-700 group-hover:scale-[1.05]" />
                  {it.link && (
                    <span className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-bg/80 text-fg opacity-0 backdrop-blur transition group-hover:opacity-100">
                      <ArrowUpRight size={14} />
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-display font-semibold leading-snug">{it.title}</h3>
                {it.subtitle && <p className="text-sm text-muted">{it.subtitle}</p>}
                {it.rating > 0 && (
                  <p className="mt-1.5 flex gap-0.5 text-accent" aria-label={`${it.rating} out of 5`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} size={12} weight={i < it.rating ? 'fill' : 'regular'} />
                    ))}
                  </p>
                )}
                {it.note && <p className="mt-2 text-sm leading-relaxed text-muted">{it.note}</p>}
              </Wrapper>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </Section>
  );
}
