import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Gauge, LockKey, CaretLeft } from '@phosphor-icons/react';
import { ADMIN_BASE, isOwnerDevice, hasLiveSession } from '../lib/owner.js';
import { cx } from '../lib/utils.js';

// Floating shortcut to your dashboard. It only renders on devices where you
// have signed in before, so visitors never see it. (Even if someone forced it
// to appear, the dashboard still requires your password and 2FA code.)
export default function OwnerButton() {
  const [show, setShow] = useState(false);
  const [live, setLive] = useState(false);
  const [mini, setMini] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    setShow(isOwnerDevice());
    setLive(hasLiveSession());
    try {
      setMini(sessionStorage.getItem('pf_owner_mini') === '1');
    } catch {
      /* ignore */
    }
  }, []);

  if (!show) return null;

  const toggleMini = () => {
    const next = !mini;
    setMini(next);
    try {
      sessionStorage.setItem('pf_owner_mini', next ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  const Icon = live ? Gauge : LockKey;
  const label = live ? 'Dashboard' : 'Owner sign in';

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.8, type: 'spring', stiffness: 260, damping: 24 }}
      className="fixed bottom-5 left-5 z-40 flex items-center rounded-full border border-accent/40 bg-elevated/90 p-1 shadow-xl shadow-black/30 backdrop-blur-xl"
    >
      <Link
        to={ADMIN_BASE}
        title="Only you can see this button"
        className={cx(
          'group inline-flex items-center gap-2 rounded-full bg-accent text-sm font-medium text-accent-fg transition active:scale-[0.97]',
          mini ? 'p-2.5' : 'py-2 pl-3 pr-4'
        )}
        aria-label={label}
      >
        <Icon size={16} weight="bold" />
        {!mini && <span>{label}</span>}
      </Link>
      {!mini && <span className="hidden px-3 text-xs text-muted sm:inline">Only you see this</span>}
      <button
        onClick={toggleMini}
        aria-label={mini ? 'Expand owner button' : 'Minimise owner button'}
        className="grid size-8 place-items-center rounded-full text-muted transition hover:text-fg"
      >
        <CaretLeft size={14} className={cx('transition', mini && 'rotate-180')} />
      </button>
    </motion.div>
  );
}
