// Persistence. Data lives only on this device (localStorage). Export/import gives a JSON backup.

const KEY = 'streaks.v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { version: 1, streaks: [] };
    const data = JSON.parse(raw);
    if (!Array.isArray(data.streaks)) return { version: 1, streaks: [] };
    return data;
  } catch {
    return { version: 1, streaks: [] };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Ask the browser not to evict our storage (important for installed PWAs on iOS/Android). */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist();
  } catch { /* ignore */ }
}

export function exportJson(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `streaks-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImport(text) {
  const data = JSON.parse(text);
  if (!data || !Array.isArray(data.streaks)) throw new Error('Not a streaks backup file');
  const isDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const isCount = (n) => Number.isInteger(n) && n >= 0;
  for (const s of data.streaks) {
    const ok = s && typeof s.id === 'string' && s.id
      && typeof s.name === 'string'
      && typeof s.emoji === 'string' && s.emoji.length <= 16
      && typeof s.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(s.color)
      && isCount(s.count) && isCount(s.best ?? 0)
      && (s.lastCheckIn == null || isDate(s.lastCheckIn))
      && (s.history == null || (Array.isArray(s.history) && s.history.every(isDate)));
    if (!ok) throw new Error('Backup file has an invalid streak entry. Nothing was changed.');
  }
  return { version: 1, streaks: data.streaks };
}
