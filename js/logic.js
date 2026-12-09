// Pure streak logic. No DOM, no storage. Everything here is unit tested.
// All dates are "local date keys" (YYYY-MM-DD) built from the DEVICE's local clock,
// never from toISOString() (which is UTC and would roll over at the wrong time).

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_LEVEL = 12;

/** Local calendar date as YYYY-MM-DD. */
export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parse a date key to a Date at local NOON (noon avoids DST edge cases). */
export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/** Whole calendar days from aKey to bKey (b - a). */
export function daysBetween(aKey, bKey) {
  return Math.round((parseKey(bKey) - parseKey(aKey)) / DAY_MS);
}

export function addDays(key, n) {
  const dt = parseKey(key);
  dt.setDate(dt.getDate() + n);
  return localDateKey(dt);
}

/** Milliseconds until the next local midnight (used to re-render at rollover). */
export function msUntilNextMidnight(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return next - now;
}

/**
 * Where a streak stands today.
 *  ready  - can check in today (first time, or last check-in was yesterday)
 *  done   - already checked in today
 *  broken - missed one or more days; next check-in restarts at 1
 *  clock  - device date is EARLIER than last check-in (clock changed); check-in blocked
 */
export function getStatus(streak, todayKey = localDateKey()) {
  if (!streak.lastCheckIn) {
    return { state: 'ready', current: streak.count || 0 };
  }
  const gap = daysBetween(streak.lastCheckIn, todayKey);
  if (gap < 0) return { state: 'clock', current: streak.count };
  if (gap === 0) return { state: 'done', current: streak.count };
  if (gap === 1) return { state: 'ready', current: streak.count };
  return { state: 'broken', current: 0, lost: streak.count, missedDays: gap - 1 };
}

/**
 * Add today to the streak. Returns { streak, result } where result describes
 * what happened (used for the encouragement message). Never mutates input.
 */
export function checkIn(streak, todayKey = localDateKey()) {
  const status = getStatus(streak, todayKey);
  if (status.state === 'done' || status.state === 'clock') {
    return { streak, result: { ok: false, reason: status.state } };
  }
  const restarted = status.state === 'broken';
  const count = restarted ? 1 : (streak.count || 0) + 1;
  const history = [...(streak.history || []), todayKey].slice(-1200);
  const next = {
    ...streak,
    count,
    lastCheckIn: todayKey,
    best: Math.max(streak.best || 0, count),
    history,
  };
  return {
    streak: next,
    result: {
      ok: true,
      count,
      restarted,
      lost: restarted ? status.lost : 0,
      milestone: milestoneHit(count),
      newBest: count > (streak.best || 0),
    },
  };
}

/**
 * Flame decoration tier.
 *  < 7 days            : no flames
 *  7 .. 364            : orange, level grows (1 week = 1, 1 month = 2, 2 months = 3 ...)
 *  365 .. 729          : BLUE, size resets to level 1 and grows again
 *  730+                : PURPLE, size resets to level 1 and grows again (caps at MAX_LEVEL)
 */
export function flameTier(days) {
  if (days < 7) return { color: 'none', level: 0, era: 0 };
  let era = 0;
  let color = 'orange';
  let d = days;
  if (days >= 730) { era = 2; color = 'purple'; d = days - 730; }
  else if (days >= 365) { era = 1; color = 'blue'; d = days - 365; }
  const level = d < 30 ? 1 : Math.min(MAX_LEVEL, 1 + Math.floor(d / 30));
  return { color, level, era };
}

/** Milestones that trigger a special message and a level-up. */
export const MILESTONES = (() => {
  const list = [1, 3, 7, 14];
  for (let m = 30; m <= 330; m += 30) list.push(m);
  list.push(365);
  for (let m = 365 + 30; m < 730; m += 30) list.push(m);
  list.push(730);
  for (let y = 3; y <= 10; y++) list.push(y * 365);
  return list;
})();

export function milestoneHit(count) {
  return MILESTONES.includes(count) ? count : null;
}

export function nextMilestone(count) {
  return MILESTONES.find((m) => m > count) ?? null;
}

/** Progress (0..1) from the previous milestone to the next. */
export function progressToNext(count) {
  const next = nextMilestone(count);
  if (next === null) return 1;
  const prev = [...MILESTONES].reverse().find((m) => m <= count) ?? 0;
  return Math.max(0, Math.min(1, (count - prev) / (next - prev)));
}

/** Human label for a day count: "3 days", "2 weeks", "1 year 12 days". */
export function describeDays(n) {
  if (n === 1) return '1 day';
  if (n < 14) return `${n} days`;
  if (n < 60) return `${Math.floor(n / 7)} weeks`;
  if (n < 365) return `${Math.floor(n / 30)} months`;
  const y = Math.floor(n / 365);
  const rest = n - y * 365;
  const yl = `${y} year${y > 1 ? 's' : ''}`;
  if (rest === 0) return yl;
  if (rest < 30) return `${yl} ${rest} day${rest > 1 ? 's' : ''}`;
  return `${yl} ${Math.floor(rest / 30)} mo`;
}

/** Build a new streak object. startDays lets you carry over an existing streak. */
export function createStreak({ name, emoji = '🔥', color = '#ff7a18', startDays = 0 }, todayKey = localDateKey(), id) {
  const n = Math.max(0, Math.floor(Number(startDays) || 0));
  return {
    id: id || `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: String(name || 'New streak').trim().slice(0, 40),
    emoji,
    color,
    count: n,
    best: n,
    // Carried-over days count as completed through yesterday, so today is ready.
    lastCheckIn: n > 0 ? addDays(todayKey, -1) : null,
    history: [],
    createdAt: todayKey,
  };
}
