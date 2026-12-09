import {
  localDateKey, getStatus, checkIn, flameTier, createStreak, nextMilestone,
  progressToNext, describeDays, msUntilNextMidnight,
} from './logic.js';
import { renderFlames, barGlow, flameRoom } from './flames.js';
import { encouragementFor } from './messages.js';
import { loadState, saveState, requestPersistence, exportJson, parseImport } from './storage.js';

const EMOJIS = ['🚭', '🔥', '💪', '🏃', '📚', '🧘', '💧', '🥗', '🚫', '💤', '✍️', '🎯'];
const COLORS = ['#ff7a18', '#ff4d6d', '#f9c74f', '#43aa8b', '#4cc9f0', '#4361ee', '#9b5de5', '#8d99ae'];

const $ = (sel) => document.querySelector(sel);
const els = {
  list: $('#list'), empty: $('#empty'), today: $('#today-label'),
  add: $('#add-btn'), menuBtn: $('#menu-btn'),
  editor: $('#editor'), form: $('#editor-form'), title: $('#editor-title'),
  fName: $('#f-name'), fEmoji: $('#f-emoji'), fColor: $('#f-color'),
  fStart: $('#f-start'), fStartWrap: $('#f-start-wrap'), fDelete: $('#f-delete'), fCancel: $('#f-cancel'),
  celebrate: $('#celebrate'), cFlame: $('#c-flame'), cCount: $('#c-count'), cSub: $('#c-sub'),
  cBadge: $('#c-badge'), cMsg: $('#c-msg'), cOk: $('#c-ok'), cUndo: $('#c-undo'),
  menu: $('#menu'), mExport: $('#m-export'), mImport: $('#m-import'), mClose: $('#m-close'),
  toast: $('#toast'),
};

let state = loadState();
let editingId = null;
let draft = { emoji: EMOJIS[0], color: COLORS[0] };
let undoSnapshot = null;

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function persist() {
  if (!saveState(state)) showToast('Could not save. Storage may be full.');
}

// ---------- Rendering ----------

function render() {
  const today = localDateKey();
  els.today.textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  els.empty.hidden = state.streaks.length > 0;
  els.list.innerHTML = state.streaks.map((s) => cardHtml(s, today)).join('');
}

function cardHtml(s, today) {
  const status = getStatus(s, today);
  const days = status.current;
  const tier = flameTier(days);
  const next = nextMilestone(days);
  const pct = Math.round(progressToNext(days) * 100);
  const room = flameRoom(tier.level);

  let button;
  let note = '';
  switch (status.state) {
    case 'done':
      button = `<button class="checkin done" disabled>✓ Done today, see you tomorrow</button>`;
      break;
    case 'broken':
      button = `<button class="checkin restart" data-action="checkin">Start again: add today</button>`;
      note = `<p class="note">Missed ${status.missedDays} day${status.missedDays > 1 ? 's' : ''}. Your ${status.lost}-day run ended, best is ${s.best}.</p>`;
      break;
    case 'clock':
      button = `<button class="checkin" disabled>Check-in paused</button>`;
      note = `<p class="note warn">Your device date is earlier than your last check-in (${s.lastCheckIn}). Fix the device date and time to continue.</p>`;
      break;
    default:
      button = `<button class="checkin" data-action="checkin">+ Add today</button>`;
  }

  const meta = [
    s.best > days ? `Best ${s.best}` : days > 0 ? 'Best 🏆' : 'Ready',
    next ? `Next ${describeDays(next)}` : 'Max level',
  ].map((t) => `<span>${t}</span>`).join('');

  return `
  <article class="card state-${status.state} tier-${tier.color}" data-id="${s.id}">
    <div class="card-head">
      <span class="emoji">${escapeHtml(s.emoji)}</span>
      <h3>${escapeHtml(s.name)}</h3>
      <button class="icon-btn small" data-action="edit" aria-label="Edit ${escapeHtml(s.name)}">⋯</button>
    </div>
    <div class="bar-wrap" style="--room:${room}px">
      ${renderFlames(tier, s.id)}
      <div class="bar" style="--c:${s.color};box-shadow:${barGlow(tier)}">
        <div class="bar-fill" style="width:${Math.max(pct, days > 0 ? 6 : 0)}%"></div>
        <div class="bar-content">
          <span class="count">${days}</span>
          <span class="unit">${days === 1 ? 'day' : 'days'}</span>
          <span class="meta">${meta}</span>
        </div>
      </div>
    </div>
    ${button}
    ${note}
  </article>`;
}

// ---------- Check-in + encouragement ----------

function doCheckIn(id) {
  const idx = state.streaks.findIndex((s) => s.id === id);
  if (idx < 0) return;
  const before = state.streaks[idx];
  const { streak, result } = checkIn(before, localDateKey());
  if (!result.ok) {
    showToast(result.reason === 'done' ? 'Already added today. Come back tomorrow!' : 'Check your device date and time.');
    render();
    return;
  }
  undoSnapshot = { idx, streak: before };
  state.streaks[idx] = streak;
  persist();
  render();
  if (navigator.vibrate) navigator.vibrate(result.milestone ? [30, 40, 60] : 25);
  showCelebration(streak, result);
}

function showCelebration(streak, result) {
  const tier = flameTier(result.count);
  const msg = encouragementFor(result, streak);
  const color = tier.level ? tier.color : 'orange';
  els.celebrate.className = `celebrate tier-${color}${result.milestone ? ' milestone' : ''}`;
  els.cFlame.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 0.5C13.6 5 19.5 8.2 19.5 15a7.5 7.5 0 0 1-15 0c0-3.6 2-5.8 3.3-8.4.6 2.2 1.6 3.4 3 3.9C10.5 7 10.9 3.6 12 .5Z" fill="url(#grad-${color}-outer)"/><path d="M12 9.5c1 2.6 4 4.2 4 7.3a4 4 0 0 1-8 0c0-2 1-3.2 1.8-4.6.4 1 .9 1.6 1.6 1.8 0-1.5.1-3 .6-4.5Z" fill="url(#grad-${color}-core)"/></svg>`;
  els.cCount.textContent = result.count;
  els.cSub.textContent = `${result.count === 1 ? 'day' : 'days'} · ${streak.name}`;
  els.cBadge.hidden = !msg.badge;
  els.cBadge.textContent = msg.badge || '';
  els.cMsg.textContent = msg.headline;
  els.cUndo.hidden = false;
  els.celebrate.showModal();
}

els.cOk.addEventListener('click', () => { undoSnapshot = null; els.celebrate.close(); });
els.cUndo.addEventListener('click', () => {
  if (undoSnapshot) {
    state.streaks[undoSnapshot.idx] = undoSnapshot.streak;
    undoSnapshot = null;
    persist();
    render();
    showToast('Check-in undone');
  }
  els.celebrate.close();
});
els.celebrate.addEventListener('close', () => { undoSnapshot = null; });

// ---------- Editor ----------

function buildChips() {
  els.fEmoji.innerHTML = EMOJIS.map((e) => `<button type="button" class="chip" role="radio" data-emoji="${e}">${e}</button>`).join('');
  els.fColor.innerHTML = COLORS.map((c) => `<button type="button" class="chip swatch" role="radio" data-color="${c}" style="--sw:${c}" aria-label="Color ${c}"></button>`).join('');
}

function syncChips() {
  els.fEmoji.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-checked', b.dataset.emoji === draft.emoji));
  els.fColor.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-checked', b.dataset.color === draft.color));
}

function openEditor(id = null) {
  editingId = id;
  const s = id ? state.streaks.find((x) => x.id === id) : null;
  els.title.textContent = s ? 'Edit streak' : 'New streak';
  els.fName.value = s ? s.name : '';
  els.fStart.value = '';
  els.fStartWrap.hidden = !!s;
  els.fDelete.hidden = !s;
  draft = { emoji: s ? s.emoji : EMOJIS[0], color: s ? s.color : COLORS[state.streaks.length % COLORS.length] };
  syncChips();
  els.editor.showModal();
  if (!s) setTimeout(() => els.fName.focus(), 50);
}

els.fEmoji.addEventListener('click', (e) => { const b = e.target.closest('[data-emoji]'); if (b) { draft.emoji = b.dataset.emoji; syncChips(); } });
els.fColor.addEventListener('click', (e) => { const b = e.target.closest('[data-color]'); if (b) { draft.color = b.dataset.color; syncChips(); } });
els.fCancel.addEventListener('click', () => els.editor.close());

els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = els.fName.value.trim();
  if (!name) { els.fName.focus(); return; }
  if (editingId) {
    state.streaks = state.streaks.map((s) => (s.id === editingId ? { ...s, name, emoji: draft.emoji, color: draft.color } : s));
  } else {
    state.streaks.push(createStreak({ name, emoji: draft.emoji, color: draft.color, startDays: els.fStart.value }, localDateKey()));
  }
  persist();
  render();
  els.editor.close();
});

els.fDelete.addEventListener('click', () => {
  const s = state.streaks.find((x) => x.id === editingId);
  if (!s) return;
  if (!confirm(`Delete "${s.name}"? This cannot be undone.`)) return;
  state.streaks = state.streaks.filter((x) => x.id !== editingId);
  persist();
  render();
  els.editor.close();
});

// ---------- Menu: backup ----------

els.menuBtn.addEventListener('click', () => els.menu.showModal());
els.mClose.addEventListener('click', () => els.menu.close());
els.mExport.addEventListener('click', () => exportJson(state));
els.mImport.addEventListener('change', async () => {
  const file = els.mImport.files?.[0];
  if (!file) return;
  try {
    const imported = parseImport(await file.text());
    if (!confirm(`Replace your current ${state.streaks.length} streak(s) with ${imported.streaks.length} from the backup?`)) return;
    state = imported;
    persist();
    render();
    els.menu.close();
    showToast('Backup restored');
  } catch (err) {
    showToast(err.message || 'Import failed');
  } finally {
    els.mImport.value = '';
  }
});

// ---------- Misc ----------

let toastTimer;
function showToast(text) {
  els.toast.textContent = text;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2600);
}

els.add.addEventListener('click', () => openEditor());
els.list.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = btn.closest('.card')?.dataset.id;
  if (btn.dataset.action === 'checkin') doCheckIn(id);
  if (btn.dataset.action === 'edit') openEditor(id);
});

// Re-render at local midnight and whenever the app comes back to the foreground,
// so "Done today" flips to "+ Add today" as soon as a new local day starts.
function scheduleMidnight() {
  setTimeout(() => { render(); scheduleMidnight(); }, msUntilNextMidnight() + 1000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
window.addEventListener('focus', render);

buildChips();
render();
scheduleMidnight();
requestPersistence();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Debug hook for testing in the browser console: __streaks.setDays(id, n)
window.__streaks = {
  get state() { return state; },
  setDays(id, n) {
    const s = state.streaks.find((x) => x.id === id) || state.streaks[0];
    if (!s) return;
    s.count = n; s.best = Math.max(s.best, n);
    const d = new Date(); d.setDate(d.getDate() - 1); s.lastCheckIn = localDateKey(d);
    persist(); render();
  },
};
