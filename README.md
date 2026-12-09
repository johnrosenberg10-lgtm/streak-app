# Streaks 🔥

A simple daily streak tracker. Tap once a day to keep a streak alive. The longer it runs,
the more the bar catches fire.

- **One tap per day**, based on your phone's local date
- **Customizable** name, icon, and bar color; start from an existing streak count
- **Flames grow** at 1 week, 1 month, 2 months, and onward; **blue** at 1 year, **purple** at 2 years
- **Encouragement** message on every check-in, with special milestone messages and undo
- Works **offline**, installs to your home screen, data stays **on your device**
- JSON **backup** export and import

## Run locally
```bash
npm test     # unit tests
npm start    # http://localhost:5173
```
No install step needed (zero dependencies). Opening `index.html` directly from disk will
not work because it uses ES modules, so use `npm start` or any static server.

## Put it on your phone (GitHub Pages)
1. Push this repo to GitHub.
2. Repo **Settings > Pages > Build and deployment > Source: GitHub Actions**.
   The included `deploy-pages.yml` workflow runs tests, then publishes.
3. Open the Pages URL on your phone:
   - **iPhone (Safari):** Share > Add to Home Screen
   - **Android (Chrome):** menu > Install app

## Backups
Data lives in the browser storage of the installed app. Use **⋯ > Export backup** now and
then, especially before switching phones or clearing browser data.

## Project structure
See `CLAUDE.md` for architecture, rules, and the data model.
