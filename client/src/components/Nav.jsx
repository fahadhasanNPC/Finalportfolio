import { useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { List, X, Command } from '@phosphor-icons/react';
import ThemePicker from './ThemePicker.jsx';
import { initials, cx } from '../lib/utils.js';

export default function Nav({ name, links, onOpenPalette }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 24));

  return (
    <header
      className={cx(
        'fixed inset-x-0 top-0 z-40 transition-colors duration-300',
        scrolled || open ? 'border-b border-line bg-bg/80 backdrop-blur-xl' : 'border-b border-transparent'
      )}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <a href="#top" className="font-mono text-sm font-semibold tracking-wider text-fg" aria-label="Back to top">
          {initials(name)}
          <span className="text-accent">.</span>
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.key}>
              <a href={`#${l.key}`} className="rounded-full px-3 py-1.5 text-sm text-muted transition hover:text-fg">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1">
          <button
            onClick={onOpenPalette}
            className="hidden items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-mono text-xs text-muted transition hover:text-fg sm:inline-flex"
            aria-label="Open command menu"
          >
            <Command size={13} /> K
          </button>
          <ThemePicker />
          <button
            className="grid size-9 place-items-center rounded-full text-muted hover:text-fg md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={20} /> : <List size={20} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden px-5 md:hidden"
          >
            {links.map((l) => (
              <li key={l.key}>
                <a href={`#${l.key}`} onClick={() => setOpen(false)} className="block py-3 font-display text-lg text-fg">
                  {l.label}
                </a>
              </li>
            ))}
            <li className="pb-4" />
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
