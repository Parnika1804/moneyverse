import { useMemo } from 'react';

/**
 * Drawn silk: a bundle of fine strands that fold like a ribbon of fabric.
 * Deterministic for a given seed, so it never jumps between renders.
 */
const TONES = {
  sage: { base: '#c7dcc1', deep: '#7fae7a', light: '#f3f8f0', strand: '#ffffff', shade: '#5f8f5b' },
  apricot: { base: '#f8cfa6', deep: '#ec8f45', light: '#fff4e8', strand: '#fffaf3', shade: '#c9661f' },
  lilac: { base: '#dcd6f3', deep: '#9c8fdc', light: '#f7f5fe', strand: '#ffffff', shade: '#6f60c2' },
  ink: { base: '#1d2023', deep: '#2b2f33', light: '#3a3f44', strand: '#ee8b3a', shade: '#0e1012' },
  mist: { base: '#eceee9', deep: '#d6dad2', light: '#f8f9f6', strand: '#ffffff', shade: '#b9beb4' },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export default function Silk({ tone = 'sage', seed = 1, strands = 70, className = '', fold = 1 }) {
  const t = TONES[tone];
  const id = `silk-${tone}-${seed}`;

  const paths = useMemo(() => {
    const r = rng(seed * 7919);
    const a = 120 + r() * 160; // ribbon centre at left
    const b = 380 + r() * 200; // ribbon centre at right
    const c1 = -80 + r() * 260;
    const c2 = 420 + r() * 280;
    const spread = 210 * fold;
    const out = [];
    for (let i = 0; i < strands; i += 1) {
      const k = i / (strands - 1); // 0..1 across the ribbon
      const twist = Math.sin(k * Math.PI) * 60 * fold;
      const y0 = a + (k - 0.5) * spread * 0.9;
      const y1 = c1 + (k - 0.5) * spread * 0.35 - twist;
      const y2 = c2 + (0.5 - k) * spread * 0.55 + twist;
      const y3 = b + (k - 0.5) * spread;
      out.push({
        d: `M-40 ${y0.toFixed(1)} C 260 ${y1.toFixed(1)}, 540 ${y2.toFixed(1)}, 840 ${y3.toFixed(1)}`,
        o: 0.18 + 0.55 * Math.sin(k * Math.PI) ** 2,
        w: 0.5 + 0.7 * Math.sin(k * Math.PI),
      });
    }
    return out;
  }, [seed, strands, fold]);

  return (
    <svg viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice" className={className} style={{ contain: 'strict' }} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-glow`} cx="78%" cy="18%" r="70%">
          <stop offset="0%" stopColor={t.light} />
          <stop offset="100%" stopColor={t.base} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shade`} cx="10%" cy="95%" r="75%">
          <stop offset="0%" stopColor={t.deep} />
          <stop offset="100%" stopColor={t.deep} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-strand`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor={t.strand} stopOpacity="0.1" />
          <stop offset="45%" stopColor={t.strand} stopOpacity="1" />
          <stop offset="100%" stopColor={t.strand} stopOpacity="0.25" />
        </linearGradient>
        <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
      </defs>
      <rect width="800" height="800" fill={t.base} />
      <rect width="800" height="800" fill={`url(#${id}-shade)`} />
      <rect width="800" height="800" fill={`url(#${id}-glow)`} />
      {/* Ribbon body: a blurred copy gives the fabric its fold shading */}
      <g filter={`url(#${id}-soft)`} opacity="0.55">
        {paths.filter((_, i) => i % 6 === 0).map((p, i) => (
          <path key={i} d={p.d} fill="none" stroke={t.shade} strokeWidth="26" opacity={p.o * 0.5} />
        ))}
      </g>
      <g fill="none" stroke={`url(#${id}-strand)`} strokeLinecap="round">
        {paths.map((p, i) => (
          <path key={i} d={p.d} strokeWidth={p.w} opacity={p.o} />
        ))}
      </g>
    </svg>
  );
}
