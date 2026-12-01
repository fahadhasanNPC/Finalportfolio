import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowsClockwise } from '@phosphor-icons/react';

// Shows one line (poetry, advice, motivation) in the hero, a different one
// on every refresh. Depending on Dashboard > Settings > Homepage line, lines
// come live from the internet (via /api/quotes), from Dashboard > Lines, or both. Lines go through a shuffled queue kept in localStorage,
// so a visitor sees every line once before any repeats, and never the same
// line twice in a row.

// Original starter lines: the last fallback, shown only when the internet
// quotes cannot load and you have not added lines of your own.
const STARTER = [
  { _id: 's1', text: 'Ship the small version today. The perfect version is built on top of it.', kind: 'Advice' },
  { _id: 's2', text: 'Every expert you admire once stared at an error message they did not understand.', kind: 'Motivation' },
  { _id: 's3', text: 'Quiet hours, a warm screen, a problem slowly giving up its secret.', kind: 'Poetry' },
  { _id: 's4', text: 'Read the error message twice before you search for it once.', kind: 'Advice' },
  { _id: 's5', text: 'Progress is a commit a day, not a rewrite a year.', kind: 'Motivation' },
  { _id: 's6', text: 'Good code is a letter to the next person who reads it, often yourself.', kind: 'Thought' },
  { _id: 's7', text: 'The city sleeps in lit windows; somewhere, someone is still building.', kind: 'Poetry' },
  { _id: 's8', text: 'Learn the fundamentals slowly so you can move fast for the rest of your life.', kind: 'Advice' },
];

const KEY = 'pf_line_queue';
const LAST = 'pf_line_last';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickNext(lines) {
  if (lines.length <= 1) return lines[0];
  const ids = lines.map((l) => l._id);
  try {
    const last = localStorage.getItem(LAST);
    let queue = JSON.parse(localStorage.getItem(KEY) || '[]').filter((id) => ids.includes(id));
    if (!queue.length) {
      queue = shuffle(ids);
      // Never start a new round with the line just shown.
      if (queue[0] === last) queue.push(queue.shift());
    }
    const id = queue.shift();
    localStorage.setItem(KEY, JSON.stringify(queue));
    localStorage.setItem(LAST, id);
    return lines.find((l) => l._id === id);
  } catch {
    // Storage blocked: fall back to a plain random pick.
    return lines[Math.floor(Math.random() * lines.length)];
  }
}

function useLines(own, source) {
  const wantWeb = source !== 'mine';
  const [web, setWeb] = useState(wantWeb ? null : []);
  useEffect(() => {
    if (!wantWeb) return;
    let alive = true;
    api('/quotes')
      .then((r) => alive && setWeb(Array.isArray(r.quotes) ? r.quotes : []))
      .catch(() => alive && setWeb([]));
    return () => {
      alive = false;
    };
  }, [wantWeb]);
  if (web === null) return null; // still loading
  const mine = own || [];
  const list = source === 'mine' ? mine : source === 'both' ? [...mine, ...web] : web.length ? web : mine;
  return list.length ? list : STARTER;
}

export default function HeroLine({ lines, source = 'web', delay = 0.45 }) {
  const reduce = useReducedMotion();
  const list = useLines(lines, source);
  const [line, setLine] = useState(null);
  const [spins, setSpins] = useState(0); // how many times "New line" was pressed
  // Pick once per page load, as soon as the lines are ready.
  useEffect(() => {
    if (list && !line) setLine(pickNext(list));
  }, [list, line]);

  // Swap to the next line in place, no page reload. Uses the same queue,
  // so it never repeats the line just shown.
  const next = () => {
    if (!list || list.length < 2) return;
    setSpins((n) => n + 1);
    setLine(pickNext(list));
  };
  const canSwap = list && list.length > 1;

  return (
    <figure className="mt-7 max-w-[48ch] border-l-2 border-accent/60 pl-4" aria-live="polite">
      <motion.div
        key={line?._id || 'empty'}
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: line ? 1 : 0, y: 0 }}
        transition={{ duration: spins ? 0.45 : 0.8, delay: line && !spins ? delay : 0, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Fixed height so nothing below moves: four lines of space on phones, three on larger screens */}
        <blockquote className="hero-line line-clamp-4 h-[6.4em] text-[14px] leading-[1.6] text-fg/85 md:line-clamp-3 md:h-[4.8em] md:text-base">
          {line?.text}
        </blockquote>
        <figcaption className="mt-2 flex h-4 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
          {line?.kind && <span className="text-accent">{line.kind}</span>}
          {line?.kind && line?.author && <span aria-hidden>/</span>}
          {line?.author && <span className="truncate normal-case tracking-normal">{line.author}</span>}
          {line?.source === 'zenquotes' && (
            <a href="https://zenquotes.io/" target="_blank" rel="noreferrer" className="ml-auto shrink-0 normal-case tracking-normal underline-offset-2 hover:text-fg hover:underline">
              via ZenQuotes
            </a>
          )}
        </figcaption>
      </motion.div>
      {/* Outside the animated block so the button stays put while the line fades */}
      {canSwap && line && (
        <button
          type="button"
          onClick={next}
          className="group mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted transition-colors hover:border-accent/60 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.97]"
          aria-label="Show another line"
        >
          <motion.span
            className="inline-flex"
            animate={{ rotate: reduce ? 0 : spins * 360 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <ArrowsClockwise size={13} weight="bold" />
          </motion.span>
          New line
        </button>
      )}
    </figure>
  );
}
