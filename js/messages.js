// Encouragement copy. {days} and {name} are replaced at runtime.

export const GENERAL = [
  "Another day in the bank. Keep it going!",
  "Day {days}. You showed up again, that's what counts.",
  "One more link in the chain. Don't break it now.",
  "Small wins stack up. Today was one of them.",
  "You're proving it to yourself, one day at a time.",
  "Future you is grateful for today. Keep going.",
  "That's {days} days of choosing yourself. Nice work.",
  "Steady beats perfect. See you tomorrow.",
  "The streak is alive. Protect it.",
  "Consistency looks good on you. Keep it up.",
  "Hard days count double. You made it through another.",
  "Every day you add makes the next one easier.",
  "You did the thing. Now do it again tomorrow.",
  "{days} days strong. The fire's getting warmer.",
  "Momentum is on your side. Don't let up.",
];

export const COMEBACK = [
  "Welcome back. Day 1 is the bravest day. Let's go again.",
  "A fresh start, not a failure. Your best is still {best} days, go beat it.",
  "Restarting takes guts. You've got this.",
  "The streak reset, you didn't. Day 1 starts now.",
];

export const FIRST = [
  "Day 1 is done. Every big streak started exactly here.",
  "And so it begins. Come back tomorrow and add day 2.",
];

export const MILESTONE = {
  3: "3 days! The first hurdle is behind you.",
  7: "ONE WEEK! 🔥 Your bar just caught fire. Keep feeding it.",
  14: "Two full weeks. This is turning into a habit.",
  30: "ONE MONTH! The flames are growing. Seriously impressive.",
  60: "TWO MONTHS! Look at that fire. Keep it burning.",
  90: "90 days. A whole season. You're unstoppable.",
  180: "Half a year! Six months of showing up.",
  365: "ONE YEAR! 💙 Your flame just turned BLUE. Legendary.",
  730: "TWO YEARS! 💜 Purple flame unlocked. Hall of fame stuff.",
};

export const NEW_BEST = "New personal best! 🏆";

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function fill(str, vars) {
  return str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}

/** Choose the encouragement for a check-in result. */
export function encouragementFor(result, streak) {
  const vars = { days: result.count, name: streak.name, best: streak.best };
  let headline;
  if (result.restarted) headline = pick(COMEBACK);
  else if (MILESTONE[result.count]) headline = MILESTONE[result.count];
  else if (result.count >= 365 && result.count % 365 === 0) headline = `${result.count / 365} YEARS! Absolutely legendary. 💜`;
  else if (result.count === 1) headline = pick(FIRST);
  else headline = pick(GENERAL);
  return {
    headline: fill(headline, vars),
    badge: result.newBest && result.count > 1 && !result.restarted ? NEW_BEST : null,
  };
}
