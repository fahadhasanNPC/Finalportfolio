import { useEffect, useRef, useState } from 'react';

// Thin laser beams that cut across the whole page at uneven angles.
// Coordinates are percentages of the page (x across, y down the full height),
// so the beams stretch with the content. Each one fires when you scroll to it.
const BEAMS = [
  { from: [-4, 3.5], to: [104, 17], pulse: 7 },
  { from: [101, 8], to: [41, 44], pulse: 9, end: true, wide: true },
  { from: [-4, 31], to: [104, 25.5], pulse: 11 },
  { from: [0, 55], to: [71, 69], pulse: 8, end: true },
  { from: [104, 60], to: [-4, 91], pulse: 13 },
  { from: [58, 101], to: [101, 80], pulse: 6, wide: true },
];

export default function LaserField() {
  const markers = useRef([]);
  const box = useRef(null);
  const [size, setSize] = useState(null);

  // Draw in real pixels (a stretched viewBox breaks the dash animation).
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [on, setOn] = useState(() => BEAMS.map(() => false));

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      setOn(BEAMS.map(() => true));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = Number(e.target.dataset.i);
          setOn((prev) => (prev[i] ? prev : prev.map((v, j) => (j === i ? true : v))));
          io.unobserve(e.target);
        });
      },
      { rootMargin: '0px 0px -15% 0px' },
    );
    markers.current.forEach((m) => m && io.observe(m));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={box} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Invisible markers at the top of each beam decide when it fires */}
      {BEAMS.map((b, i) => (
        <span
          key={`m${i}`}
          ref={(el) => (markers.current[i] = el)}
          data-i={i}
          className="absolute left-1/2 h-px w-px"
          style={{ top: `${Math.max(0, Math.min(b.from[1], b.to[1]))}%` }}
        />
      ))}

      {size && (
      <svg className="absolute inset-0" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
        {BEAMS.map((b, i) => {
          const px = (v) => (v / 100) * size.w;
          const py = (v) => (v / 100) * size.h;
          const line = { x1: px(b.from[0]), y1: py(b.from[1]), x2: px(b.to[0]), y2: py(b.to[1]) };
          return (
            <g key={i} className={`laser${on[i] ? ' on' : ''}${b.wide ? ' hidden md:inline' : ''}`}>
              <line {...line} className="laser-glow" />
              <line {...line} className="laser-mid" />
              <line {...line} pathLength={100} className="laser-core" />
              <line {...line} pathLength={100} className="laser-pulse" style={{ animationDuration: `${b.pulse}s`, animationDelay: `${(i * 1.3) % 4}s` }} />
            </g>
          );
        })}
      </svg>
      )}

      {/* Beams that stop mid-page end in a small burning point */}
      {BEAMS.map((b, i) =>
        b.end ? (
          <span
            key={`f${i}`}
            className={`laser-flare${on[i] ? ' on' : ''}${b.wide ? ' hidden md:block' : ''}`}
            style={{ left: `${b.to[0]}%`, top: `${b.to[1]}%` }}
          />
        ) : null,
      )}
    </div>
  );
}
