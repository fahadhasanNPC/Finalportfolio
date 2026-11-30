import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

// Easter egg: type "batman" anywhere (or use the command menu) to light the signal.
export default function SignalOverlay({ open, onClose, name }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const first = (name || '').split(' ')[0] || 'Help';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] cursor-pointer overflow-hidden"
          style={{ background: 'radial-gradient(ellipse at 50% 120%, #1a1d24 0%, #050608 60%)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          onClick={onClose}
          role="dialog"
          aria-label="Signal"
        >
          {/* Beam */}
          <motion.div
            aria-hidden
            className="absolute bottom-0 left-1/2 h-[120vh] w-[70vmin] origin-bottom -translate-x-1/2"
            style={{
              background: 'linear-gradient(to top, rgba(255,214,90,0.55), rgba(255,214,90,0.06) 75%, transparent)',
              clipPath: 'polygon(46% 100%, 54% 100%, 100% 0, 0 0)',
              filter: 'blur(6px)',
            }}
            initial={reduce ? false : { rotate: -18, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          />
          {/* Spotlight on the clouds */}
          <motion.div
            className="absolute left-1/2 top-[14vh] grid size-[54vmin] -translate-x-1/2 place-items-center rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(255,222,120,0.95) 0%, rgba(255,205,70,0.75) 45%, rgba(255,205,70,0.15) 70%, transparent 72%)',
              boxShadow: '0 0 120px 40px rgba(255,210,80,0.25)',
            }}
            initial={reduce ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.2, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="font-display text-[11vmin] font-bold uppercase tracking-tighter text-[#0b0b0c]/85">{first}</span>
          </motion.div>
          <motion.p
            className="absolute inset-x-0 bottom-12 text-center font-mono text-xs uppercase tracking-[0.3em] text-white/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 }}
          >
            Signal received. Click anywhere to return.
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
