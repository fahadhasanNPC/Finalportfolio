import { memo, useMemo } from 'react';

// An original noir city skyline drawn in SVG: three layers of buildings,
// lit windows that flicker, water towers, a blinking mast and a rooftop
// searchlight that sweeps the sky. Generated from a fixed seed so it is
// uneven but identical on every visit.
const W = 1440;
const H = 340;

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildLayer({ seed, minH, maxH, minW, maxW, windows, extras }) {
  const r = rng(seed);
  const out = [];
  let x = -20;
  while (x < W + 20) {
    const w = Math.round(minW + r() * (maxW - minW));
    const h = Math.round(minH + r() * (maxH - minH));
    const b = { x, w, h, y: H - h, wins: [], setback: null, tower: null };
    // Some buildings step in near the top.
    if (r() < 0.35 && w > 60) {
      const sw = Math.round(w * (0.45 + r() * 0.3));
      const sh = Math.round(14 + r() * 34);
      b.setback = { x: x + Math.round((w - sw) / 2), w: sw, h: sh };
    }
    if (windows) {
      for (let wy = b.y + 14; wy < H - 12; wy += 17) {
        for (let wx = x + 8; wx < x + w - 10; wx += 13) {
          const lit = r();
          if (lit < 0.2) b.wins.push({ x: wx, y: wy, f: lit < 0.035 ? (r() < 0.5 ? 1 : 2) : 0 });
        }
      }
    }
    if (extras && !b.setback && r() < 0.28 && w > 50) {
      b.tower = { x: x + Math.round(w * (0.2 + r() * 0.5)), y: b.y };
    }
    out.push(b);
    x += w + Math.round(r() * 6);
  }
  return out;
}

function Skyline() {
  const { far, mid, near, mast, lamp } = useMemo(() => {
    const far = buildLayer({ seed: 7, minH: 120, maxH: 250, minW: 40, maxW: 110 });
    const mid = buildLayer({ seed: 21, minH: 80, maxH: 200, minW: 50, maxW: 120, windows: true });
    const near = buildLayer({ seed: 42, minH: 50, maxH: 150, minW: 60, maxW: 150, windows: true, extras: true });
    // The tallest mid building gets a mast; a near rooftop on the right holds the lamp.
    const tallest = mid.reduce((a, b) => (b.h > a.h ? b : a), mid[0]);
    const topY = tallest.setback ? tallest.y - tallest.setback.h : tallest.y;
    const mast = { x: tallest.x + tallest.w / 2, y: topY };
    const host = near.find((b) => b.x > W * 0.68 && !b.tower) || near[near.length - 2];
    const lamp = { x: host.x + host.w / 2, y: host.y };
    return { far, mid, near, mast, lamp };
  }, []);

  const block = (b, cls) => (
    <g key={`${cls}${b.x}`}>
      <rect className={cls} x={b.x} y={b.y} width={b.w} height={b.h} />
      {b.setback && <rect className={cls} x={b.setback.x} y={b.y - b.setback.h} width={b.setback.w} height={b.setback.h + 1} />}
    </g>
  );

  return (
    <div aria-hidden className="skyline pointer-events-none relative h-[200px] w-full overflow-hidden md:h-[300px]">
      <svg className="absolute inset-0 size-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sky-beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.5" />
            <stop offset="0.6" stopColor="var(--accent)" stopOpacity="0.12" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="sky-moon">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Low moon glow behind the city */}
        <circle cx={W * 0.23} cy={H * 0.42} r="150" fill="url(#sky-moon)" />
        <circle className="sky-moon" cx={W * 0.23} cy={H * 0.42} r="38" />

        {far.map((b) => block(b, 'sky-far'))}

        {mid.map((b) => block(b, 'sky-mid'))}
        {mid.flatMap((b) => b.wins.map((w) => <rect key={`mw${w.x}-${w.y}`} className={`sky-win${w.f ? ` f${w.f}` : ''}`} x={w.x} y={w.y} width="5" height="8" />))}

        {/* Mast with a blinking light */}
        <line className="sky-mast" x1={mast.x} y1={mast.y} x2={mast.x} y2={mast.y - 46} />
        <circle className="sky-blink" cx={mast.x} cy={mast.y - 48} r="2.6" />

        {/* Searchlight sweeping from a foreground rooftop */}
        <polygon
          className="sky-beam"
          points={`${lamp.x - 3},${lamp.y} ${lamp.x + 3},${lamp.y} ${lamp.x + 70},${lamp.y - 420} ${lamp.x - 70},${lamp.y - 420}`}
          fill="url(#sky-beam)"
          style={{ transformOrigin: `${lamp.x}px ${lamp.y}px` }}
        />

        {near.map((b) => block(b, 'sky-near'))}
        {near.flatMap((b) => b.wins.map((w) => <rect key={`nw${w.x}-${w.y}`} className={`sky-win near${w.f ? ` f${w.f}` : ''}`} x={w.x} y={w.y} width="5" height="8" />))}

        {/* Water towers */}
        {near.map((b) =>
          b.tower ? (
            <g key={`t${b.x}`} className="sky-tower">
              <line x1={b.tower.x - 9} y1={b.tower.y} x2={b.tower.x - 7} y2={b.tower.y - 14} />
              <line x1={b.tower.x + 9} y1={b.tower.y} x2={b.tower.x + 7} y2={b.tower.y - 14} />
              <rect x={b.tower.x - 11} y={b.tower.y - 32} width="22" height="19" rx="2" />
              <polygon points={`${b.tower.x - 12},${b.tower.y - 32} ${b.tower.x},${b.tower.y - 42} ${b.tower.x + 12},${b.tower.y - 32}`} />
            </g>
          ) : null,
        )}

        {/* The lamp itself */}
        <rect className="sky-near" x={lamp.x - 8} y={lamp.y - 7} width="16" height="8" rx="2" />
        <circle className="sky-lamp" cx={lamp.x} cy={lamp.y - 7} r="4" />
      </svg>
      {/* Fade the top edge into the page */}
      <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-bg to-transparent" />
    </div>
  );
}

export default memo(Skyline);
