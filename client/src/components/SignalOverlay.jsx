import { useEffect, useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { initials } from '../lib/utils.js';

const EASE = [0.16, 1, 0.3, 1];

// Cinematic searchlight: the sky lights up and your emblem is projected onto the clouds.
// Upload your own emblem in Dashboard > Profile > Signal. Without one, your initials are used.
export default function SignalOverlay({ open, onClose, name, emblem }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const stars = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 70,
        s: Math.random() * 1.6 + 0.4,
        d: Math.random() * 4,
      })),
    []
  );

  const d = (s) => (reduce ? 0 : s); // collapse delays for reduced motion

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] cursor-pointer select-none overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Signal"
        >
          {/* Night sky */}
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, #03050a 0%, #080d18 50%, #141a26 100%)' }} />

          {/* Stars */}
          <div className="absolute inset-0">
            {stars.map((s) => (
              <span
                key={s.id}
                className="signal-star absolute rounded-full bg-white"
                style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }}
              />
            ))}
          </div>

          {/* The whole sky brightens once the light hits the clouds */}
          <motion.div
            className="absolute inset-0"
            style={{ background: 'radial-gradient(ellipse 75% 60% at 50% 24%, rgba(255,212,110,0.30), rgba(255,200,90,0.06) 55%, transparent 75%)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: d(1.2), duration: 1.8 }}
          />

          {/* Clouds behind the spot */}
          <div className="signal-cloud absolute left-[-10%] top-[8%] h-[22vh] w-[70vw]" style={{ background: 'radial-gradient(ellipse at center, rgba(70,78,96,0.55), transparent 70%)', animationDuration: '38s' }} />
          <div className="signal-cloud absolute right-[-15%] top-[18%] h-[26vh] w-[80vw]" style={{ background: 'radial-gradient(ellipse at center, rgba(60,68,86,0.5), transparent 70%)', animationDuration: '46s', animationDirection: 'alternate-reverse' }} />

          {/* Beam */}
          <motion.div
            aria-hidden
            className="absolute left-1/2 origin-bottom"
            style={{
              bottom: '10vh',
              width: '64vmin',
              height: '68vh',
              marginLeft: '-32vmin',
              background: 'linear-gradient(to top, rgba(255,232,160,0.85), rgba(255,214,100,0.22) 65%, rgba(255,214,100,0.06))',
              clipPath: 'polygon(46.5% 100%, 53.5% 100%, 100% 0, 0 0)',
              filter: 'blur(7px)',
              mixBlendMode: 'screen',
            }}
            initial={reduce ? { opacity: 0 } : { rotate: -30, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { rotate: 0, opacity: [0, 0.9, 0.15, 1, 0.55, 1] }}
            transition={{
              rotate: { duration: 1.5, delay: 0.35, ease: EASE },
              opacity: { duration: 0.9, delay: 0.15, times: [0, 0.15, 0.3, 0.5, 0.7, 1] },
            }}
          />

          {/* The projected spot */}
          <motion.div
            className="absolute left-1/2 top-[22vh]"
            initial={reduce ? { opacity: 0, x: '-50%', y: '-50%' } : { opacity: 0, scale: 0.35, x: '-50%', y: '-50%' }}
            animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }}
            transition={{ delay: d(1.15), duration: d(1.1) || 0.4, ease: EASE }}
          >
            <div
              className="signal-spot relative grid place-items-center rounded-[50%]"
              style={{
                width: '62vmin',
                height: '40vmin',
                background: 'radial-gradient(ellipse at center, #fff0b8 0%, #ffd96a 46%, rgba(255,205,80,0.6) 63%, rgba(255,205,80,0) 72%)',
                boxShadow: '0 0 180px 70px rgba(255,205,90,0.22)',
              }}
            >
              {emblem ? (
                // Multiply turns the logo's dark parts into a shadow inside the light,
                // like a stencil in front of a real searchlight. White backgrounds vanish.
                <img src={emblem} alt="" draggable={false} className="max-h-[62%] max-w-[64%] object-contain" style={{ mixBlendMode: 'multiply', filter: 'grayscale(1) contrast(1.6) blur(0.6px)' }} />
              ) : (
                <span className="font-display font-bold leading-none tracking-tighter text-[#1a1408]/85" style={{ fontSize: '17vmin', filter: 'blur(0.8px)' }}>
                  {initials(name) || 'S'}
                </span>
              )}
            </div>
          </motion.div>

          {/* Thin clouds drifting in front of the light */}
          <div className="signal-cloud pointer-events-none absolute left-[15%] top-[14%] h-[14vh] w-[45vw]" style={{ background: 'radial-gradient(ellipse at center, rgba(30,34,46,0.45), transparent 70%)', animationDuration: '30s' }} />

          {/* Rooftop and lamp */}
          <div className="absolute inset-x-0 bottom-0 h-[12vh] border-t border-white/5" style={{ background: 'linear-gradient(to top, #020305, #06080d)' }} />
          <motion.div
            className="absolute bottom-[9.5vh] left-1/2 h-[5vmin] w-[18vmin] -translate-x-1/2 rounded-[50%]"
            style={{ background: 'radial-gradient(ellipse, #fffbe8 0%, #ffe08a 40%, rgba(255,210,100,0) 72%)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: reduce ? 1 : [0, 1, 0.3, 1] }}
            transition={{ duration: 0.6, delay: 0.1 }}
          />

          <motion.div
            className="absolute inset-x-0 bottom-[2vh] text-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: d(2) }}
          >
            <p className="font-display text-base font-medium text-white/85 md:text-lg">Signal received.</p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.3em] text-white/45">Click anywhere to return</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
