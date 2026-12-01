import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

// A searchlight that switches on when the page loads: it rises from the
// bottom-left corner of the hero, sweeps up and settles on the name.
// `sectionRef` is the hero section, `targetRef` the element to light up.
export default function HeroSignal({ sectionRef, targetRef, onLit }) {
  const reduce = useReducedMotion();
  const [geo, setGeo] = useState(null);

  // Runs after commit so both refs (parent section, later sibling) are attached.
  useEffect(() => {
    const section = sectionRef.current;
    const target = targetRef.current;
    if (!section || !target) return;
    const measure = () => {
      const s = section.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      // Light the actual text, not the full-width block.
      const range = document.createRange();
      range.selectNodeContents(target);
      const tr = range.getBoundingClientRect();
      const w = Math.min(tr.width || t.width, t.width);
      const h = tr.height || t.height;
      const ox = s.width * -0.01;
      const oy = s.height * 1.01;
      const tx = (tr.left || t.left) - s.left + w / 2;
      const ty = (tr.top || t.top) - s.top + h / 2;
      const dx = tx - ox;
      const dy = ty - oy;
      const dist = Math.hypot(dx, dy);
      const len = dist * 1.55; // carry on past the name into the sky
      const spread = Math.max(w * 0.72, 160) * (len / dist);
      setGeo({
        ox, oy, tx, ty, w, h, len,
        width: Math.min(spread, s.width * 1.6),
        angle: (Math.atan2(dx, -dy) * 180) / Math.PI,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(section);
    ro.observe(target);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [sectionRef, targetRef]);

  // Tell the hero when the beam has landed so the name can glow.
  useEffect(() => {
    if (!geo) return;
    const id = setTimeout(() => onLit?.(), reduce ? 0 : 1900);
    return () => clearTimeout(id);
  }, [!!geo, reduce, onLit]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!geo) return null;
  const d = (s) => (reduce ? 0 : s);
  const instant = reduce ? { duration: 0 } : null;

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Beam */}
      <motion.div
        className="hero-signal absolute"
        style={{
          left: geo.ox - geo.width / 2,
          top: geo.oy - geo.len,
          width: geo.width,
          height: geo.len,
          transformOrigin: '50% 100%',
          clipPath: 'polygon(48.6% 100%, 51.4% 100%, 100% 0, 0 0)',
          background:
            'linear-gradient(to top, color-mix(in oklab, var(--accent) var(--beam-base, 55%), transparent) 0%, color-mix(in oklab, var(--accent) var(--beam-mid, 24%), transparent) 45%, color-mix(in oklab, var(--accent) 10%, transparent) 70%, transparent 100%)',
          filter: 'blur(6px)',
        }}
        initial={reduce ? false : { rotate: geo.angle - 38, opacity: 0 }}
        animate={{ rotate: geo.angle, opacity: [0, 0.9, 0.2, 1, 0.6, 0.85] }}
        transition={
          instant || {
            rotate: { duration: 1.6, delay: 0.5, ease: [0.22, 1, 0.36, 1] },
            opacity: { duration: 1.1, delay: 0.35, times: [0, 0.15, 0.3, 0.5, 0.7, 1] },
          }
        }
      />

      {/* Glow where the beam lands */}
      <motion.div
        className="hero-signal-spot absolute rounded-[50%]"
        style={{
          left: geo.tx,
          top: geo.ty,
          width: geo.w * 1.35 + 80,
          height: geo.h * 1.9 + 40,
          x: '-50%',
          y: '-50%',
          background:
            'radial-gradient(closest-side, color-mix(in oklab, var(--accent) 34%, transparent), color-mix(in oklab, var(--accent) 12%, transparent) 60%, transparent)',
          filter: 'blur(10px)',
        }}
        initial={reduce ? false : { opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={instant || { duration: 0.9, delay: d(1.75), ease: [0.16, 1, 0.3, 1] }}
      />

      {/* The lamp itself, in the corner */}
      <motion.div
        className="absolute rounded-full"
        style={{
          left: geo.ox,
          top: geo.oy,
          width: 220,
          height: 220,
          x: '-50%',
          y: '-50%',
          background: 'radial-gradient(closest-side, color-mix(in oklab, var(--accent) var(--lamp-core, 70%), white 10%), color-mix(in oklab, var(--accent) 22%, transparent) 45%, transparent)',
        }}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: [0, 1, 0.3, 1, 0.75] }}
        transition={instant || { duration: 1, delay: 0.3, times: [0, 0.2, 0.35, 0.55, 1] }}
      />
    </div>
  );
}
