import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  localDateKey, daysBetween, addDays, getStatus, checkIn, flameTier,
  createStreak, nextMilestone, progressToNext, describeDays, msUntilNextMidnight,
} from '../js/logic.js';

const T = '2026-12-09';

test('localDateKey uses local date parts, zero padded', () => {
  assert.equal(localDateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(localDateKey(new Date(2026, 0, 6, 0, 0)), '2026-01-06');
});

test('daysBetween and addDays handle month/year and DST boundaries', () => {
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2); // US DST spring forward
  assert.equal(daysBetween('2026-10-31', '2026-11-02'), 2); // US DST fall back
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays(T, -1), '2026-12-08');
});

test('first check-in starts at 1', () => {
  const s = createStreak({ name: 'No smoking' }, T, 'a');
  assert.equal(getStatus(s, T).state, 'ready');
  const { streak, result } = checkIn(s, T);
  assert.equal(streak.count, 1);
  assert.equal(result.ok, true);
  assert.equal(streak.lastCheckIn, T);
});

test('only one check-in per local day', () => {
  const s = checkIn(createStreak({ name: 'x' }, T, 'a'), T).streak;
  assert.equal(getStatus(s, T).state, 'done');
  const again = checkIn(s, T);
  assert.equal(again.result.ok, false);
  assert.equal(again.streak.count, 1);
});

test('next day continues the streak', () => {
  let s = checkIn(createStreak({ name: 'x' }, T, 'a'), T).streak;
  s = checkIn(s, addDays(T, 1)).streak;
  assert.equal(s.count, 2);
  assert.equal(s.best, 2);
});

test('missing a day breaks the streak and restarts at 1, best kept', () => {
  let s = createStreak({ name: 'x', startDays: 10 }, T, 'a');
  const st = getStatus(s, addDays(T, 1));
  assert.equal(st.state, 'broken');
  assert.equal(st.current, 0);
  assert.equal(st.lost, 10);
  const r = checkIn(s, addDays(T, 1));
  assert.equal(r.streak.count, 1);
  assert.equal(r.streak.best, 10);
  assert.equal(r.result.restarted, true);
});

test('device clock set backwards blocks check-in', () => {
  const s = checkIn(createStreak({ name: 'x' }, T, 'a'), T).streak;
  assert.equal(getStatus(s, addDays(T, -2)).state, 'clock');
  assert.equal(checkIn(s, addDays(T, -2)).result.ok, false);
});

test('carry-over start days make today ready', () => {
  const s = createStreak({ name: 'x', startDays: 6 }, T, 'a');
  assert.equal(s.lastCheckIn, '2026-12-08');
  const r = checkIn(s, T);
  assert.equal(r.streak.count, 7);
  assert.equal(r.result.milestone, 7);
});

test('flame tiers follow the spec', () => {
  assert.deepEqual(flameTier(6), { color: 'none', level: 0, era: 0 });
  assert.deepEqual(flameTier(7), { color: 'orange', level: 1, era: 0 });
  assert.equal(flameTier(29).level, 1);
  assert.equal(flameTier(30).level, 2);
  assert.equal(flameTier(60).level, 3);
  assert.equal(flameTier(364).color, 'orange');
  assert.equal(flameTier(364).level, 12);
  assert.deepEqual(flameTier(365), { color: 'blue', level: 1, era: 1 });  // size resets
  assert.equal(flameTier(395).level, 2);
  assert.deepEqual(flameTier(730), { color: 'purple', level: 1, era: 2 }); // size resets
  assert.equal(flameTier(5000).level, 12);
  assert.equal(flameTier(5000).color, 'purple');
});

test('milestones and progress', () => {
  assert.equal(nextMilestone(0), 1);
  assert.equal(nextMilestone(7), 14);
  assert.equal(nextMilestone(364), 365);
  assert.equal(progressToNext(7), 0);
  assert.ok(progressToNext(10) > 0 && progressToNext(10) < 1);
});

test('describeDays', () => {
  assert.equal(describeDays(1), '1 day');
  assert.equal(describeDays(7), '7 days');
  assert.equal(describeDays(30), '4 weeks');
  assert.equal(describeDays(365), '1 year');
  assert.equal(describeDays(730), '2 years');
});

test('msUntilNextMidnight', () => {
  assert.equal(msUntilNextMidnight(new Date(2026, 11, 9, 23, 59, 0)), 60_000);
});
