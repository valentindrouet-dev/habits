'use strict';

/* ============================================================
   Mes Habitudes — logique de l'application
   Données en localStorage sous la clé "habits.v1" :
   {
     habits:    [{id, name, emoji, color, createdAt, categoryId, description}],
     checks:    {habitId: {"YYYY-MM-DD": 1}},
     categories:[{id, name, emoji}],
     settings:  {viewMode: 'grid'|'check'|'list', showDone: bool}
   }
   ============================================================ */

const STORE_KEY = 'habits.v1';
const APP_VERSION = '0.14';

/* Zoom : compact / normal / large. Une tuile plus large montre plus d'historique. */
const ZOOM_LEVELS = 3;
const ZOOM_WEEKS = {
  grid: [5, 7, 10],
  /* Semaines visibles dans la largeur d'une carte ; la frise défile au-delà.
     53 = l'année entière d'un coup d'œil. La demi-semaine des deux autres tailles
     laisse dépasser une colonne à gauche, signe que l'historique continue. */
  list: [53, 25.5, 16.5],
};
const ZOOM_DOTS = [7, 7, 14];
const ZOOM_NAMES = ['Compact', 'Normal', 'Large'];
const LIST_SPANS = ['Année entière', '6 mois', '4 mois'];
const GRID_COLS = [4, 3, 2];   /* habitudes par ligne, du plus dense au plus grand */

const PALETTE = [
  '#FF6B6B', '#FF9F43', '#FFD166', '#A3E635', '#4ADE80', '#2DD4BF',
  '#38BDF8', '#60A5FA', '#818CF8', '#A78BFA', '#E879F9', '#F472B6',
];

const EMOJIS = [
  '💪', '🏃', '🚴', '🏋️', '🧘', '🚶', '🏊', '⚽',
  '📚', '✍️', '🧠', '🎓', '💻', '🎨', '🎸', '🎹',
  '💧', '🥗', '🍎', '🥦', '🚭', '😴', '🦷', '🚿',
  '🧹', '🍳', '🌱', '🐕', '💊', '☀️', '🌙', '📵',
  '💼', '📝', '📈', '💰', '✉️', '📅', '🎯', '⏰',
  '🎬', '📺', '🎮', '🕹️', '♟️', '🎲', '🎧', '📸',
  '🙏', '❤️', '😊', '📞', '👥', '🍻', '✈️', '⭐',
];

const DAY_LETTERS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
const DAY_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const DAY_INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DOW_SIDE = ['', 'Mar', '', 'Jeu', '', 'Sam', ''];
const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_CAP = ['Jan', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.2-4.2L16.5 4.5a2.12 2.12 0 0 1 3 3L8.2 18.8 4 20z"/><path d="M14.5 6.5l3 3"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6.5 7l1 14h9l1-14"/><path d="M10 11v6M14 11v6"/></svg>',
  hash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 3.5 8 20.5M16 3.5l-2 17M4 9h17M3 15h17"/></svg>',
  percent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 5 5 19"/><circle cx="6.8" cy="6.8" r="2.6"/><circle cx="17.2" cy="17.2" r="2.6"/></svg>',
  trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l5-5 4 3 7-8"/><path d="M14.5 7H20v5.5"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="6" width="16" height="14" rx="4"/><path d="M4 11h16M9 3.5V7M15 3.5V7"/></svg>',
};

/* ---------- Dates (toujours en heure locale) ---------- */

function todayDate() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function keyOf(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function parseKey(k) {
  const p = k.split('-');
  return new Date(+p[0], +p[1] - 1, +p[2]);
}

function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function mondayOf(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

function daysBetween(a, b) {
  return Math.round((b - a) / 86400000);
}

function daysInMonth(y, m) {
  return new Date(y, m + 1, 0).getDate();
}

function fmtLongDate(d) {
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function fmtMonthYear(d) {
  return d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

/* ---------- Stockage ---------- */

function normalize(s) {
  const out = {
    habits: Array.isArray(s.habits) ? s.habits : [],
    checks: (s.checks && typeof s.checks === 'object') ? s.checks : {},
    categories: Array.isArray(s.categories) ? s.categories : [],
    settings: Object.assign({ viewMode: 'grid', showDone: true }, s.settings || {}),
  };
  out.settings.reminder = Object.assign({ enabled: false, time: '20:00' }, out.settings.reminder || {});
  out.settings.zoom = Object.assign({ grid: 1, check: 1, list: 1 }, out.settings.zoom || {});
  if (typeof out.settings.lastBackupAt !== 'string') out.settings.lastBackupAt = '';
  for (const m of ['grid', 'check', 'list']) {
    const z = out.settings.zoom[m];
    out.settings.zoom[m] = (z === 0 || z === 1 || z === 2) ? z : 1;
  }
  for (const h of out.habits) {
    if (h.categoryId === undefined) h.categoryId = null;
    if (typeof h.description !== 'string') h.description = '';
  }
  if (!['grid', 'check', 'list'].includes(out.settings.viewMode)) out.settings.viewMode = 'grid';
  return out;
}

/* Signale à l'interface qu'une écriture a échoué (quota plein, mode privé…).
   Une écriture ratée en silence, c'est de la donnée perdue sans le savoir. */
const health = { writeFailed: false, lastError: '', recovered: false, mirrorReady: false };

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
  } catch (e) {
    health.writeFailed = true;
    health.lastError = 'Stockage inaccessible';
    return normalize({});
  }
  if (!raw) return normalize({});

  try {
    const s = JSON.parse(raw);
    if (s && typeof s === 'object') return normalize(s);
    throw new Error('forme inattendue');
  } catch (e) {
    /* Données illisibles : on les met de côté AVANT toute écriture, sinon le
       premier save() les écraserait définitivement. La copie de secours
       (IndexedDB) prendra le relais au démarrage. */
    try {
      localStorage.setItem(STORE_KEY + '.corrompu.' + Date.now(), raw);
      localStorage.removeItem(STORE_KEY);
    } catch (e2) { /* rien de mieux à faire */ }
    health.lastError = 'Données illisibles, mises de côté';
    return normalize({});
  }
}

function save() {
  let json;
  try {
    json = JSON.stringify(state);
  } catch (e) {
    health.writeFailed = true;
    health.lastError = 'Données non sérialisables';
    return;
  }
  try {
    localStorage.setItem(STORE_KEY, json);
    if (health.writeFailed) {
      health.writeFailed = false;
      health.lastError = '';
      syncWriteWarning();
    }
  } catch (e) {
    health.writeFailed = true;
    health.lastError = (e && e.name === 'QuotaExceededError')
      ? 'Stockage plein'
      : 'Écriture refusée par le navigateur';
    syncWriteWarning();
  }
  mirrorSoon(json);
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ============================================================
   Copie de secours (IndexedDB)
   localStorage et IndexedDB sont deux stockages distincts : une copie
   dans le second permet de repartir si le premier est vidé ou corrompu.
   S'y ajoutent des instantanés quotidiens, qui protègent d'une mauvaise
   manipulation (suppression d'une habitude, import malheureux).
   ⚠ Les deux vivent sur l'appareil : seul l'export protège d'un
   « effacer les données du site », d'une perte ou d'un changement de
   téléphone.
   ============================================================ */

const IDB_NAME = 'habits-backup';
const IDB_STORE = 'copies';
const SNAPSHOT_KEEP = 30;

let idbPromise = null;

function openIdb() {
  if (idbPromise) return idbPromise;
  idbPromise = new Promise(resolve => {
    if (!('indexedDB' in window)) return resolve(null);
    let req;
    try { req = indexedDB.open(IDB_NAME, 1); } catch (e) { return resolve(null); }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
  return idbPromise;
}

function idbRun(mode, fn) {
  return openIdb().then(db => {
    if (!db) return null;
    return new Promise(resolve => {
      let tx;
      try { tx = db.transaction(IDB_STORE, mode); } catch (e) { return resolve(null); }
      const store = tx.objectStore(IDB_STORE);
      let out = null;
      try { out = fn(store); } catch (e) { return resolve(null); }
      /* out est une IDBRequest : on renvoie son résultat, jamais la requête
         elle-même (un objet toujours truthy fausserait les tests d'absence). */
      tx.oncomplete = () => resolve(out && typeof out === 'object' && 'result' in out ? out.result : null);
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    });
  }).catch(() => null);
}

function idbPut(record) {
  return idbRun('readwrite', store => store.put(record));
}

function idbGet(id) {
  return idbRun('readonly', store => store.get(id));
}

function idbAll() {
  return idbRun('readonly', store => store.getAll());
}

/* Écriture de la copie miroir, groupée pour ne pas écrire à chaque coche. */
let mirrorTimer = null;
let mirrorPending = null;

function mirrorSoon(json) {
  mirrorPending = json;
  clearTimeout(mirrorTimer);
  mirrorTimer = setTimeout(writeMirror, 800);
}

async function writeMirror() {
  const json = mirrorPending;
  if (!json) return;
  mirrorPending = null;
  const now = new Date();
  const ok = await idbPut({ id: 'live', json, savedAt: now.toISOString() });
  health.mirrorReady = ok !== null;

  /* un instantané par jour, pour pouvoir remonter le temps */
  const dayId = 'snap-' + keyOf(todayDate());
  const existing = await idbGet(dayId);
  if (!existing) {
    await idbPut({ id: dayId, json, savedAt: now.toISOString() });
    await pruneSnapshots();
  }
}

async function pruneSnapshots() {
  const all = await idbAll();
  if (!all) return;
  const snaps = all.filter(r => r.id.startsWith('snap-')).sort((a, b) => a.id.localeCompare(b.id));
  const excess = snaps.length - SNAPSHOT_KEEP;
  for (let i = 0; i < excess; i++) {
    await idbRun('readwrite', store => store.delete(snaps[i].id));
  }
}

function snapshotList() {
  return idbAll().then(all => {
    if (!all) return [];
    return all.filter(r => r.id.startsWith('snap-'))
      .sort((a, b) => b.id.localeCompare(a.id));
  });
}

/* Au démarrage : si localStorage est vide alors que la copie contient des
   habitudes, c'est que le navigateur a fait le ménage. On restaure. */
async function recoverIfEmpty() {
  if (state.habits.length) return false;
  const rec = await idbGet('live');
  if (!rec || !rec.json) return false;
  let parsed;
  try { parsed = JSON.parse(rec.json); } catch (e) { return false; }
  const next = normalize(parsed);
  if (!next.habits.length) return false;

  state.habits = next.habits;
  state.checks = next.checks;
  state.categories = next.categories;
  state.settings = next.settings;
  save();
  health.recovered = true;
  renderAll();
  return true;
}

/* Stockage « persistant » : demande au navigateur de ne pas évincer
   ces données quand l'espace disque se réduit. */
async function storagePersisted() {
  try {
    if (navigator.storage && navigator.storage.persisted) return await navigator.storage.persisted();
  } catch (e) { /* non pris en charge */ }
  return false;
}

async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
  } catch (e) { /* non pris en charge */ }
  return false;
}

const state = load();

/* ---------- Requêtes sur les données ---------- */

function isChecked(id, key) {
  return !!(state.checks[id] && state.checks[id][key]);
}

function setChecked(id, key, val) {
  const m = state.checks[id] || (state.checks[id] = {});
  if (val) m[key] = 1;
  else delete m[key];
  save();
}

function totalChecks(id) {
  return Object.keys(state.checks[id] || {}).length;
}

function countRange(id, fromKey, toKey) {
  const m = state.checks[id] || {};
  let n = 0;
  for (const k in m) if (k >= fromKey && k <= toKey) n++;
  return n;
}

/* Jours écoulés de la période, aujourd'hui inclus : 365 pour une année finie.
   Le même nombre pour toutes les habitudes, quelle que soit leur première coche. */
function elapsedDays(fromKey, toKey) {
  const t = keyOf(todayDate());
  const hi = toKey < t ? toKey : t;
  return fromKey > hi ? 0 : daysBetween(parseKey(fromKey), parseKey(hi)) + 1;
}

/* Coches par jour de la semaine (lundi = 0) et par mois, sur la période */
function checkCounts(id, fromKey, toKey) {
  const byDay = Array(7).fill(0), byMonth = Array(12).fill(0);
  let total = 0;
  for (const k in state.checks[id]) {
    if (k < fromKey || k > toKey) continue;
    const d = parseKey(k);
    byDay[(d.getDay() + 6) % 7]++;
    byMonth[d.getMonth()]++;
    total++;
  }
  return { byDay, byMonth, total };
}

/* Rang du ou des maximums. Rien en dessous de 3 coches, ou si plus de deux
   sont à égalité : ce ne serait pas une tendance. */
function peaks(counts) {
  const max = Math.max(...counts);
  const top = counts.map((n, i) => i).filter(i => counts[i] === max);
  return counts.reduce((a, b) => a + b, 0) < 3 || top.length > 2 ? [] : top;
}

function peakDayLabel(top) {
  if (top.length === 1) return DAY_NAMES[top[0]];
  return top.map(i => DAY_LETTERS[i]).join(' et ');
}

/* ---------- État de l'interface ---------- */

const now = todayDate();
const ui = {
  tab: 'home',
  catFilter: null,
  selectedDay: todayDate(),
  statsMode: 'month',
  statsMonth: new Date(now.getFullYear(), now.getMonth(), 1),
  statsYear: now.getFullYear(),
  detailId: null,
  detailMonth: new Date(now.getFullYear(), now.getMonth(), 1),
  listYear: now.getFullYear(),   /* année affichée dans la vue complète */
  timelineBack: null,       /* recul de ses frises, en part de leur largeur ; null = position de repos */
  editId: null,
  editEmoji: '⭐',
  editColor: PALETTE[4],
  editCat: null,
  catEditId: null,
  catEmoji: '🏷️',
  catFromEdit: false,
  sheetStack: [],
  lastRenderDay: keyOf(now),
};

/* ---------- Références DOM ---------- */

const $ = sel => document.querySelector(sel);
const els = {
  title: $('#title'),
  subtitle: $('#subtitle'),
  ring: $('#ring'),
  ringBar: $('#ring-bar'),
  ringLabel: $('#ring-label'),
  home: $('#view-home'),
  stats: $('#view-stats'),
  pill: $('#view-pill'),
  backdrop: $('#backdrop'),
  sheetEdit: $('#sheet-edit'),
  sheetCat: $('#sheet-cat'),
  sheetDetail: $('#sheet-detail'),
  detailBody: $('#detail-body'),
  editTitle: $('#edit-title'),
  editChip: $('#edit-chip'),
  editName: $('#edit-name'),
  editDesc: $('#edit-desc'),
  editCatRow: $('#edit-cat-row'),
  emojiGrid: $('#emoji-grid'),
  colorGrid: $('#color-grid'),
  editSave: $('#edit-save'),
  catTitle: $('#cat-title'),
  catChip: $('#cat-chip'),
  catName: $('#cat-name'),
  catEmojiGrid: $('#cat-emoji-grid'),
  catSave: $('#cat-save'),
  catList: $('#cat-list'),
  sheetSettings: $('#sheet-settings'),
  notifStatus: $('#notif-status'),
  reminderTime: $('#reminder-time'),
  reminderToggle: $('#reminder-toggle'),
  dataInfo: $('#data-info'),
  importText: $('#import-text'),
  importFile: $('#import-file'),
  updateBar: $('#update-bar'),
  versionBadge: $('#version-badge'),
  sizeLabel: $('#size-label'),
  notifHelp: $('#notif-help'),
  notifActions: $('#notif-actions'),
  settingsBtn: $('#settings-btn'),
  writeWarning: $('#write-warning'),
  writeWarningText: $('#write-warning-text'),
  safetyRows: $('#safety-rows'),
  persistBtn: $('#persist-btn'),
  snapshotList: $('#snapshot-list'),
  updateStatus: $('#update-status'),
  appVersion: $('#app-version'),
};

const SHEETS = { edit: 'sheetEdit', cat: 'sheetCat', detail: 'sheetDetail', settings: 'sheetSettings' };

function versionLabel() {
  return 'v' + APP_VERSION;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function hexAlpha(hex, a) {
  const n = Math.round(a * 255).toString(16).padStart(2, '0');
  return hex + n;
}

/* Habitudes visibles selon les filtres */

function catHabits() {
  return ui.catFilter === null
    ? state.habits
    : state.habits.filter(h => h.categoryId === ui.catFilter);
}

function visibleHabits(selKey) {
  let list = catHabits();
  if (!state.settings.showDone) {
    list = list.filter(h => !isChecked(h.id, selKey));
  }
  return list;
}

/* ---------- Rendu : en-tête ---------- */

function renderHeader() {
  const t = todayDate();
  if (ui.tab === 'home') {
    els.title.textContent = 'Habitudes';
    const selKey = keyOf(ui.selectedDay);
    const isToday = selKey === keyOf(t);
    const total = state.habits.length;
    const done = state.habits.filter(h => isChecked(h.id, selKey)).length;
    els.subtitle.textContent = (total > 0 && done === total)
      ? (isToday ? '🎉 Tout est coché aujourd\'hui !' : '🎉 Journée complète !')
      : fmtLongDate(ui.selectedDay);
    els.ring.hidden = total === 0;
    if (total > 0) {
      const C = 125.66;
      els.ringBar.style.strokeDashoffset = String(C * (1 - done / total));
      els.ringLabel.textContent = done + '/' + total;
      els.ring.classList.toggle('complete', done === total);
    }
  } else {
    els.title.textContent = 'Statistiques';
    els.subtitle.textContent = 'Vos progrès en un coup d\'œil';
    els.ring.hidden = true;
  }
}

/* ---------- Rangée de catégories ---------- */

function chipsHtml(opts) {
  const withExtras = !!(opts && opts.home);
  let chips =
    '<button class="fchip' + (ui.catFilter === null ? ' active' : '') + '" data-chip="">Toutes</button>' +
    state.categories.map(c =>
      '<button class="fchip' + (ui.catFilter === c.id ? ' active' : '') + '" data-chip="' + c.id + '">' +
        '<span class="e">' + c.emoji + '</span>' + escapeHtml(c.name) +
      '</button>'
    ).join('');
  if (withExtras) {
    chips += '<button class="fchip add-cat" data-add-cat aria-label="Nouvelle catégorie">' + ICON.plus + '</button>';
  }
  return (
    '<div class="chips-row">' +
      '<div class="chips-scroll">' + chips + '</div>' +
      (withExtras
        ? '<button class="fchip done-toggle' + (state.settings.showDone ? ' active' : '') + '" data-done-toggle>Fait</button>'
        : '') +
    '</div>'
  );
}

/* ---------- Cellules de grilles ---------- */

function cellHtml(h, k, tKey, selKey, cls) {
  let bg;
  if (k > tKey) bg = hexAlpha(h.color, 0.05);
  else if (isChecked(h.id, k)) bg = h.color;
  else bg = hexAlpha(h.color, 0.13);
  const mark = k === selKey ? ' today' : '';
  return '<i class="' + cls + mark + '" style="background:' + bg + '"></i>';
}

function zoomOf(mode) {
  return state.settings.zoom[mode !== undefined ? mode : state.settings.viewMode];
}

function weeksGridHtml(h, weeks, cls, selKey) {
  const t = todayDate();
  const tKey = keyOf(t);
  const start = addDays(mondayOf(t), -(weeks - 1) * 7);
  let html = '';
  for (let w = 0; w < weeks; w++) {
    for (let r = 0; r < 7; r++) {
      html += cellHtml(h, keyOf(addDays(start, w * 7 + r)), tKey, selKey, cls);
    }
  }
  return html;
}

/* ---------- Frise chronologique (fiche et vue complète) ----------

   Une colonne par semaine, du lundi au dimanche. Dans la vue complète, elle
   couvre une année civile, à choisir. Dans la fiche, elle est continue : au moins
   une année glissante, et jusqu'à la première coche.

   Dessinée en SVG : un tracé des jours vides, partagé par toutes les cartes, et
   un tracé des coches par habitude. Avec une case HTML par jour, une année pour
   29 habitudes demandait plus de 10 000 éléments, reconstruits à chaque coche. */

const YEAR_WEEKS = 53;
const MAX_WEEKS = YEAR_WEEKS * 10;    /* garde-fou : date aberrante dans un import */
const CELL = 20;                      /* unités du dessin : côté d'une case… */
const PITCH = 25;                     /* …et pas d'une case à la suivante */

function timelineWidth(weeks) {
  return weeks * PITCH - (PITCH - CELL);
}

function dayPath(i) {
  const x = Math.floor(i / 7) * PITCH;
  const y = (i % 7) * PITCH;
  return 'M' + (x + 6) + ' ' + y + 'h8q6 0 6 6v8q0 6-6 6h-8q-6 0-6-6v-8q0-6 6-6z';
}

function firstCheck(habits) {
  let first = null;
  for (const h of habits) {
    for (const k in state.checks[h.id]) if (first === null || k < first) first = k;
  }
  return first;
}

/* Années à proposer : de la première coche à aujourd'hui, sans trou. */
function checkedYears() {
  const last = todayDate().getFullYear();
  const first = parseInt(firstCheck(state.habits), 10);
  const years = [];
  for (let y = Math.max(first || last, last - MAX_WEEKS / YEAR_WEEKS); y <= last; y++) years.push(y);
  return years.length ? years : [last];
}

/* Tout l'historique de ces habitudes, une année glissante au minimum. */
function historyRange(habits) {
  const lastMonday = mondayOf(todayDate());
  const first = firstCheck(habits);
  let weeks = YEAR_WEEKS;
  if (first !== null) {
    const d = parseKey(first);
    const from = mondayOf(new Date(d.getFullYear(), d.getMonth(), 1));
    const span = daysBetween(from, lastMonday) / 7 + 1;
    if (span > weeks) weeks = Math.min(span, MAX_WEEKS);
  }

  return timelineRange(addDays(lastMonday, -(weeks - 1) * 7), weeks);
}

/* Du 1er janvier au 31 décembre ; les jours voisins de la 1re et de la dernière
   semaine ne sont pas dessinés. */
function yearRange(year) {
  const start = mondayOf(new Date(year, 0, 1));
  const weeks = daysBetween(start, mondayOf(new Date(year, 11, 31))) / 7 + 1;
  return timelineRange(start, weeks, year);
}

/* Place de chaque jour dans le dessin, éventuellement limité à une année. */
function timelineRange(start, weeks, year) {
  const todayKey = keyOf(todayDate());
  const at = {};                      /* "AAAA-MM-JJ" → rang du jour dans la frise */
  const months = [];
  let past = '', ahead = '';
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i);
    if (year !== undefined && d.getFullYear() !== year) continue;
    const k = keyOf(d);
    at[k] = i;
    if (k <= todayKey) past += dayPath(i);
    else ahead += dayPath(i);
    if (d.getDate() === 1) months.push({ col: Math.floor(i / 7), month: d.getMonth(), year: d.getFullYear() });
  }
  return { weeks, at, months, past, ahead };
}

/* Tracés communs aux cartes, à placer une fois avant elles (option shared). */
function timelineDefsHtml(range) {
  return (
    '<svg class="tl-defs" aria-hidden="true"><defs>' +
      '<path id="tl-past" d="' + range.past + '"/>' +
      '<path id="tl-ahead" d="' + range.ahead + '"/>' +
    '</defs></svg>'
  );
}

/* Chaque mois est écrit au-dessus de la semaine de son 1er jour, dans la place
   libre jusqu'au suivant : janvier porte l'année si elle tient, et un mois qui
   commence n'apparaît qu'une fois assez large pour son nom. */
function timelineMonthsHtml(range, charsPerWeek) {
  const end = timelineWidth(range.weeks) / PITCH;     /* pas d'espace après la dernière semaine */
  return range.months.map((m, i) => {
    const next = range.months[i + 1];
    const room = ((next ? next.col : end) - m.col) * charsPerWeek;
    let text = MONTH_CAP[m.month];
    if (charsPerWeek < 2) text = text.replace('.', '');
    if (m.month === 0 && text.length + 5 <= room) text += ' ' + m.year;
    if (text.length > room) return '';
    const left = (m.col * PITCH / timelineWidth(range.weeks) * 100).toFixed(3);
    return '<span' + (m.month === 0 ? ' class="jan"' : '') + ' style="left:' + left + '%">' + text + '</span>';
  }).join('');
}

/* opts : selKey (jour entouré), width (largeur CSS de toute la frise),
   charsPerWeek (caractères tenant au-dessus d'une semaine), shared */
function timelineHtml(h, range, opts) {
  let done = '';
  for (const k in state.checks[h.id]) {
    if (range.at[k] !== undefined) done += dayPath(range.at[k]);
  }
  const shape = (id, d) => (opts.shared ? '<use href="#' + id + '"' : '<path d="' + d + '"');
  const sel = range.at[opts.selKey];
  return (
    '<div class="tl-scroll">' +
      '<div class="tl" style="width:' + opts.width + '">' +
        '<div class="tl-months">' + timelineMonthsHtml(range, opts.charsPerWeek) + '</div>' +
        '<svg viewBox="0 0 ' + timelineWidth(range.weeks) + ' ' + timelineWidth(7) + '" fill="' + h.color + '" aria-hidden="true">' +
          shape('tl-past', range.past) + ' fill-opacity="0.13"/>' +
          shape('tl-ahead', range.ahead) + ' fill-opacity="0.05"/>' +
          '<path class="tl-done" d="' + done + '"/>' +
          (sel === undefined ? '' :
            '<rect class="tl-sel" x="' + (Math.floor(sel / 7) * PITCH + 1.5) + '" y="' + ((sel % 7) * PITCH + 1.5) +
            '" width="17" height="17" rx="4.5"/>') +
        '</svg>' +
      '</div>' +
    '</div>'
  );
}

/* Dans la vue complète, toutes les cartes partagent la même période : en faire
   défiler une entraîne les autres. La position est retenue par rapport au présent,
   pour survivre à un nouveau rendu (cocher un jour ne doit pas ramener à
   aujourd'hui) comme à un changement de taille. */
let timelineX = 0;
let timelineRest = 1;       /* bord droit au repos, en part de la largeur : aujourd'hui, ou fin d'année */

function placeTimelines() {
  const all = els.home.querySelectorAll('.tl-scroll');
  if (!all.length || !all[0].clientWidth) return;     /* onglet masqué : setTab s'en charge */
  const { scrollWidth, clientWidth } = all[0];
  const right = ui.timelineBack === null ? timelineRest : 1 - ui.timelineBack;
  timelineX = Math.max(0, right * scrollWidth - clientWidth);
  for (const el of all) el.scrollLeft = timelineX;
}

els.home.addEventListener('scroll', e => {
  const el = e.target;
  if (!el.classList || !el.classList.contains('tl-scroll')) return;
  const max = el.scrollWidth - el.clientWidth;
  const x = Math.max(0, Math.min(max, el.scrollLeft));   /* iOS sort des bornes en rebondissant */
  if (Math.abs(x - timelineX) < 1) return;               /* écho d'une carte entraînée */
  timelineX = x;
  ui.timelineBack = (max - x) / el.scrollWidth;
  for (const other of els.home.querySelectorAll('.tl-scroll')) {
    if (other !== el) other.scrollLeft = x;
  }
}, { capture: true, passive: true });

window.addEventListener('resize', placeTimelines);

/* ---------- Rendu : accueil ---------- */

function checkBtnHtml(h, done, cls) {
  return (
    '<button class="' + cls + (done ? ' done' : '') + '" data-check="' + h.id + '"' +
    ' style="background:' + (done ? h.color : hexAlpha(h.color, 0.15)) + '"' +
    ' aria-label="Cocher ' + escapeHtml(h.name) + '">' +
    (done ? h.emoji : ICON.check) +
    '</button>'
  );
}

function habitSubline(h) {
  return totalChecks(h.id) + ' fois au total';
}

function tileHtml(h, selKey, sub, weeks) {
  return (
    '<article class="tile" data-card="' + h.id + '">' +
      '<div class="tile-top">' +
        checkBtnHtml(h, isChecked(h.id, selKey), 'tile-check') +
        '<div class="tile-info">' +
          '<h3>' + escapeHtml(h.name) + '</h3>' +
          '<p>' + sub + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="dow-head">' + DAY_INITIALS.map(l => '<span>' + l + '</span>').join('') + '</div>' +
      '<div class="mini-grid" style="--weeks:' + weeks + '">' +
        weeksGridHtml(h, weeks, 'c', selKey) +
      '</div>' +
    '</article>'
  );
}

function checkRowHtml(h, selKey, nDots) {
  const anchor = parseKey(selKey);
  let dots = '';
  for (let i = nDots - 1; i >= 0; i--) {
    const k = keyOf(addDays(anchor, -i));
    dots += '<i style="background:' + (isChecked(h.id, k) ? h.color : hexAlpha(h.color, 0.15)) + '"></i>';
  }
  return (
    '<article class="crow" data-card="' + h.id + '">' +
      checkBtnHtml(h, isChecked(h.id, selKey), 'tile-check') +
      '<div class="crow-info">' +
        '<h3>' + escapeHtml(h.name) + '</h3>' +
        '<p>' + habitSubline(h) + '</p>' +
      '</div>' +
      '<div class="week-dots">' + dots + '</div>' +
    '</article>'
  );
}

/* Le total n'est ajouté que s'il dit autre chose que le compte de l'année. */
function yearSubline(h, year) {
  const total = totalChecks(h.id);
  const n = countRange(h.id, year + '-01-01', year + '-12-31');
  return n + ' fois en ' + year + (total === n ? '' : ' · ' + total + ' au total');
}

function yearTabsHtml() {
  const years = checkedYears();
  if (years.length < 2) return '';
  return '<div class="segmented years">' + years.map(y =>
    '<button data-list-year="' + y + '" class="' + (y === ui.listYear ? 'active' : '') + '">' + y + '</button>'
  ).join('') + '</div>';
}

function setListYear(year) {
  if (year === ui.listYear) return;
  ui.listYear = year;
  ui.timelineBack = null;
}

function cardHtml(h, selKey, range, visibleWeeks) {
  return (
    '<article class="card" data-card="' + h.id + '">' +
      '<div class="card-top">' +
        '<div class="chip" style="background:' + hexAlpha(h.color, 0.16) + '">' + h.emoji + '</div>' +
        '<div class="card-info">' +
          '<h3>' + escapeHtml(h.name) + '</h3>' +
          '<p>' + yearSubline(h, ui.listYear) + '</p>' +
        '</div>' +
        checkBtnHtml(h, isChecked(h.id, selKey), 'check') +
      '</div>' +
      timelineHtml(h, range, {
        selKey,
        shared: true,
        width: (timelineWidth(range.weeks) / timelineWidth(visibleWeeks) * 100).toFixed(3) + '%',
        charsPerWeek: 56 / visibleWeeks,   /* sur un écran de 360 px, une carte tient 56 caractères de large */
      }) +
    '</article>'
  );
}

function dayNavHtml() {
  const t = todayDate();
  const sel = ui.selectedDay;
  const isToday = keyOf(sel) === keyOf(t);
  const back = daysBetween(sel, t);
  let label;
  if (isToday) label = "Aujourd'hui";
  else if (back === 1) label = 'Hier';
  else label = sel.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  return (
    '<div class="day-nav">' +
      '<button class="icon-btn" data-day-nav="-1" aria-label="Jour précédent">' + ICON.left + '</button>' +
      '<button class="day-chip' + (isToday ? '' : ' past') + '" data-day-reset>' +
        ICON.calendar + label +
        (isToday ? '' : '<span class="back-hint">· il y a ' + back + ' j</span>') +
      '</button>' +
      '<button class="icon-btn" data-day-nav="1" aria-label="Jour suivant"' + (isToday ? ' disabled' : '') + '>' + ICON.right + '</button>' +
    '</div>'
  );
}

function renderHome(animateId) {
  if (!state.habits.length) {
    els.home.innerHTML =
      '<div class="empty fade-in">' +
        '<div class="empty-icon">🌱</div>' +
        '<h3>Aucune habitude pour l\'instant</h3>' +
        '<p>Appuyez sur le bouton + en haut pour créer votre première habitude.</p>' +
      '</div>';
    syncPill();
    return;
  }

  const selKey = keyOf(ui.selectedDay);
  const list = visibleHabits(selKey);
  let content;
  if (!list.length) {
    content =
      '<div class="empty small">' +
        '<div class="empty-icon">' + (state.settings.showDone ? '🗂️' : '🎉') + '</div>' +
        '<h3>' + (state.settings.showDone ? 'Rien dans cette catégorie' : 'Tout est fait ici !') + '</h3>' +
        '<p>' + (state.settings.showDone
          ? 'Ajoutez une habitude ou choisissez une autre catégorie.'
          : 'Les habitudes cochées sont masquées. Réactivez « Fait » pour les voir.') + '</p>' +
      '</div>';
  } else {
    const mode = state.settings.viewMode;
    const z = zoomOf(mode);
    if (mode === 'grid') {
      const weeks = ZOOM_WEEKS.grid[z];
      /* en grand, la tuile a la place d'afficher le total plutôt que le mois */
      const sub = h => (z === 2 ? habitSubline(h) : ui.selectedDay.toLocaleDateString('fr-FR', { month: 'long' }));
      content = '<div class="tile-grid z' + z + '" data-sortable>' +
        list.map(h => tileHtml(h, selKey, sub(h), weeks)).join('') + '</div>';
    } else if (mode === 'check') {
      content = '<div class="check-list z' + z + '" data-sortable>' +
        list.map(h => checkRowHtml(h, selKey, ZOOM_DOTS[z])).join('') + '</div>';
    } else {
      const range = yearRange(ui.listYear);
      const today = range.at[keyOf(todayDate())];
      timelineRest = today === undefined ? 1 : timelineWidth(Math.floor(today / 7) + 1) / timelineWidth(range.weeks);
      content = yearTabsHtml() + timelineDefsHtml(range) + '<div class="card-list z' + z + '" data-sortable>' +
        list.map(h => cardHtml(h, selKey, range, z === 0 ? range.weeks : ZOOM_WEEKS.list[z])).join('') + '</div>';
    }
  }

  els.home.innerHTML = chipsHtml({ home: true }) + dayNavHtml() + content;
  placeTimelines();
  syncPill();

  if (animateId) {
    const btn = els.home.querySelector('[data-check="' + animateId + '"]');
    if (btn) btn.classList.add('pop');
  }
}

function sizeLabelFor(mode, z) {
  return mode === 'grid' ? String(GRID_COLS[z]) : ['S', 'M', 'L'][z];
}

function zoomName(mode, z) {
  if (mode === 'grid') return GRID_COLS[z] + ' par ligne';
  return (mode === 'list' ? LIST_SPANS : ZOOM_NAMES)[z];
}

function syncPill() {
  els.pill.hidden = ui.tab !== 'home' || !state.habits.length;
  const mode = state.settings.viewMode;
  const z = zoomOf(mode);
  els.sizeLabel.textContent = sizeLabelFor(mode, z);
  els.pill.querySelector('#size-btn').setAttribute(
    'aria-label', 'Taille : ' + zoomName(mode, z) + ' — appuyez pour changer');
  for (const b of els.pill.querySelectorAll('[data-view]')) {
    const active = b.dataset.view === state.settings.viewMode;
    b.classList.toggle('active', active);
    let lvl = b.querySelector('.lvl');
    if (!lvl) {
      lvl = document.createElement('span');
      lvl.className = 'lvl';
      lvl.innerHTML = '<i></i><i></i><i></i>';
      b.appendChild(lvl);
    }
    const z = zoomOf(b.dataset.view);
    [...lvl.children].forEach((dot, i) => dot.classList.toggle('on', i <= z));
    b.setAttribute('aria-label', (active ? 'Taille : ' + zoomName(mode, z) + ' — appuyez pour changer' : b.dataset.view));
  }
}

/* Bulle éphémère annonçant le niveau de zoom */
let zoomToast, zoomToastTimer;

function showZoomToast() {
  if (!zoomToast) {
    zoomToast = document.createElement('div');
    zoomToast.id = 'zoom-toast';
    document.body.appendChild(zoomToast);
  }
  zoomToast.textContent = zoomName(state.settings.viewMode, zoomOf());
  zoomToast.classList.add('show');
  clearTimeout(zoomToastTimer);
  zoomToastTimer = setTimeout(() => zoomToast.classList.remove('show'), 900);
}

function setZoom(level, opts) {
  const mode = state.settings.viewMode;
  const z = Math.max(0, Math.min(ZOOM_LEVELS - 1, level));
  if (z === state.settings.zoom[mode]) return false;
  state.settings.zoom[mode] = z;
  save();
  renderHome();
  if (!opts || opts.toast !== false) showZoomToast();
  return true;
}

function cycleZoom() {
  const mode = state.settings.viewMode;
  setZoom((state.settings.zoom[mode] + 1) % ZOOM_LEVELS);
}

/* ---------- Rendu : statistiques ---------- */

function statPairHtml(a, b) {
  return (
    '<div class="stat-tiles">' +
      '<div class="stat-tile"><div class="badge">' + a.icon + '</div><b>' + a.value + '</b><span>' + a.label + '</span></div>' +
      '<div class="stat-tile"><div class="badge">' + b.icon + '</div><b>' + b.value + '</b><span>' + b.label + '</span></div>' +
    '</div>'
  );
}

function yearHeatHtml(habits, y) {
  const t = todayDate();
  const tKey = keyOf(t);
  const start = mondayOf(new Date(y, 0, 1));
  const end = new Date(y, 11, 31);
  const weeks = Math.ceil((daysBetween(start, end) + 1) / 7);
  let labels = '';
  for (let m = 0; m < 12; m++) {
    const col = Math.floor(daysBetween(start, new Date(y, m, 1)) / 7);
    labels += '<span style="left:' + (col * 14) + 'px">' + MONTH_CAP[m] + '</span>';
  }
  let cells = '';
  for (let w = 0; w < weeks; w++) {
    for (let r = 0; r < 7; r++) {
      const d = addDays(start, w * 7 + r);
      const k = keyOf(d);
      let bg = 'transparent';
      if (d.getFullYear() === y) {
        if (k > tKey) bg = 'rgba(255,255,255,0.025)';
        else {
          const done = habits.filter(h => isChecked(h.id, k)).length;
          const f = habits.length ? done / habits.length : 0;
          bg = f > 0 ? 'rgba(139,92,246,' + (0.14 + 0.72 * f).toFixed(2) + ')' : 'rgba(255,255,255,0.05)';
        }
      }
      cells += '<i class="c' + (k === tKey ? ' today' : '') + '" style="background:' + bg + '"></i>';
    }
  }
  return (
    '<div class="stats-card">' +
      '<div class="ygrid-wrap" id="ygrid-scroll">' +
        '<div class="ylabels" style="width:' + (weeks * 14) + 'px">' + labels + '</div>' +
        '<div class="ygrid">' + cells + '</div>' +
      '</div>' +
    '</div>'
  );
}

function monthHeatHtml(habits, month) {
  const tKey = keyOf(todayDate());
  const lead = (month.getDay() + 6) % 7;
  let cells = '';
  for (let i = 0; i < CAL_CELLS; i++) {
    const d = addDays(month, i - lead);
    const k = keyOf(d);
    const cls = ['hc'];
    let style = '';
    if (d.getMonth() !== month.getMonth()) {
      cls.push('out');
    } else if (k > tKey) {
      cls.push('future');
    } else {
      const done = habits.filter(h => isChecked(h.id, k)).length;
      const f = habits.length ? done / habits.length : 0;
      if (f > 0) {
        cls.push('lit');
        style = ' style="background:rgba(139,92,246,' + (0.16 + 0.62 * f).toFixed(2) + ')"';
      }
      if (k === tKey) cls.push('today');
    }
    cells += '<div class="' + cls.join(' ') + '"' + style + '>' + d.getDate() + '</div>';
  }
  return '<div class="heat">' + cells + '</div>';
}

function fmtDecimal(n) {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
}

function monthName(i) {
  return new Date(2026, i, 1).toLocaleDateString('fr-FR', { month: 'long' });
}

/* Fréquence dans l'unité qui parle : à la semaine, sinon au mois */
function rhythm(perDay) {
  if (perDay * 7 >= 1) return fmtDecimal(perDay * 7) + ' fois par semaine';
  const perMonth = perDay * 365 / 12;
  return perMonth >= 1 ? fmtDecimal(perMonth) + ' fois par mois' : 'moins d\'une fois par mois';
}

/* Ce qui caractérise l'habitude sur la période, en une ligne */
function habitNote(h, counts, period) {
  const days = elapsedDays(period.fromKey, period.toKey);
  if (ui.statsMode === 'year') {
    const notes = [];
    if (counts.total && days >= 14) notes.push(rhythm(counts.total / days));
    const top = peaks(counts.byMonth);
    if (top.length === 1) notes.push('surtout en ' + monthName(top[0]) + ' (' + counts.byMonth[top[0]] + ')');
    return notes.join(' · ');
  }
  if (period.canNext) {             /* mois terminé : comparable au précédent */
    const before = addMonths(ui.statsMonth, -1);
    const diff = counts.total - countRange(h.id, keyOf(before), keyOf(addDays(ui.statsMonth, -1)));
    const name = monthName(before.getMonth());
    if (!diff) return counts.total ? 'autant qu\'en ' + name : '';
    return Math.abs(diff) + (diff > 0 ? ' de plus' : ' de moins') + ' qu\'en ' + name;
  }
  return '';
}

/* Habitudes × jours de la semaine. L'intensité se lit ligne par ligne : chaque
   habitude est comparée à elle-même, le jour le plus fréquent en couleur pleine. */
function weekdayHtml(habits, all) {
  const row = (label, color, byDay, id) => {
    const max = Math.max(...byDay), top = peaks(byDay);
    return (
      '<div class="wd-row' + (id ? '' : ' wd-all') + '"' + (id ? ' data-card="' + id + '"' : '') + '>' +
        '<span class="wd-name">' + label + '</span>' +
        byDay.map((n, i) => {
          const best = top.includes(i);
          const bg = best ? color : hexAlpha(color, n ? 0.08 + 0.34 * n / max : 0.05);
          return '<i class="' + (best ? 'best' : '') + '" style="background:' + bg + '">' + (n || '') + '</i>';
        }).join('') +
      '</div>'
    );
  };
  const rows = habits.map((h, i) => [h, all[i]]).filter(([, c]) => c.total);
  if (!rows.length) return '';
  const sum = DAY_NAMES.map((_, d) => rows.reduce((n, [, c]) => n + c.byDay[d], 0));
  return (
    '<div class="stats-card">' +
      '<div class="stats-card-title"><h3>Jours de la semaine</h3><div class="badge">' + ICON.calendar + '</div></div>' +
      '<div class="wd-row wd-head"><span></span>' + DAY_INITIALS.map(l => '<b>' + l + '</b>').join('') + '</div>' +
      (rows.length > 1 ? row('Toutes', '#8B5CF6', sum) : '') +
      rows.map(([h, c]) => row(h.emoji + ' ' + escapeHtml(h.name), h.color, c.byDay, h.id)).join('') +
    '</div>'
  );
}

function habitRowsHtml(habits, all, period) {
  if (!habits.length) return '';
  const days = elapsedDays(period.fromKey, period.toKey);
  return (
    '<div class="stats-card">' +
      '<div class="stats-card-title"><h3>Par habitude</h3></div>' +
      habits.map((h, i) => {
        const done = all[i].total;
        const pct = days ? Math.round((done / days) * 100) : 0;
        const note = habitNote(h, all[i], period);
        return (
          '<div class="hstat" data-card="' + h.id + '">' +
            '<div class="chip sm" style="background:' + hexAlpha(h.color, 0.16) + '">' + h.emoji + '</div>' +
            '<div class="hstat-main">' +
              '<div class="hstat-top">' +
                '<span class="name">' + escapeHtml(h.name) + '</span>' +
                '<span class="val">' + done + '/' + days + ' · ' + pct + '%</span>' +
              '</div>' +
              '<div class="hbar"><i style="width:' + pct + '%;background:' + h.color + '"></i></div>' +
              (note ? '<p class="hnote">' + note + '</p>' : '') +
            '</div>' +
          '</div>'
        );
      }).join('') +
    '</div>'
  );
}

let statsPager = null;

/* Décale la période des stats, sans dépasser le mois / l'année en cours. */
function shiftStatsPeriod(dir) {
  if (ui.statsMode === 'month') return statsPager.shift(dir);
  const next = ui.statsYear + dir;
  if (next > todayDate().getFullYear()) return false;
  ui.statsYear = next;
  renderStats();
  return true;
}

/* Bornes et intitulé de la période affichée */
function statsPeriod() {
  const t = todayDate();
  if (ui.statsMode === 'month') {
    const y = ui.statsMonth.getFullYear();
    const m = ui.statsMonth.getMonth();
    return {
      fromKey: keyOf(ui.statsMonth),
      toKey: keyOf(new Date(y, m, daysInMonth(y, m))),
      label: fmtMonthYear(ui.statsMonth),
      canNext: !isLastMonth(ui.statsMonth),
    };
  }
  return {
    fromKey: ui.statsYear + '-01-01',
    toKey: ui.statsYear + '-12-31',
    label: String(ui.statsYear),
    canNext: ui.statsYear < t.getFullYear(),
  };
}

/* Les parties chiffrées des statistiques, recalculées à chaque période */
function statsParts(habits, period) {
  const all = habits.map(h => checkCounts(h.id, period.fromKey, period.toKey));
  const days = elapsedDays(period.fromKey, period.toKey);
  const sum = (key, n) => Array.from({ length: n }, (_, i) => all.reduce((t, c) => t + c[key][i], 0));
  const done = all.reduce((t, c) => t + c.total, 0);
  const rate = days && habits.length ? done / (days * habits.length) : 0;
  const words = text => '<span class="word">' + (text || '—') + '</span>';
  const month = peaks(sum('byMonth', 12));
  return {
    count: statPairHtml(
      { icon: ICON.hash, value: done, label: 'Réalisations' },
      { icon: ICON.percent, value: Math.round(rate * 100), label: 'Taux de réussite' }
    ),
    extra: statPairHtml(
      { icon: ICON.calendar, value: words(peakDayLabel(peaks(sum('byDay', 7)))), label: 'Jour le plus actif' },
      ui.statsMode === 'year'
        ? { icon: ICON.trend, value: words(month.map(monthName).join(' et ')), label: 'Mois le plus actif' }
        : { icon: ICON.trend, value: days ? fmtDecimal(done / days) : 0, label: 'Habitudes par jour' }
    ),
    rows: weekdayHtml(habits, all) + habitRowsHtml(habits, all, period),
  };
}

/* Après un balayage : l'intitulé suit aussitôt, les chiffres une fois la bande
   posée, pour ne pas ralentir le glissement. Le carrousel n'est pas reconstruit. */
let statsRefresh = null;

function onStatsMonth(month) {
  ui.statsMonth = month;
  const period = statsPeriod();
  els.stats.querySelector('.period-label').textContent = period.label;
  els.stats.querySelector('[data-period="1"]').disabled = !period.canNext;
  clearTimeout(statsRefresh);
  statsRefresh = setTimeout(() => {
    if (ui.statsMode !== 'month' || !$('#stats-count')) return;
    const parts = statsParts(catHabits(), statsPeriod());
    for (const name in parts) $('#stats-' + name).innerHTML = parts[name];
  }, 340);
}

function renderStats() {
  if (ui.tab !== 'stats') return;       /* setTab la dessine à l'ouverture */
  if (!state.habits.length) {
    els.stats.innerHTML =
      '<div class="empty fade-in">' +
        '<div class="empty-icon">📊</div>' +
        '<h3>Pas encore de données</h3>' +
        '<p>Créez des habitudes et cochez-les pour voir vos statistiques ici.</p>' +
      '</div>';
    return;
  }

  const t = todayDate();
  const habits = catHabits();
  const isMonth = ui.statsMode === 'month';

  const period = statsPeriod();
  const parts = statsParts(habits, period);
  const part = name => '<div id="stats-' + name + '">' + parts[name] + '</div>';

  els.stats.innerHTML =
    chipsHtml({ home: false }) +
    '<div class="segmented">' +
      '<button data-mode="month" class="' + (isMonth ? 'active' : '') + '">Mois</button>' +
      '<button data-mode="year" class="' + (!isMonth ? 'active' : '') + '">Année</button>' +
    '</div>' +
    '<div class="period-nav">' +
      '<button class="icon-btn" data-period="-1" aria-label="Période précédente">' + ICON.left + '</button>' +
      '<span class="period-label">' + period.label + '</span>' +
      '<button class="icon-btn" data-period="1" aria-label="Période suivante"' + (period.canNext ? '' : ' disabled') + '>' + ICON.right + '</button>' +
    '</div>' +
    (isMonth
      ? part('count') +
        '<div class="stats-card">' +
          '<div class="heat-head">' + DAY_LETTERS.map(l => '<span>' + l.replace('.', '') + '</span>').join('') + '</div>' +
          '<div id="heat-pager" class="pager"></div>' +
        '</div>' +
        part('extra')
      : yearHeatHtml(habits, ui.statsYear) +
        part('count') +
        '<div class="stats-card">' +
          '<div class="stats-card-title"><h3>Réalisations / Mois</h3><div class="badge">' + ICON.trend + '</div></div>' +
          '<div class="chart-wrap" id="area-chart"></div>' +
          '<div class="chart-labels">' + MONTH_LETTERS.map((l, m) =>
            '<em class="' + (ui.statsYear === t.getFullYear() && m === t.getMonth() ? 'now' : '') + '">' + l + '</em>'
          ).join('') + '</div>' +
        '</div>' +
        part('extra')) +
    part('rows');

  if (isMonth) {
    statsPager = createPager($('#heat-pager'), {
      month: ui.statsMonth,
      html: month => monthHeatHtml(habits, month),
      onChange: onStatsMonth,
    });
  } else {
    buildAreaChart(habits, ui.statsYear);
    const scroller = $('#ygrid-scroll');
    if (scroller && ui.statsYear === t.getFullYear()) {
      const start = mondayOf(new Date(ui.statsYear, 0, 1));
      const col = Math.floor(daysBetween(start, mondayOf(t)) / 7);
      scroller.scrollLeft = Math.max(0, (col + 1) * 14 - scroller.clientWidth + 4);
    }
  }
}

function buildAreaChart(habits, y) {
  const wrap = $('#area-chart');
  if (!wrap) return;
  const W = wrap.clientWidth;
  if (!W) return;
  const H = 150, padY = 14;

  const counts = [];
  for (let m = 0; m < 12; m++) {
    const from = keyOf(new Date(y, m, 1));
    const to = keyOf(new Date(y, m, daysInMonth(y, m)));
    let n = 0;
    for (const h of habits) n += countRange(h.id, from, to);
    counts.push(n);
  }
  const max = Math.max(1, ...counts);
  const pts = counts.map((n, m) => [
    (W * (m + 0.5)) / 12,
    H - padY - ((H - 2 * padY) * n) / max,
  ]);

  let line = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const dx = (x2 - x1) * 0.45;
    line += 'C' + (x1 + dx).toFixed(1) + ' ' + y1.toFixed(1) + ',' + (x2 - dx).toFixed(1) + ' ' + y2.toFixed(1) + ',' + x2.toFixed(1) + ' ' + y2.toFixed(1);
  }
  const area = line + 'L' + pts[11][0].toFixed(1) + ' ' + H + 'L' + pts[0][0].toFixed(1) + ' ' + H + 'Z';

  wrap.innerHTML =
    '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
      '<defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="rgba(139,92,246,0.4)"/>' +
        '<stop offset="1" stop-color="rgba(139,92,246,0)"/>' +
      '</linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#ag)"/>' +
      '<path d="' + line + '" fill="none" stroke="#A78BFA" stroke-width="2.5" stroke-linecap="round"/>' +
      pts.map(p => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#C4B5FD"/>').join('') +
    '</svg>';
}

/* ---------- Rendu : feuille détail ---------- */

function detailGridHtml(h) {
  const range = historyRange([h]);
  return (
    '<div class="dgrid-row">' +
      '<div class="dow-col">' + DOW_SIDE.map(l => '<span>' + l + '</span>').join('') + '</div>' +
      timelineHtml(h, range, {
        selKey: keyOf(todayDate()),
        width: (range.weeks * 15 - 3) + 'px',     /* cases de 12 px, comme les lignes de .dow-col */
        charsPerWeek: 2.5,
      }) +
    '</div>'
  );
}

function calendarMonthHtml(h, month) {
  const tKey = keyOf(todayDate());
  const lead = (month.getDay() + 6) % 7;
  let cells = '';
  for (let i = 0; i < CAL_CELLS; i++) {
    const d = addDays(month, i - lead);
    const k = keyOf(d);
    const inMonth = d.getMonth() === month.getMonth();
    const done = inMonth && isChecked(h.id, k);
    const cls = ['day'];
    let style = '';
    if (!inMonth) cls.push('out');
    else if (k > tKey) cls.push('future');
    else {
      if (done) style = ' style="background:' + hexAlpha(h.color, 0.16) + '"';
      if (k === tKey) cls.push('now');
    }
    const tappable = inMonth && k <= tKey;
    cells +=
      '<div class="' + cls.join(' ') + '"' + style + (tappable ? ' data-day="' + k + '"' : '') + '>' +
        d.getDate() +
        '<span class="dot"' + (done ? ' style="background:' + h.color + '"' : '') + '></span>' +
      '</div>';
  }
  return '<div class="cal">' + cells + '</div>';
}

function calendarHtml() {
  return (
    '<div class="cal-head">' + DAY_LETTERS.map(l => '<span>' + l + '</span>').join('') + '</div>' +
    '<div id="cal-pager" class="pager"></div>' +
    '<div class="cal-nav">' +
      '<div class="dchip">' + ICON.calendar + '<span id="cal-month">' + fmtMonthYear(ui.detailMonth) + '</span></div>' +
      '<div class="spacer"></div>' +
      '<button class="icon-btn" data-cal-nav="-1" aria-label="Mois précédent">' + ICON.left + '</button>' +
      '<button class="icon-btn" data-cal-nav="1" aria-label="Mois suivant"' + (isLastMonth(ui.detailMonth) ? ' disabled' : '') + '>' + ICON.right + '</button>' +
    '</div>'
  );
}

let detailPager = null;

function onDetailMonth(month) {
  ui.detailMonth = month;
  $('#cal-month').textContent = fmtMonthYear(month);
  els.detailBody.querySelector('[data-cal-nav="1"]').disabled = isLastMonth(month);
}

/* keepScroll : laisser la frise où elle est, au lieu de la ramener à aujourd'hui */
function renderDetail(keepScroll) {
  const h = state.habits.find(x => x.id === ui.detailId);
  if (!h) return;
  const top = peaks(checkCounts(h.id, '', '9999').byDay);
  const before = keepScroll && els.detailBody.querySelector('.tl-scroll');
  const back = before ? before.scrollWidth - before.clientWidth - before.scrollLeft : 0;

  els.detailBody.innerHTML =
    '<div class="detail-head">' +
      '<div class="chip lg" style="background:' + hexAlpha(h.color, 0.16) + '">' + h.emoji + '</div>' +
      '<div class="card-info">' +
        '<h3>' + escapeHtml(h.name) + '</h3>' +
        '<p>' + (h.description ? escapeHtml(h.description) : 'Pas de description') + '</p>' +
      '</div>' +
      '<button class="icon-btn" data-close aria-label="Fermer">' + ICON.close + '</button>' +
    '</div>' +
    detailGridHtml(h) +
    '<div class="detail-chips">' +
      '<div class="dchip">Σ ' + totalChecks(h.id) + '</div>' +
      (top.length ? '<div class="dchip dchip-day">Surtout ' + (top.length === 1 ? 'le ' : '') + peakDayLabel(top) + '</div>' : '') +
      '<div class="spacer"></div>' +
      '<button class="icon-btn" data-edit aria-label="Modifier">' + ICON.pencil + '</button>' +
      '<button class="icon-btn" data-delete aria-label="Supprimer">' + ICON.trash + '</button>' +
    '</div>' +
    '<div class="divider"></div>' +
    calendarHtml();

  const scroller = els.detailBody.querySelector('.tl-scroll');
  scroller.scrollLeft = scroller.scrollWidth - scroller.clientWidth - back;

  detailPager = createPager($('#cal-pager'), {
    month: ui.detailMonth,
    html: month => calendarMonthHtml(h, month),
    onChange: onDetailMonth,
  });
}

/* ---------- Feuilles (ouverture / fermeture) ---------- */

function openSheet(which) {
  if (!ui.sheetStack.includes(which)) ui.sheetStack.push(which);
  els.backdrop.classList.add('show');
  const el = els[SHEETS[which]];
  el.classList.add('show');
  el.setAttribute('aria-hidden', 'false');
  document.body.classList.add('locked');
}

function closeTopSheet() {
  const which = ui.sheetStack.pop();
  if (which) {
    const el = els[SHEETS[which]];
    el.classList.remove('show');
    el.setAttribute('aria-hidden', 'true');
  }
  if (!ui.sheetStack.length) {
    els.backdrop.classList.remove('show');
    document.body.classList.remove('locked');
  }
}

function closeAllSheets() {
  while (ui.sheetStack.length) closeTopSheet();
}

/* ---------- Édition d'habitude ---------- */

function openEdit(id) {
  ui.editId = id;
  if (id) {
    const h = state.habits.find(x => x.id === id);
    if (!h) return;
    ui.editEmoji = h.emoji;
    ui.editColor = h.color;
    ui.editCat = h.categoryId;
    els.editName.value = h.name;
    els.editDesc.value = h.description || '';
    els.editTitle.textContent = 'Modifier l\'habitude';
    els.editSave.textContent = 'Enregistrer';
  } else {
    ui.editEmoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
    ui.editColor = PALETTE[state.habits.length % PALETTE.length];
    ui.editCat = ui.catFilter;
    els.editName.value = '';
    els.editDesc.value = '';
    els.editTitle.textContent = 'Nouvelle habitude';
    els.editSave.textContent = 'Créer l\'habitude';
  }
  syncEditControls();
  openSheet('edit');
  if (!id) setTimeout(() => els.editName.focus(), 350);
}

function syncEditControls() {
  els.editChip.textContent = ui.editEmoji;
  els.editChip.style.background = hexAlpha(ui.editColor, 0.2);
  els.editSave.disabled = els.editName.value.trim() === '';
  els.editSave.style.background = ui.editColor;
  els.editCatRow.innerHTML =
    '<button type="button" class="fchip' + (ui.editCat === null ? ' active' : '') + '" data-cat-select="">Aucune</button>' +
    state.categories.map(c =>
      '<button type="button" class="fchip' + (ui.editCat === c.id ? ' active' : '') + '" data-cat-select="' + c.id + '">' +
        '<span class="e">' + c.emoji + '</span>' + escapeHtml(c.name) +
      '</button>'
    ).join('') +
    '<button type="button" class="fchip" data-new-cat>' + ICON.plus.replace('viewBox', 'style="width:15px;height:15px" viewBox') + ' Nouvelle</button>';
  for (const b of els.emojiGrid.children) b.classList.toggle('sel', b.dataset.emoji === ui.editEmoji);
  for (const b of els.colorGrid.children) b.classList.toggle('sel', b.dataset.color === ui.editColor);
}

function saveEdit() {
  const name = els.editName.value.trim();
  if (!name) return;
  const desc = els.editDesc.value.trim();
  if (ui.editId) {
    const h = state.habits.find(x => x.id === ui.editId);
    if (h) {
      h.name = name;
      h.emoji = ui.editEmoji;
      h.color = ui.editColor;
      h.categoryId = ui.editCat;
      h.description = desc;
    }
  } else {
    state.habits.push({
      id: uid(),
      name,
      emoji: ui.editEmoji,
      color: ui.editColor,
      createdAt: keyOf(todayDate()),
      categoryId: ui.editCat,
      description: desc,
    });
  }
  save();
  closeAllSheets();
  renderAll();
}

/* ---------- Catégories ---------- */

function openCatSheet(catId, fromEdit) {
  ui.catFromEdit = !!fromEdit;
  loadCatForm(catId);
  openSheet('cat');
  if (!catId) setTimeout(() => els.catName.focus(), 350);
}

function loadCatForm(catId) {
  ui.catEditId = catId;
  if (catId) {
    const c = state.categories.find(x => x.id === catId);
    if (!c) return;
    ui.catEmoji = c.emoji;
    els.catName.value = c.name;
    els.catTitle.textContent = 'Modifier la catégorie';
    els.catSave.textContent = 'Enregistrer';
  } else {
    ui.catEmoji = '🏷️';
    els.catName.value = '';
    els.catTitle.textContent = 'Nouvelle catégorie';
    els.catSave.textContent = 'Créer la catégorie';
  }
  syncCatControls();
}

function syncCatControls() {
  els.catChip.textContent = ui.catEmoji;
  els.catChip.style.background = 'rgba(139,92,246,0.18)';
  els.catSave.disabled = els.catName.value.trim() === '';
  for (const b of els.catEmojiGrid.children) b.classList.toggle('sel', b.dataset.catEmoji === ui.catEmoji);
  els.catList.innerHTML = state.categories.length
    ? '<p class="label">Catégories existantes</p>' +
      state.categories.map(c =>
        '<div class="cat-item">' +
          '<span class="e">' + c.emoji + '</span>' +
          '<span class="n">' + escapeHtml(c.name) + '</span>' +
          '<button class="icon-btn" data-cat-load="' + c.id + '" aria-label="Modifier">' + ICON.pencil + '</button>' +
          '<button class="icon-btn" data-cat-del="' + c.id + '" aria-label="Supprimer">' + ICON.trash + '</button>' +
        '</div>'
      ).join('')
    : '';
}

function saveCat() {
  const name = els.catName.value.trim();
  if (!name) return;
  if (ui.catEditId) {
    const c = state.categories.find(x => x.id === ui.catEditId);
    if (c) { c.name = name; c.emoji = ui.catEmoji; }
  } else {
    const c = { id: uid(), name, emoji: ui.catEmoji };
    state.categories.push(c);
    if (ui.catFromEdit) ui.editCat = c.id;
  }
  save();
  closeTopSheet();
  if (ui.catFromEdit) syncEditControls();
  renderHome();
  renderStats();
}

function deleteCat(id) {
  state.categories = state.categories.filter(c => c.id !== id);
  for (const h of state.habits) if (h.categoryId === id) h.categoryId = null;
  if (ui.catFilter === id) ui.catFilter = null;
  if (ui.editCat === id) ui.editCat = null;
  if (ui.catEditId === id) loadCatForm(null);
  save();
  syncCatControls();
  renderHome();
  renderStats();
}

/* ---------- Détail / suppression ---------- */

function openDetail(id) {
  ui.detailId = id;
  const t = todayDate();
  ui.detailMonth = new Date(t.getFullYear(), t.getMonth(), 1);
  renderDetail();
  openSheet('detail');
}

let deleteArmTimer = null;

function deleteHabit(id) {
  state.habits = state.habits.filter(h => h.id !== id);
  delete state.checks[id];
  save();
  closeAllSheets();
  renderAll();
}

/* ---------- Réglages : sauvegarde ---------- */

function exportPayload() {
  return JSON.stringify({
    app: 'mes-habitudes',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: state,
  }, null, 2);
}

function backupName() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return 'habitudes-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.json';
}

function flash(el, msg, ok) {
  const prev = el.textContent;
  el.textContent = msg;
  el.style.color = ok === false ? 'var(--danger)' : '#4ADE80';
  setTimeout(() => { el.textContent = prev; el.style.color = ''; }, 2600);
}

/* Hôte qui interdit les téléchargements directs (aperçu en bac à sable) :
   on passe par son API d'enregistrement quand elle existe. */
let hostSave;

async function getHostSave() {
  if (hostSave !== undefined) return hostSave;
  hostSave = null;
  try {
    if (window.claude && typeof window.claude.use === 'function') {
      hostSave = await window.claude.use('downloads');
    }
  } catch (e) { hostSave = null; }
  return hostSave;
}

async function exportToFile() {
  const text = exportPayload();
  const name = backupName();

  const host = await getHostSave();
  if (host) {
    try {
      await host.save({ filename: name, data: text });
      markBackedUp();
      flash(els.dataInfo, '✓ Sauvegarde enregistrée');
    } catch (e) {
      const declined = e && e.code === 'declined';
      flash(els.dataInfo, declined ? 'Enregistrement annulé' : '✗ Enregistrement impossible', false);
    }
    return;
  }

  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  markBackedUp();
  flash(els.dataInfo, '✓ Sauvegarde téléchargée');
}

async function exportToClipboard() {
  const text = exportPayload();
  try {
    await navigator.clipboard.writeText(text);
    markBackedUp();
    flash(els.dataInfo, '✓ Sauvegarde copiée');
  } catch (e) {
    /* presse-papier refusé : on affiche le texte pour un copier manuel */
    els.importText.value = text;
    els.importText.select();
    flash(els.dataInfo, 'Copiez le texte ci-dessous', false);
  }
}

function importFromText(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    flash(els.dataInfo, '✗ JSON invalide', false);
    return false;
  }
  const src = (parsed && parsed.data) ? parsed.data : parsed;
  if (!src || typeof src !== 'object' || !Array.isArray(src.habits)) {
    flash(els.dataInfo, '✗ Sauvegarde non reconnue', false);
    return false;
  }
  const next = normalize(src);
  state.habits = next.habits;
  state.checks = next.checks;
  state.categories = next.categories;
  state.settings = next.settings;
  ui.catFilter = null;
  ui.selectedDay = todayDate();
  setListYear(ui.selectedDay.getFullYear());
  save();
  els.importText.value = '';
  syncSettings();
  scheduleReminder();
  renderAll();
  flash(els.dataInfo, '✓ ' + state.habits.length + ' habitudes restaurées');
  return true;
}

function syncSettings() {
  const r = state.settings.reminder;
  els.reminderTime.value = r.time;
  els.reminderToggle.classList.toggle('on', r.enabled);
  els.reminderToggle.setAttribute('aria-checked', r.enabled ? 'true' : 'false');

  let checks = 0;
  for (const id in state.checks) checks += Object.keys(state.checks[id]).length;
  els.dataInfo.textContent = state.habits.length + ' habitudes · ' + checks + ' coches enregistrées';

  els.appVersion.textContent = 'Mes Habitudes ' + versionLabel();
  if (!els.updateStatus.dataset.busy) {
    els.updateStatus.textContent = navigator.serviceWorker && navigator.serviceWorker.controller
      ? 'Installée · fonctionne hors-ligne'
      : 'Ouverte depuis le navigateur';
  }

  const diag = notifDiagnosis();
  els.notifStatus.textContent = diag.short;
  els.reminderToggle.disabled = !diag.canEnable;
  els.reminderToggle.style.opacity = diag.canEnable ? '' : '0.4';

  els.notifHelp.className = diag.blocked ? 'blocked' : '';
  els.notifHelp.innerHTML = diag.help;

  els.notifActions.innerHTML = (diag.state === 'granted')
    ? '<button id="notif-test" class="btn-ghost">Envoyer une notification test</button>'
    : '';
}

/* Où tourne-t-on exactement ? Les notifications dépendent autant du contexte
   (cadre imbriqué, app installée ou simple onglet) que d'un réglage. */
function envInfo() {
  let inFrame = false;
  try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  const ua = navigator.userAgent || '';
  const isIOS = /iP(hone|ad|od)/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const standalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    navigator.standalone === true;
  return { inFrame, isIOS, isAndroid, standalone };
}

function notifDiagnosis() {
  const env = envInfo();
  const r = state.settings.reminder;
  const supported = 'Notification' in window;
  const perm = supported ? Notification.permission : 'unsupported';

  /* 1. Page affichée dans un cadre (aperçu) : le blocage vient du cadre,
        pas des réglages du téléphone. */
  if (env.inFrame) {
    return {
      state: 'iframe', blocked: true, canEnable: false,
      short: 'Impossible depuis un aperçu',
      help:
        '<h5>Ouvrez l\'app dans son propre onglet</h5>' +
        '<p>Cette page est affichée dans un cadre (aperçu), qui interdit les notifications. ' +
        'Ouvrez l\'adresse de l\'app directement dans le navigateur, puis ajoutez-la à ' +
        'l\'écran d\'accueil : le rappel deviendra disponible.</p>',
    };
  }

  /* 2. iPhone / iPad : les notifications web n'existent QUE pour une app
        ajoutée à l'écran d'accueil (iOS 16.4+). */
  if (env.isIOS && !env.standalone) {
    return {
      state: 'ios-not-installed', blocked: true, canEnable: false,
      short: 'Ajoutez l\'app à l\'écran d\'accueil',
      help:
        '<h5>Sur iPhone, il faut installer l\'app d\'abord</h5>' +
        '<ol>' +
          '<li>Dans <b>Safari</b>, appuyez sur le bouton <b>Partager</b> (carré avec une flèche)</li>' +
          '<li>Choisissez <b>Sur l\'écran d\'accueil</b>, puis <b>Ajouter</b></li>' +
          '<li>Ouvrez l\'app depuis <b>son icône</b> (plus depuis Safari)</li>' +
          '<li>Revenez ici et activez le rappel : iOS demandera l\'autorisation</li>' +
        '</ol>' +
        '<p>Apple ne permet les notifications web que pour les apps installées, ' +
        'jamais depuis un onglet Safari.</p>',
    };
  }

  if (!supported) {
    return {
      state: 'unsupported', blocked: true, canEnable: false,
      short: 'Non pris en charge par ce navigateur',
      help: '<p>Ce navigateur ne gère pas les notifications web. Essayez Chrome (Android) ' +
            'ou Safari avec l\'app installée sur l\'écran d\'accueil (iPhone).</p>',
    };
  }

  /* 3. Refus explicite : il faut le lever dans les réglages du système. */
  if (perm === 'denied') {
    let steps;
    if (env.isIOS) {
      steps =
        '<ol>' +
          '<li>Ouvrez <b>Réglages</b> (iOS) → <b>Notifications</b></li>' +
          '<li>Trouvez <b>Habits</b> dans la liste et autorisez-les</li>' +
          '<li>Si l\'app n\'y figure pas, il faut la réinstaller. <b>Téléchargez d\'abord une ' +
              'sauvegarde</b> (plus bas) : supprimer l\'icône peut effacer vos données. ' +
              'Ensuite, supprimez l\'icône, réinstallez l\'app depuis Safari et ' +
              'restaurez la sauvegarde</li>' +
        '</ol>';
    } else if (env.isAndroid) {
      steps =
        '<ol>' +
          '<li>Appui long sur l\'icône de l\'app → <b>Infos sur l\'appli</b> → ' +
              '<b>Notifications</b> → autorisez</li>' +
          '<li>Ou dans <b>Chrome</b> : ⋮ → <b>Paramètres</b> → <b>Paramètres des sites</b> → ' +
              '<b>Notifications</b> → retrouvez le site et passez-le sur <b>Autoriser</b></li>' +
        '</ol>';
    } else {
      steps =
        '<ol>' +
          '<li><b>Chrome / Edge</b> : cliquez sur l\'icône à gauche de l\'adresse → ' +
              '<b>Notifications</b> → <b>Autoriser</b>, puis rechargez</li>' +
          '<li><b>Safari</b> : <b>Safari</b> → <b>Réglages</b> → <b>Sites web</b> → ' +
              '<b>Notifications</b> → passez ce site sur <b>Autoriser</b></li>' +
          '<li><b>Firefox</b> : cliquez sur le cadenas → supprimez le blocage des notifications</li>' +
        '</ol>';
    }
    return {
      state: 'denied', blocked: true, canEnable: false,
      short: 'Autorisation refusée',
      help: '<h5>Réautoriser les notifications</h5>' + steps +
            '<p>Une fois autorisé, revenez ici et activez le rappel.</p>',
    };
  }

  /* 4. Tout est possible : reste à décrire la fiabilité réelle. */
  const reliability = env.isIOS
    ? '<p>Sur iPhone, iOS ne garantit pas le réveil à heure fixe : le rappel arrive ' +
      'de façon fiable à l\'ouverture de l\'app, et souvent à l\'heure prévue.</p>'
    : (env.standalone
        ? '<p>App installée : le rappel s\'affiche même app fermée, tant que le système ' +
          'ne la met pas en veille profonde.</p>'
        : '<p>Pour un rappel même app fermée, installez-la sur l\'écran d\'accueil ' +
          '(menu ⋮ → <b>Installer l\'application</b>). Sinon il ne sonne que si l\'app est ouverte.</p>');

  if (perm === 'granted') {
    return {
      state: 'granted', blocked: false, canEnable: true,
      short: r.enabled ? 'Actif tous les jours à ' + r.time : 'Autorisé, mais désactivé',
      help: reliability,
    };
  }

  return {
    state: 'default', blocked: false, canEnable: true,
    short: 'Désactivé',
    help: '<p>Activez l\'interrupteur : le navigateur demandera l\'autorisation.</p>' + reliability,
  };
}

/* ---------- Sécurité des données : affichage et actions ---------- */

function daysSince(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d)) return null;
  return Math.floor((todayDate() - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
}

function backupAgeLabel() {
  const n = daysSince(state.settings.lastBackupAt);
  if (n === null) return { text: 'jamais', level: 'bad' };
  if (n === 0) return { text: "aujourd'hui", level: 'good' };
  if (n === 1) return { text: 'hier', level: 'good' };
  if (n <= 14) return { text: 'il y a ' + n + ' j', level: 'good' };
  if (n <= 30) return { text: 'il y a ' + n + ' j', level: 'warn' };
  return { text: 'il y a ' + n + ' j', level: 'bad' };
}

function markBackedUp() {
  state.settings.lastBackupAt = new Date().toISOString();
  save();
  renderSafety();
}

function syncWriteWarning() {
  els.writeWarning.hidden = !health.writeFailed;
  if (health.writeFailed) {
    els.writeWarningText.textContent =
      '⚠ ' + (health.lastError || 'Écriture impossible') +
      ' — vos dernières coches ne sont peut-être pas enregistrées. Exportez une sauvegarde.';
  }
  syncAttentionDot();
}

function syncAttentionDot() {
  const age = daysSince(state.settings.lastBackupAt);
  const stale = age === null || age > 14;
  els.settingsBtn.classList.toggle('needs-attention', health.writeFailed || stale);
}

function safetyRow(label, value, level, dot) {
  return (
    '<div class="safety">' +
      '<span class="dot ' + (dot || level) + '"></span>' +
      '<span class="lbl">' + label + '</span>' +
      '<span class="val ' + level + '">' + value + '</span>' +
    '</div>'
  );
}

async function renderSafety() {
  const persisted = await storagePersisted();
  const age = backupAgeLabel();
  const snaps = await snapshotList();

  els.safetyRows.innerHTML =
    safetyRow('Stockage protégé', persisted ? 'oui' : 'non', persisted ? 'good' : 'warn') +
    safetyRow('Copie de secours', health.mirrorReady ? 'active' : 'en attente',
              health.mirrorReady ? 'good' : 'neutral') +
    safetyRow('Copies locales', snaps.length + (snaps.length > 1 ? ' jours' : ' jour'),
              snaps.length ? 'good' : 'neutral') +
    safetyRow('Sauvegarde hors appareil', age.text, age.level);

  els.persistBtn.hidden = persisted;
  syncAttentionDot();
}

async function toggleSnapshots() {
  const open = !els.snapshotList.hidden;
  if (open) { els.snapshotList.hidden = true; return; }
  const snaps = await snapshotList();
  if (!snaps.length) {
    els.snapshotList.innerHTML = '<p class="hint">Aucune copie locale pour l\'instant. Elles se créent automatiquement, une par jour.</p>';
  } else {
    els.snapshotList.innerHTML = snaps.map(r => {
      let n = 0;
      try {
        const d = JSON.parse(r.json);
        n = Array.isArray(d.habits) ? d.habits.length : 0;
      } catch (e) { /* copie illisible : on l'affiche quand même */ }
      const day = r.id.slice(5);
      return (
        '<div class="snap-item">' +
          '<span class="d">' + parseKey(day).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) +
            '<span class="n"> · ' + n + ' habitudes</span></span>' +
          '<button data-restore-snap="' + r.id + '">Restaurer</button>' +
        '</div>'
      );
    }).join('');
  }
  els.snapshotList.hidden = false;
}

async function restoreSnapshot(id) {
  const rec = await idbGet(id);
  if (!rec || !rec.json) { flash(els.dataInfo, '✗ Copie introuvable', false); return; }
  if (importFromText(rec.json)) {
    els.snapshotList.hidden = true;
    flash(els.dataInfo, '✓ Copie du ' + id.slice(5) + ' restaurée');
  }
}

/* ---------- Réglages : rappel quotidien ---------- */

let reminderTimer = null;

function nextReminderAt() {
  const [hh, mm] = state.settings.reminder.time.split(':').map(Number);
  const d = new Date();
  d.setHours(hh, mm, 0, 0);
  if (d <= new Date()) d.setDate(d.getDate() + 1);
  return d;
}

function pendingCount() {
  const tKey = keyOf(todayDate());
  return state.habits.filter(h => !isChecked(h.id, tKey)).length;
}

function showNotification(body) {
  const opts = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'habits-daily' };
  /* le service worker est requis sur Android ; sinon, notification directe */
  if (navigator.serviceWorker && navigator.serviceWorker.ready) {
    navigator.serviceWorker.ready
      .then(reg => reg.showNotification('Mes Habitudes', opts))
      .catch(() => { try { new Notification('Mes Habitudes', opts); } catch (e) {} });
  } else {
    try { new Notification('Mes Habitudes', opts); } catch (e) {}
  }
}

function fireReminder() {
  const left = pendingCount();
  if (left > 0 && 'Notification' in window && Notification.permission === 'granted') {
    showNotification(left === 1
      ? 'Il reste 1 habitude à cocher aujourd\'hui.'
      : 'Il reste ' + left + ' habitudes à cocher aujourd\'hui.');
  }
  scheduleReminder();
}

function scheduleReminder() {
  clearTimeout(reminderTimer);
  reminderTimer = null;
  if (!state.settings.reminder.enabled) return;
  const delay = nextReminderAt() - new Date();
  /* setTimeout est limité à ~24,8 j : notre délai (< 24 h) tient toujours */
  reminderTimer = setTimeout(fireReminder, Math.max(1000, delay));
}

async function toggleReminder() {
  const r = state.settings.reminder;
  if (r.enabled) {
    r.enabled = false;
    save();
    scheduleReminder();
    syncSettings();
    return;
  }
  if (!('Notification' in window)) {
    syncSettings();
    return;
  }
  let perm = Notification.permission;
  if (perm === 'default') {
    try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; }
  }
  if (perm !== 'granted') {
    syncSettings();
    return;
  }
  r.enabled = true;
  save();
  scheduleReminder();
  syncSettings();
  /* confirmation immédiate : on voit tout de suite que ça fonctionne */
  showNotification('Rappel activé ✓ — vous serez prévenu chaque jour à ' + r.time + '.');
}

/* ---------- Réorganisation par glisser-déposer ---------- */

const drag = { id: null, el: null, timer: null, active: false, startX: 0, startY: 0 };
const pinch = { active: false, startDist: 0, startZoom: 1 };

/* Après un geste, on ignore le clic de synthèse qui suit — mais seulement
   celui-là : sans expiration, le tap suivant de l'utilisateur serait avalé
   sur les appareils qui n'émettent pas ce clic. */
let suppressClick = false;
let suppressTimer = null;

function suppressNextClick() {
  suppressClick = true;
  clearTimeout(suppressTimer);
  suppressTimer = setTimeout(() => { suppressClick = false; }, 400);
}

function touchDistance(touches) {
  return Math.hypot(touches[0].clientX - touches[1].clientX,
                    touches[0].clientY - touches[1].clientY);
}

function orderedIds() {
  return state.habits.map(h => h.id);
}

function moveHabit(dragId, overId) {
  const ids = orderedIds();
  const from = ids.indexOf(dragId);
  const to = ids.indexOf(overId);
  if (from < 0 || to < 0 || from === to) return false;
  const [h] = state.habits.splice(from, 1);
  state.habits.splice(to, 0, h);
  return true;
}

function cancelDragTimer() {
  clearTimeout(drag.timer);
  drag.timer = null;
}

function endDrag(commit) {
  cancelDragTimer();
  if (drag.el) drag.el.classList.remove('dragging');
  if (drag.active && commit) {
    save();
    renderHome();
    renderStats();
  }
  drag.id = null;
  drag.el = null;
  drag.active = false;
}

function onDragMove(x, y) {
  if (!drag.active) return;
  const under = document.elementFromPoint(x, y);
  const card = under && under.closest('[data-card]');
  if (card && card.dataset.card !== drag.id) {
    if (moveHabit(drag.id, card.dataset.card)) {
      /* on redessine juste l'ordre visuel, sans reconstruire le DOM */
      const container = drag.el.parentElement;
      const ids = orderedIds();
      const nodes = [...container.querySelectorAll('[data-card]')];
      nodes.sort((a, b) => ids.indexOf(a.dataset.card) - ids.indexOf(b.dataset.card));
      for (const n of nodes) container.appendChild(n);
    }
  }
}

function startDragWatch(card, x, y) {
  drag.id = card.dataset.card;
  drag.el = card;
  drag.startX = x;
  drag.startY = y;
  drag.active = false;
  cancelDragTimer();
  drag.timer = setTimeout(() => {
    drag.active = true;
    card.classList.add('dragging');
    if (navigator.vibrate) navigator.vibrate(20);
  }, 350);
}

/* Gestes tactiles.
   iOS ignore preventDefault() sur pointermove : dès qu'un défilement a
   commencé, il ne peut plus être annulé. On travaille donc en événements
   tactiles non passifs, et on bloque le défilement AVANT qu'il ne démarre
   (le doigt n'a pas bougé pendant l'appui long, donc rien n'est encore lancé). */

function cardFrom(target) {
  if (!target || !target.closest) return null;
  if (target.closest('[data-check]')) return null;
  if (!els.home.querySelector('[data-sortable]')) return null;
  return target.closest('[data-card]');
}

function dragCancelWatch() {
  cancelDragTimer();
  drag.id = null;
  drag.el = null;
}

function finishDrag() {
  const wasActive = drag.active;
  endDrag(true);
  if (wasActive) suppressNextClick();
}

/* --- tactile --- */

els.home.addEventListener('touchstart', e => {
  if (e.touches.length === 2) {
    dragCancelWatch();
    endDrag(false);
    pinch.active = true;
    pinch.startDist = touchDistance(e.touches);
    pinch.startZoom = zoomOf();
    return;
  }
  if (e.touches.length !== 1) return;
  const card = cardFrom(e.target);
  if (!card) return;
  const t = e.touches[0];
  startDragWatch(card, t.clientX, t.clientY);
}, { passive: true });

els.home.addEventListener('touchmove', e => {
  /* pincement : deux doigts */
  if (pinch.active && e.touches.length === 2) {
    e.preventDefault();
    const ratio = touchDistance(e.touches) / (pinch.startDist || 1);
    let level = pinch.startZoom;
    if (ratio > 1.3) level = pinch.startZoom + 1;
    else if (ratio < 0.77) level = pinch.startZoom - 1;
    if (setZoom(level)) {
      pinch.startDist = touchDistance(e.touches);
      pinch.startZoom = zoomOf();
      suppressNextClick();
    }
    return;
  }

  if (!drag.id || e.touches.length !== 1) return;
  const t = e.touches[0];

  if (!drag.active) {
    /* le doigt bouge avant la fin de l'appui long : c'est un défilement */
    if (Math.abs(t.clientX - drag.startX) > 10 || Math.abs(t.clientY - drag.startY) > 10) {
      dragCancelWatch();
    }
    return;
  }
  e.preventDefault();          /* possible ici : aucun défilement n'a démarré */
  onDragMove(t.clientX, t.clientY);
}, { passive: false });

for (const evt of ['touchend', 'touchcancel']) {
  els.home.addEventListener(evt, e => {
    if (e.touches.length === 0) pinch.active = false;
    finishDrag();
  });
}

/* iOS zoome la page sur un pincement : on le neutralise sur la liste */
for (const evt of ['gesturestart', 'gesturechange']) {
  els.home.addEventListener(evt, e => e.preventDefault());
}

/* --- souris (ordinateur) --- */

els.home.addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  const card = cardFrom(e.target);
  if (!card) return;
  startDragWatch(card, e.clientX, e.clientY);
});

window.addEventListener('mousemove', e => {
  if (!drag.id) return;
  if (!drag.active) {
    if (Math.abs(e.clientX - drag.startX) > 10 || Math.abs(e.clientY - drag.startY) > 10) dragCancelWatch();
    return;
  }
  e.preventDefault();
  onDragMove(e.clientX, e.clientY);
});

window.addEventListener('mouseup', finishDrag);

/* un appui long ne doit pas ouvrir le menu contextuel pendant un déplacement */
els.home.addEventListener('contextmenu', e => {
  if (drag.active) e.preventDefault();
});

/* ---------- Mises à jour de l'app ---------- */

function showUpdateBar() {
  els.updateBar.hidden = false;
}

function applyUpdate() {
  const reg = window.__swReg;
  /* le nouveau service worker prend la main, puis la page se recharge
     (écouteur 'controllerchange' posé à l'enregistrement) */
  if (reg && reg.waiting) reg.waiting.postMessage('skip-waiting');
  else location.reload();
}

async function checkForUpdate() {
  const reg = window.__swReg;
  els.updateStatus.dataset.busy = '1';
  els.updateStatus.textContent = 'Recherche…';
  if (!reg) {
    delete els.updateStatus.dataset.busy;
    els.updateStatus.textContent = 'Rechargez la page pour mettre à jour';
    return;
  }
  try {
    await reg.update();
    await new Promise(r => setTimeout(r, 600));
    delete els.updateStatus.dataset.busy;
    if (reg.waiting || !els.updateBar.hidden) {
      els.updateStatus.textContent = 'Nouvelle version prête';
      showUpdateBar();
    } else {
      els.updateStatus.textContent = 'À jour ✓';
      setTimeout(syncSettings, 2500);
    }
  } catch (e) {
    delete els.updateStatus.dataset.busy;
    els.updateStatus.textContent = 'Vérification impossible (hors-ligne ?)';
  }
}

window.addEventListener('app-update-ready', showUpdateBar);

/* ---------- Carrousel de mois (fiche et statistiques) ----------

   Le mois affiché et ses deux voisins de chaque côté sont posés côte à côte, et
   la bande suit le doigt. Au lâcher, le mois change tout de suite : le panneau
   manquant est ajouté au bout, la bande décalée d'autant pour que rien ne bouge
   à l'écran, puis elle glisse jusqu'à sa position de repos (0). L'animation vise
   donc toujours 0, et on peut rattraper la bande en plein mouvement. */

const EDGE_ZONE = 32;     /* dans un onglet, bande laissée au geste « page précédente » */
const PAGER_GAP = 6;      /* espace entre deux mois, comme dans .pager-track */
const PAGER_SIDE = 2;     /* mois préparés de chaque côté */
const CAL_CELLS = 42;     /* toujours 6 semaines : la hauteur ne dépend pas du mois */

function addMonths(d, n) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

function isLastMonth(month) {
  return month >= addMonths(todayDate(), 0);
}

/* opts : month (mois de départ), html(mois) → contenu, onChange(mois).
   Le mois courant est la limite : au-delà, la bande résiste et revient. */
function createPager(el, opts) {
  let month = opts.month;
  let x = 0;                                   /* position voulue de la bande, en px */
  const track = document.createElement('div');
  track.className = 'pager-track';

  const pane = m => {
    const div = document.createElement('div');
    div.className = 'pager-pane';
    div.innerHTML = opts.html(m);
    return div;
  };
  const markCurrent = () => [...track.children].forEach((div, i) =>
    div.setAttribute('aria-hidden', i === PAGER_SIDE ? 'false' : 'true'));

  for (let i = -PAGER_SIDE; i <= PAGER_SIDE; i++) track.appendChild(pane(addMonths(month, i)));
  markCurrent();
  el.replaceChildren(track);

  const pitch = () => el.clientWidth + PAGER_GAP;
  const visibleX = () => new DOMMatrixReadOnly(getComputedStyle(track).transform).m41;
  const place = (value, animate) => {
    const max = PAGER_SIDE * pitch();
    x = Math.max(-max, Math.min(max, value));
    track.classList.toggle('settling', !!animate);
    track.style.transform = 'translate3d(' + x + 'px,0,0)';
  };

  function shift(dir) {
    if (dir > 0 && isLastMonth(month)) return false;
    const from = visibleX() + dir * pitch();
    month = addMonths(month, dir);
    if (dir > 0) {
      track.firstChild.remove();
      track.appendChild(pane(addMonths(month, PAGER_SIDE)));
    } else {
      track.lastChild.remove();
      track.prepend(pane(addMonths(month, -PAGER_SIDE)));
    }
    markCurrent();
    place(from, false);
    void track.offsetWidth;                    /* prend acte du départ avant d'animer */
    place(0, true);
    opts.onChange(month);
    return true;
  }

  /* --- geste --- */
  let touch = null;

  el.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) {
      if (touch) { touch = null; place(0, true); }
      return;
    }
    const { clientX, clientY } = e.touches[0];
    /* Dans un onglet, un geste parti du bord appartient au navigateur. L'app
       installée n'a pas de page précédente : tout le calendrier est utilisable. */
    if (!envInfo().standalone && (clientX < EDGE_ZONE || clientX > window.innerWidth - EDGE_ZONE)) return;
    const base = visibleX();
    touch = { x0: clientX, y0: clientY, base, caught: Math.abs(base) > 2, horizontal: false, trail: [] };
    place(base, false);
  }, { passive: true });

  el.addEventListener('touchmove', e => {
    if (!touch || e.touches.length !== 1) return;
    const { clientX, clientY } = e.touches[0];
    if (!touch.horizontal) {
      const dx = Math.abs(clientX - touch.x0), dy = Math.abs(clientY - touch.y0);
      if (dx < 6 && dy < 6) return;
      if (dx <= dy) { touch = null; place(0, true); return; }    /* défilement de la page */
      touch.horizontal = true;
      touch.x0 = clientX;                      /* part d'ici, sans rattraper le seuil d'un bond */
    }
    e.preventDefault();
    let next = touch.base + clientX - touch.x0;
    if (next < 0 && isLastMonth(month)) next *= 0.3;
    place(next, false);
    touch.trail.push([e.timeStamp, clientX]);
    while (touch.trail.length > 2 && e.timeStamp - touch.trail[0][0] > 80) touch.trail.shift();
  }, { passive: false });

  const release = e => {
    if (!touch || e.touches.length) return;
    const { horizontal, caught, trail } = touch;
    touch = null;
    /* un appui qui a rattrapé la bande en mouvement ne doit cocher aucun jour */
    if (caught && !horizontal) suppressNextClick();
    let dir = 0;
    if (horizontal && e.type === 'touchend') {
      const [t0, a] = trail[0], [t1, b] = trail[trail.length - 1];
      const still = e.timeStamp - t1 > 80;     /* doigt arrêté avant d'être levé */
      const speed = still || t1 === t0 ? 0 : (b - a) / (t1 - t0);
      if (Math.abs(speed) > 0.25) dir = speed < 0 ? 1 : -1;
      else if (Math.abs(x) > pitch() / 3) dir = x < 0 ? 1 : -1;
    }
    if (!dir || !shift(dir)) place(0, true);
  };
  el.addEventListener('touchend', release);
  el.addEventListener('touchcancel', release);

  return { shift };
}

/* ---------- Coches ---------- */

function toggleCheck(id, key, opts) {
  const h = state.habits.find(x => x.id === id);
  if (!h) return;
  const next = !isChecked(id, key);
  setChecked(id, key, next);
  if (next && key < h.createdAt) {
    h.createdAt = key; /* coche antérieure à la création : on recule la date de début */
    save();
  }
  if (next && navigator.vibrate) navigator.vibrate(15);
  renderHeader();
  renderHome(opts && opts.fromHome && next ? id : null);
  renderStats();
  if (ui.sheetStack.includes('detail') && ui.detailId === id) renderDetail(true);
}

/* ---------- Grilles émoji / couleur (une seule fois) ---------- */

function buildPickers() {
  els.emojiGrid.innerHTML = EMOJIS.map(e =>
    '<button type="button" data-emoji="' + e + '" aria-label="' + e + '">' + e + '</button>'
  ).join('');
  els.catEmojiGrid.innerHTML = EMOJIS.map(e =>
    '<button type="button" data-cat-emoji="' + e + '" aria-label="' + e + '">' + e + '</button>'
  ).join('');
  els.colorGrid.innerHTML = PALETTE.map(c =>
    '<button type="button" data-color="' + c + '" style="--c:' + c + ';background:' + c + '" aria-label="' + c + '"></button>'
  ).join('');
}

/* ---------- Navigation ---------- */

function setTab(tab) {
  ui.tab = tab;
  els.home.hidden = tab !== 'home';
  els.stats.hidden = tab !== 'stats';
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  renderHeader();
  if (tab === 'stats') renderStats();
  else placeTimelines();
  syncPill();
  window.scrollTo(0, 0);
}

function renderAll() {
  renderHeader();
  renderHome();
  renderStats();
}

/* ---------- Événements ---------- */

document.addEventListener('click', e => {
  const target = e.target;

  /* un geste venant de se terminer ne doit pas ouvrir la fiche */
  if (suppressClick) {
    suppressClick = false;
    clearTimeout(suppressTimer);
    return;
  }

  const checkBtn = target.closest('[data-check]');
  if (checkBtn) {
    e.stopPropagation();
    toggleCheck(checkBtn.dataset.check, keyOf(ui.selectedDay), { fromHome: true });
    return;
  }

  const tab = target.closest('.tab');
  if (tab) { setTab(tab.dataset.tab); return; }

  if (target.closest('#add-btn')) { openEdit(null); return; }

  if (target.closest('#settings-btn')) {
    syncSettings();
    renderSafety();
    els.snapshotList.hidden = true;   /* toujours replié à l'ouverture */
    openSheet('settings');
    return;
  }

  const listYear = target.closest('[data-list-year]');
  if (listYear) {
    setListYear(+listYear.dataset.listYear);
    renderHome();
    return;
  }

  const dayNav = target.closest('[data-day-nav]');
  if (dayNav && !dayNav.disabled) {
    const next = addDays(ui.selectedDay, +dayNav.dataset.dayNav);
    if (next <= todayDate()) {
      ui.selectedDay = next;
      setListYear(next.getFullYear());      /* passer au 31 décembre montre l'année concernée */
      renderHeader();
      renderHome();
    }
    return;
  }

  if (target.closest('[data-day-reset]')) {
    ui.selectedDay = todayDate();
    setListYear(ui.selectedDay.getFullYear());
    renderHeader();
    renderHome();
    return;
  }

  if (target.closest('#size-btn')) { cycleZoom(); return; }

  const view = target.closest('[data-view]');
  if (view) {
    if (view.dataset.view === state.settings.viewMode) {
      cycleZoom();          /* déjà sur cette vue : on change la taille */
    } else {
      state.settings.viewMode = view.dataset.view;
      save();
      renderHome();
    }
    return;
  }

  const chip = target.closest('[data-chip]');
  if (chip) {
    ui.catFilter = chip.dataset.chip === '' ? null : chip.dataset.chip;
    renderHome();
    renderStats();
    return;
  }

  if (target.closest('[data-done-toggle]')) {
    state.settings.showDone = !state.settings.showDone;
    save();
    renderHome();
    return;
  }

  if (target.closest('[data-add-cat]')) { openCatSheet(null, false); return; }

  const card = target.closest('[data-card]');
  if (card) { openDetail(card.dataset.card); return; }

  if (target.closest('[data-close]')) { closeTopSheet(); return; }
  if (target.closest('[data-close-cat]')) { closeTopSheet(); if (ui.catFromEdit) syncEditControls(); return; }
  if (target === els.backdrop) { closeTopSheet(); return; }

  const mode = target.closest('[data-mode]');
  if (mode) {
    ui.statsMode = mode.dataset.mode;
    renderStats();
    return;
  }

  const period = target.closest('[data-period]');
  if (period && !period.disabled) {
    shiftStatsPeriod(+period.dataset.period);
    return;
  }

  /* Sélections dans les feuilles d'édition */

  const emoji = target.closest('[data-emoji]');
  if (emoji) { ui.editEmoji = emoji.dataset.emoji; syncEditControls(); return; }

  const catEmoji = target.closest('[data-cat-emoji]');
  if (catEmoji) { ui.catEmoji = catEmoji.dataset.catEmoji; syncCatControls(); return; }

  const color = target.closest('[data-color]');
  if (color) { ui.editColor = color.dataset.color; syncEditControls(); return; }

  const catSel = target.closest('[data-cat-select]');
  if (catSel) {
    ui.editCat = catSel.dataset.catSelect === '' ? null : catSel.dataset.catSelect;
    syncEditControls();
    return;
  }

  if (target.closest('[data-new-cat]')) { openCatSheet(null, true); return; }

  if (target.closest('#edit-save')) { saveEdit(); return; }
  if (target.closest('#cat-save')) { saveCat(); return; }

  const catLoad = target.closest('[data-cat-load]');
  if (catLoad) { loadCatForm(catLoad.dataset.catLoad); return; }

  const catDel = target.closest('[data-cat-del]');
  if (catDel) {
    if (catDel.classList.contains('danger-armed')) {
      deleteCat(catDel.dataset.catDel);
    } else {
      catDel.classList.add('danger-armed');
      setTimeout(() => catDel.classList.remove('danger-armed'), 2500);
    }
    return;
  }

  /* Feuille détail */

  if (target.closest('[data-edit]')) {
    const id = ui.detailId;
    closeAllSheets();
    setTimeout(() => openEdit(id), 200);
    return;
  }

  const del = target.closest('[data-delete]');
  if (del) {
    if (del.classList.contains('danger-armed')) {
      clearTimeout(deleteArmTimer);
      deleteHabit(ui.detailId);
    } else {
      del.classList.add('danger-armed');
      deleteArmTimer = setTimeout(() => del.classList.remove('danger-armed'), 2500);
    }
    return;
  }

  const day = target.closest('[data-day]');
  if (day) { toggleCheck(ui.detailId, day.dataset.day); return; }

  const calNav = target.closest('[data-cal-nav]');
  if (calNav && !calNav.disabled) {
    detailPager.shift(+calNav.dataset.calNav);
    return;
  }
});

/* Réglages : rappel + sauvegarde */

els.reminderToggle.addEventListener('click', toggleReminder);

els.reminderTime.addEventListener('change', () => {
  const v = els.reminderTime.value;
  if (!/^\d{2}:\d{2}$/.test(v)) return;
  state.settings.reminder.time = v;
  save();
  scheduleReminder();
  syncSettings();
});

els.notifActions.addEventListener('click', e => {
  if (!e.target.closest('#notif-test')) return;
  showNotification('Test réussi ✓ — voici à quoi ressemblera votre rappel quotidien.');
  flash(els.dataInfo, '✓ Notification envoyée');
});

els.persistBtn.addEventListener('click', async () => {
  const granted = await requestPersistence();
  await renderSafety();
  flash(els.dataInfo, granted ? '✓ Stockage protégé' : 'Le navigateur a refusé la protection', granted);
});

$('#snapshots-btn').addEventListener('click', toggleSnapshots);

els.snapshotList.addEventListener('click', e => {
  const btn = e.target.closest('[data-restore-snap]');
  if (!btn) return;
  /* restaurer remplace tout : on demande confirmation en deux temps */
  if (!btn.classList.contains('danger-armed')) {
    btn.classList.add('danger-armed');
    btn.textContent = 'Confirmer ?';
    setTimeout(() => { btn.classList.remove('danger-armed'); btn.textContent = 'Restaurer'; }, 2500);
    return;
  }
  restoreSnapshot(btn.dataset.restoreSnap);
});

$('#update-now').addEventListener('click', applyUpdate);
$('#check-update').addEventListener('click', checkForUpdate);

$('#export-file').addEventListener('click', exportToFile);
$('#export-copy').addEventListener('click', exportToClipboard);

$('#import-file-btn').addEventListener('click', () => els.importFile.click());

els.importFile.addEventListener('change', () => {
  const file = els.importFile.files && els.importFile.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => importFromText(String(reader.result));
  reader.onerror = () => flash(els.dataInfo, '✗ Lecture du fichier impossible', false);
  reader.readAsText(file);
  els.importFile.value = '';
});

$('#import-btn').addEventListener('click', e => {
  const btn = e.currentTarget;
  const raw = els.importText.value.trim();
  if (!raw) { flash(els.dataInfo, 'Collez d\'abord une sauvegarde', false); return; }
  if (!btn.classList.contains('danger-armed')) {
    btn.classList.add('danger-armed');
    btn.textContent = 'Confirmer ?';
    setTimeout(() => { btn.classList.remove('danger-armed'); btn.textContent = 'Importer'; }, 2500);
    return;
  }
  btn.classList.remove('danger-armed');
  btn.textContent = 'Importer';
  importFromText(raw);
});

els.editName.addEventListener('input', syncEditControls);
els.catName.addEventListener('input', syncCatControls);

els.editName.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); els.editName.blur(); }
});
els.catName.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); els.catName.blur(); saveCat(); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.sheetStack.length) closeTopSheet();
});

/* Changement de jour (l'app reste ouverte pendant la nuit, retour au premier plan…) */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const t = keyOf(todayDate());
  if (t !== ui.lastRenderDay) {
    if (ui.lastRenderDay === keyOf(ui.selectedDay)) {
      ui.selectedDay = todayDate();
      setListYear(ui.selectedDay.getFullYear());
    }
    ui.lastRenderDay = t;
    renderAll();
  }
  scheduleReminder();
});

/* ---------- Démarrage ---------- */

buildPickers();
els.versionBadge.textContent = versionLabel();
syncSettings();
scheduleReminder();
renderAll();
syncWriteWarning();

/* Mise en sécurité, en tâche de fond pour ne pas retarder l'affichage. */
(async function protectData() {
  /* 1. demander au navigateur de ne pas évincer nos données */
  if (!(await storagePersisted())) await requestPersistence();

  /* 2. si localStorage est vide mais qu'une copie existe, on restaure */
  const restored = await recoverIfEmpty();

  /* 3. écrire/rafraîchir la copie de secours et l'instantané du jour */
  if (!restored && state.habits.length) {
    try { mirrorSoon(JSON.stringify(state)); } catch (e) { /* ignoré */ }
  }

  syncAttentionDot();
  if (restored) {
    flash(els.dataInfo, '✓ Données restaurées depuis la copie de secours');
    els.writeWarning.hidden = false;
    els.writeWarningText.textContent =
      'ℹ Vos données ont été restaurées depuis la copie de secours locale. ' +
      'Pensez à exporter une sauvegarde.';
    setTimeout(() => { els.writeWarning.hidden = true; }, 12000);
  }
})();
