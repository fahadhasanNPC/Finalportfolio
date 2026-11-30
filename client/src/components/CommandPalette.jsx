import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MagnifyingGlass, ArrowRight, Palette, DownloadSimple, EnvelopeSimple, Gauge, Lightbulb } from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../lib/theme.jsx';
import { cx } from '../lib/utils.js';
import { ADMIN_BASE, isOwnerDevice } from '../lib/owner.js';

export default function CommandPalette({ open, onClose, links, profile, onSignal }) {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef(null);
  const { themes, setTheme } = useTheme();
  const navigate = useNavigate();

  const actions = useMemo(() => {
    const go = (key) => () => document.getElementById(key)?.scrollIntoView({ behavior: 'smooth' });
    return [
      ...links.map((l) => ({ id: `go-${l.key}`, label: `Go to ${l.label}`, group: 'Navigate', icon: ArrowRight, run: go(l.key) })),
      ...themes.map((t) => ({ id: `theme-${t.id}`, label: `Theme: ${t.name}`, group: 'Theme', icon: Palette, run: () => setTheme(t.id) })),
      profile.resumeUrl && { id: 'resume', label: 'Download resume', group: 'Actions', icon: DownloadSimple, run: () => window.open(profile.resumeUrl, '_blank') },
      profile.email && { id: 'email', label: `Email ${profile.email}`, group: 'Actions', icon: EnvelopeSimple, run: () => (window.location.href = `mailto:${profile.email}`) },
      { id: 'signal', label: 'Light the signal', group: 'Actions', icon: Lightbulb, run: onSignal },
      // Only listed on your own devices, so visitors don't learn the address.
      isOwnerDevice() && { id: 'admin', label: 'Open dashboard', group: 'Owner', icon: Gauge, run: () => navigate(ADMIN_BASE) },
    ].filter(Boolean);
  }, [links, themes, setTheme, profile, onSignal, navigate]);

  const results = actions.filter((a) => a.label.toLowerCase().includes(q.toLowerCase().trim()));

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => setIdx(0), [q]);

  const run = (a) => {
    onClose();
    setTimeout(a.run, 60);
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[idx]) {
      run(results[idx]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  let lastGroup = null;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[14vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
            initial={{ y: -12, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -12, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-elevated shadow-2xl shadow-black/40"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <MagnifyingGlass size={18} className="text-muted" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKey}
                placeholder="Type a command or search..."
                aria-label="Search commands"
                className="h-14 flex-1 bg-transparent text-fg placeholder:text-muted focus:outline-none"
              />
              <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted">ESC</kbd>
            </div>
            <ul className="max-h-80 overflow-y-auto p-2">
              {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">No results.</li>}
              {results.map((a, i) => {
                const header = a.group !== lastGroup ? a.group : null;
                lastGroup = a.group;
                const Icon = a.icon;
                return (
                  <li key={a.id}>
                    {header && <p className="px-3 pb-1 pt-3 text-xs text-muted">{header}</p>}
                    <button
                      onMouseEnter={() => setIdx(i)}
                      onClick={() => run(a)}
                      className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm', i === idx ? 'bg-accent/15 text-fg' : 'text-muted')}
                    >
                      <Icon size={16} className={i === idx ? 'text-accent' : undefined} />
                      {a.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
