// Builds the flame decoration around a streak bar from its tier (see logic.flameTier).
// Output is an HTML string placed inside .bar-wrap. Positions are seeded by the
// streak id so each bar's flames look natural but don't jump around on re-render.

const FLAME_PATH =
  'M12 0.5C13.6 5 19.5 8.2 19.5 15a7.5 7.5 0 0 1-15 0c0-3.6 2-5.8 3.3-8.4.6 2.2 1.6 3.4 3 3.9C10.5 7 10.9 3.6 12 .5Z';
const CORE_PATH =
  'M12 9.5c1 2.6 4 4.2 4 7.3a4 4 0 0 1-8 0c0-2 1-3.2 1.8-4.6.4 1 .9 1.6 1.6 1.8 0-1.5.1-3 .6-4.5Z';

export const FLAME_COLORS = {
  orange: { glow: 'rgba(255,120,20,', ember: '#ffb347' },
  blue: { glow: 'rgba(60,160,255,', ember: '#8fd8ff' },
  purple: { glow: 'rgba(180,80,255,', ember: '#e0a8ff' },
};

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function flameSvg(color) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="${FLAME_PATH}" fill="url(#grad-${color}-outer)"/>
    <path d="${CORE_PATH}" fill="url(#grad-${color}-core)"/>
  </svg>`;
}

/** Height in px of the tallest flame for a level (used to reserve space above the bar). */
export function flameRoom(level) {
  if (!level) return 0;
  return Math.round((16 + level * 3.2) * 1.25 * 0.8);
}

export function renderFlames(tier, seedKey = 'x') {
  if (!tier || tier.level === 0) return '';
  const { color, level } = tier;
  const rand = seeded(hashString(seedKey));
  const base = 16 + level * 3.2;
  const parts = [];

  // Flames along the top edge.
  const top = 3 + level * 2;
  for (let i = 0; i < top; i++) {
    const x = ((i + 0.5) / top) * 100 + (rand() - 0.5) * (60 / top);
    const h = base * (0.75 + rand() * 0.5);
    const dur = (0.9 + rand() * 0.8).toFixed(2);
    const delay = (-rand() * 2).toFixed(2);
    parts.push(
      `<span class="flame top" style="left:${x.toFixed(2)}%;--h:${h.toFixed(1)}px;--dur:${dur}s;--delay:${delay}s">${flameSvg(color)}</span>`
    );
  }

  // Flames licking out from both ends once past a month.
  const sides = level >= 7 ? 2 : level >= 2 ? 1 : 0;
  for (let s = 0; s < sides; s++) {
    for (const side of ['left', 'right']) {
      const h = base * (1.0 + rand() * 0.3) * (s ? 0.75 : 1);
      const dur = (1 + rand() * 0.6).toFixed(2);
      const delay = (-rand() * 2).toFixed(2);
      parts.push(
        `<span class="flame side ${side} s${s}" style="--h:${h.toFixed(1)}px;--dur:${dur}s;--delay:${delay}s">${flameSvg(color)}</span>`
      );
    }
  }

  // Rising embers at higher levels.
  if (level >= 4) {
    const embers = level * 2;
    for (let i = 0; i < embers; i++) {
      const x = rand() * 100;
      const dur = (1.8 + rand() * 2).toFixed(2);
      const delay = (-rand() * 4).toFixed(2);
      const size = (2 + rand() * 2.5).toFixed(1);
      parts.push(
        `<span class="ember" style="left:${x.toFixed(1)}%;--dur:${dur}s;--delay:${delay}s;--size:${size}px;background:${FLAME_COLORS[color].ember}"></span>`
      );
    }
  }

  return `<div class="flames level-${level} ${color}" aria-hidden="true">${parts.join('')}</div>`;
}

/** Box-shadow glow for the bar itself, stronger with level. */
export function barGlow(tier) {
  if (!tier || tier.level === 0) return 'none';
  const c = FLAME_COLORS[tier.color].glow;
  const blur = 6 + tier.level * 3;
  const alpha = Math.min(0.85, 0.25 + tier.level * 0.05);
  return `0 0 ${blur}px ${c}${alpha}), 0 -${Math.round(blur / 3)}px ${blur * 1.5}px ${c}${(alpha * 0.5).toFixed(2)})`;
}
