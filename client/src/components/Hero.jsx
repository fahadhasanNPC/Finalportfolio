import { useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion } from 'motion/react';
import { ArrowRight, DownloadSimple } from '@phosphor-icons/react';
import HeroSignal from './HeroSignal.jsx';
import HeroLine from './HeroLine.jsx';
import { Button, Img } from './ui.jsx';
import Socials from './Socials.jsx';
import { initials } from '../lib/utils.js';

const EASE = [0.16, 1, 0.3, 1];

export default function Hero({ profile, hasProjects, lines, lineSource }) {
  const reduce = useReducedMotion();
  const sectionRef = useRef(null);
  const nameRef = useRef(null);
  const [lit, setLit] = useState(false);
  // A soft "searchlight" follows the pointer, like a signal sweeping the sky.
  const mx = useMotionValue(-1000);
  const my = useMotionValue(-1000);
  const light = useMotionTemplate`radial-gradient(560px circle at ${mx}px ${my}px, color-mix(in oklab, var(--accent) 11%, transparent), transparent 70%)`;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
  };

  const enter = (i) =>
    reduce ? {} : { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: 0.1 + i * 0.08, ease: EASE } };

  return (
    <section ref={sectionRef} id="top" onPointerMove={reduce ? undefined : onMove} className="relative flex min-h-[100dvh] items-center overflow-hidden">
      <HeroSignal sectionRef={sectionRef} targetRef={nameRef} onLit={setLit} />
      <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: light }} />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10%] size-[620px] rounded-full opacity-60 blur-3xl"
        style={{ background: 'radial-gradient(circle, color-mix(in oklab, var(--accent) 16%, transparent), transparent 65%)' }}
      />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-16 pt-28 md:grid-cols-[1.3fr_0.7fr] md:gap-16 md:px-8 md:pt-24">
        <div>
          {profile.available && (
            <motion.span {...enter(0)} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 px-3 py-1 text-xs text-muted">
              <span className="relative flex size-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60" />
                <span className="size-1.5 rounded-full bg-accent" />
              </span>
              Open to opportunities
            </motion.span>
          )}
          <motion.h1 {...enter(1)} className="mt-6 font-display text-5xl font-semibold leading-[1.02] tracking-tight md:text-7xl">
            <span ref={nameRef} className={`hero-name${lit ? ' is-lit' : ''}`}>{profile.name}</span>
          </motion.h1>
          <motion.p {...enter(2)} className="mt-3 font-display text-xl text-accent md:text-2xl">
            {profile.title}
          </motion.p>
          {profile.tagline && (
            <motion.p {...enter(3)} className="mt-6 max-w-[48ch] text-base leading-relaxed text-muted md:text-lg">
              {profile.tagline}
            </motion.p>
          )}
          <HeroLine lines={lines} source={lineSource} />
          <motion.div {...enter(5)} className="mt-8 flex flex-wrap items-center gap-3">
            <Button as="a" href={hasProjects ? '#projects' : '#contact'}>
              {hasProjects ? 'View projects' : 'Contact me'} <ArrowRight size={16} weight="bold" />
            </Button>
            {profile.resumeUrl && (
              <Button as="a" variant="ghost" href={profile.resumeUrl} download={`${profile.name || 'resume'}.pdf`} target="_blank" rel="noreferrer">
                <DownloadSimple size={16} /> Resume
              </Button>
            )}
            <Socials profile={profile} className="ml-1" />
          </motion.div>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, delay: 0.25, ease: EASE }}
          className="relative mx-auto w-full max-w-[17rem] md:max-w-sm"
        >
          <div className="group relative aspect-[4/5] overflow-hidden rounded-3xl border border-line bg-surface">
            {profile.avatar ? (
              <Img
                src={profile.avatar}
                alt={`Portrait of ${profile.name}`}
                className="size-full object-cover grayscale transition duration-700 group-hover:scale-[1.03] group-hover:grayscale-0"
              />
            ) : (
              // No photo yet: show initials lit like a signal.
              <div
                className="grid size-full place-items-center"
                style={{ background: 'radial-gradient(circle at 50% 40%, color-mix(in oklab, var(--accent) 22%, transparent), transparent 62%)' }}
              >
                <span className="font-display text-8xl font-semibold tracking-tighter text-accent">{initials(profile.name)}</span>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/70 via-transparent to-transparent" />
          </div>
          {profile.location && (
            <p className="mt-4 text-center font-mono text-xs text-muted">{profile.location}</p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
