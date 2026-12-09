# CLAUDE.md: Streaks app

Context for Claude Code working in this repo.

## What this is
A personal daily-streak tracker (e.g. "No smoking"). Installable PWA, no build step,
no backend. Data stays on the device in `localStorage`. Hosted from GitHub Pages.

## Stack and layout
- Vanilla HTML/CSS/JS, ES modules, no framework, no bundler, no runtime dependencies.
- `index.html`: markup, shared SVG flame gradients, dialogs (editor, celebration, settings).
- `js/logic.js`: **pure** streak/date/tier logic. No DOM. Fully unit tested. Put new rules here.
- `js/flames.js`: builds the flame decoration HTML from a tier (seeded by streak id so it is stable).
- `js/messages.js`: encouragement copy and selection.
- `js/storage.js`: localStorage load/save, JSON export/import.
- `js/app.js`: DOM rendering and event wiring.
- `css/styles.css`: all styling and flame/ember animations.
- `sw.js`: offline cache. **Bump `CACHE_VERSION` whenever any cached file changes.**
- `tests/logic.test.js`: `node:test` unit tests.

## Commands
- `npm test`: run unit tests (Node 20+). Also run with another TZ: `TZ=Asia/Tokyo npm test`.
- `npm start`: serve locally on http://localhost:5173 (ES modules do NOT work from `file://`).
- Debug in browser console: `__streaks.setDays('<id>', 400)` to preview any tier.

## Core rules (do not break)
1. **Day boundaries use the device's LOCAL clock.** Always use `localDateKey()`.
   Never use `toISOString()` or UTC dates for streak logic.
2. One check-in per local calendar day. Missing a full day breaks the streak (count shows 0,
   next check-in restarts at 1). `best` is preserved.
3. If the device date is earlier than `lastCheckIn`, block check-in (`clock` state).
4. Flame tiers (`flameTier`):
   - < 7 days: no flames
   - 7 days: small orange flames (level 1)
   - 30 days: level 2, 60 days: level 3, +1 level every 30 days, capped at 12
   - 365 days: flames turn **blue** and size **resets** to level 1, then grow again
   - 730 days: flames turn **purple** and size resets again, grow and cap
5. Every check-in shows an encouragement dialog; milestones get special copy. Undo is available.

## Data model (`localStorage['streaks.v1']`)
```json
{ "version": 1, "streaks": [
  { "id": "s_x", "name": "No smoking", "emoji": "🚭", "color": "#ff7a18",
    "count": 12, "best": 12, "lastCheckIn": "2026-12-09",
    "history": ["2026-12-08", "2026-12-09"], "createdAt": "2026-11-28" } ] }
```
If the schema changes, bump `version` and add a migration in `storage.js#loadState`.

## Conventions
- Keep logic pure and tested; keep `app.js` thin.
- Escape user text with `escapeHtml` before inserting into HTML.
- Respect `prefers-reduced-motion`.
- Mobile first: test at 390px wide.

## Ideas backlog (not built yet)
- Daily reminder notification (needs Push or Notification Triggers; limited on iOS)
- Drag to reorder streaks
- Calendar/heatmap view from `history`
- "Freeze" tokens to protect a streak for one missed day
- Home-screen widget (would require a native wrapper such as Capacitor)
