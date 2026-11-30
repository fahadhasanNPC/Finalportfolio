import { motion, useReducedMotion } from 'motion/react';
import { cx } from '../lib/utils.js';

const EASE = [0.16, 1, 0.3, 1];

export function Reveal({ children, delay = 0, className, y = 24 }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export function Section({ id, children, className }) {
  return (
    <section id={id} className={cx('mx-auto w-full max-w-6xl px-5 py-20 md:px-8 md:py-28', className)}>
      {children}
    </section>
  );
}

export function SectionHeading({ title, sub }) {
  return (
    <Reveal className="mb-12 md:mb-16">
      <h2 className="font-display text-3xl font-semibold tracking-tight md:text-5xl">{title}</h2>
      {sub && <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-muted">{sub}</p>}
    </Reveal>
  );
}

export function Button({ as: Comp = 'button', variant = 'primary', className, children, ...props }) {
  const styles = {
    primary: 'bg-accent text-accent-fg hover:brightness-110',
    ghost: 'border border-line text-fg hover:border-accent/60 hover:bg-surface',
    subtle: 'text-muted hover:text-fg hover:bg-surface',
    danger: 'border border-danger/40 text-danger hover:bg-danger/10',
  };
  return (
    <Comp
      className={cx(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-medium transition duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </Comp>
  );
}

export function Tag({ children, className }) {
  return (
    <span className={cx('inline-flex items-center rounded-full border border-line px-2.5 py-0.5 font-mono text-[11px] text-muted', className)}>
      {children}
    </span>
  );
}

export function Img({ src, alt, className }) {
  if (!src) return <div aria-hidden className={cx('bg-elevated', className)} />;
  return <img src={src} alt={alt} loading="lazy" decoding="async" className={className} />;
}
