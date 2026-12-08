import './styles/main.css';
import { CARS } from './core/cars';
import { makeBackup, readBackup, type Backup } from './core/backup';
import { calcDay, hasData, onlyCosts } from './core/calc';
import { isAllowedDay, isLatestDay, isRealDate, today } from './core/dates';
import { baseKmPerLiter, carOfDay, DEFAULT_PRICES, priceOf, toFuel } from './core/fuel';
import { decimal } from './core/format';
import { joinHours, parseTime } from './core/hours';
import { num, parseTyped, typedValue } from './core/number';
import { pinDays } from './core/pin';
import { mergeDays } from './core/sync';
import type { CarConfig, Day, Days } from './core/types';
import { connectClaudeStore } from './storage/claude';
import { createLocalStore } from './storage/local';
import type { CloudStore } from './storage/types';
import { renderCarList } from './ui/carPicker';
import { $ } from './ui/dom';
import { car, DAY_FIELDS, draftResult, loadDraft, setSave, shownMonth, state, type DayField, type Period, type PromoField, type SummaryPeriod, type Tab } from './ui/state';
import type { HourField } from './ui/fields';
import { renderOutputs, viewHtml } from './ui/tabs';

const local = createLocalStore();
let cloud: CloudStore | null = null;
const view = $('view');

/** Dates saved on this device that haven't reached the cloud yet. */
const pending = new Set(local.loadPending());
/** Car in use before the picker was opened, for the back button. */
let carBefore: CarConfig | null = null;
/** Last day the app was looked at, to notice when the date turns. */
let lastSeen = today();

function draw(): void {
  view.innerHTML = viewHtml();
  renderOutputs();
}

/** Opens a day in the form, dropping any unsaved changes. */
function openDay(key?: string): void {
  loadDraft(key);
  local.saveDraft(null);
}

/** Marks the form as changed and keeps it on the device until it is saved. */
function touched(): void {
  state.dirty = true;
  local.saveDraft(state.draft);
  setSave('idle');
}

/** Brings back a form that was left without saving. */
function restoreDraft(): void {
  const saved = local.loadDraft();
  if (!saved || !isRealDate(saved.data ?? '')) return;
  loadDraft(saved.data);
  DAY_FIELDS.forEach((f) => (state.draft[f] = num(saved[f]) || ''));
  state.draft.dComb = toFuel(saved.dComb);
  if (num(saved.cKmG)) state.draft.cKmG = num(saved.cKmG);
  if (num(saved.cKmE)) state.draft.cKmE = num(saved.cKmE);
  state.promo = { uP: !!state.draft.uP, nP: !!state.draft.nP };
  state.off = onlyCosts(draftResult());
  state.dirty = true;
  setSave('idle', 'Ainda não salvo');
}

/** The driver wants another day in the form. Asks first when that would lose unsaved changes. */
function goToDay(key: string): void {
  const from = state.draft.data;
  if (key === from) state.leavingTo = '';
  else if (!state.dirty) openDay(key);
  else if (!state.days[from] && !state.days[key]) {
    // A new day typed under the wrong date: only the date changes.
    state.draft.data = key;
    state.leavingTo = '';
    touched();
  } else state.leavingTo = key;
}

/** Shows the car picker until a car is chosen, then the app. */
function show(): void {
  const ok = !!state.cfg?.id;
  $('telaCarro').hidden = ok;
  view.hidden = !ok;
  $('trocar').hidden = !ok;
  $('voltar').hidden = !carBefore;
  if (ok) {
    $('carNome').textContent = car().nm;
    if (!state.draft.data) loadDraft();
    draw();
  } else {
    $<HTMLInputElement>('busca').value = '';
    $('jaTenho').hidden = Object.keys(state.days).length > 0;
    renderCarList();
  }
}

function saveConfig(): void {
  const cfg = car();
  void local.saveConfig(cfg);
  void cloud?.saveConfig(cfg);
}

function setPending(key: string, on: boolean): void {
  if (on) pending.add(key);
  else pending.delete(key);
  local.savePending([...pending]);
}

/** Sends a day to the cloud. Until it gets there, the day stays marked as pending. */
async function sendDay(key: string, day: Day): Promise<boolean> {
  setPending(key, true);
  try {
    if (!cloud) return false;
    await cloud.saveDay(key, day);
  } catch {
    return false;
  }
  // A newer version of the day may have been saved meanwhile.
  if (state.days[key] === day) setPending(key, false);
  return true;
}

function sendPending(): void {
  if (!cloud) return;
  pending.forEach((k) => {
    if (state.days[k]) void sendDay(k, state.days[k]);
    else setPending(k, false);
  });
}

/** Saves a day on the device and, inside Claude, in the cloud. Tells which of them worked. */
async function persist(key: string, day: Day): Promise<{ device: boolean; synced: boolean }> {
  const device = await local.saveDay(key, day).then(() => true, () => false);
  return { device, synced: await sendDay(key, day) };
}

async function saveDraft(): Promise<void> {
  const { draft } = state;
  const key = draft.data;
  // The date box can hold a date the app didn't accept (empty, in the future).
  const dateBox = view.querySelector<HTMLInputElement>('[data-k=data]');
  const problem = dateBox?.value !== key ? 'Confira a data' : !hasData(draftResult()) ? 'Preencha algum valor' : '';
  if (problem) {
    setSave('idle', problem);
    renderOutputs();
    return;
  }
  const day: Day = { data: key, dComb: toFuel(draft.dComb) };
  DAY_FIELDS.forEach((f) => {
    const v = num(draft[f]);
    if (v) day[f] = v;
  });
  // Always keep the price, so changing it later doesn't touch this day.
  day.dPr ||= priceOf(toFuel(day.dComb), state.cfg);
  if (draft.cKmG) day.cKmG = draft.cKmG;
  if (draft.cKmE) day.cKmE = draft.cKmE;
  state.days[key] = day;

  // Remember the last fuel and its price for the next day. Fixing an old day doesn't count, nor does a day without rides.
  const cfg = car();
  const fuel = toFuel(day.dComb);
  const driven = Object.keys(state.days).filter((k) => !onlyCosts(calcDay(state.days[k], cfg)));
  if (day.dPr && driven.includes(key) && isLatestDay(driven, key, today()) && (cfg.comb !== fuel || priceOf(fuel, cfg) !== day.dPr)) {
    cfg.comb = fuel;
    cfg.pr = { ...DEFAULT_PRICES, ...(cfg.pr || {}), [fuel]: day.dPr as number };
    saveConfig();
  }

  state.dirty = false;
  state.leavingTo = '';
  setSave('saving');
  draw();
  const { device, synced } = await persist(key, day);
  // The driver changed something meanwhile: keep the button as "Salvar".
  if (state.save !== 'saving') return;
  if (!device && !synced) {
    state.dirty = true;
    setSave('error', 'Não deu para salvar');
  } else {
    local.saveDraft(null);
    setSave('saved', cloud && !synced ? 'Salvo só neste aparelho' : '');
  }
  renderOutputs();
}

/** Deletes the day in the form. Inside Claude the cloud goes first, or the day would come back. */
async function deleteDraft(): Promise<void> {
  const key = state.draft.data;
  try {
    await cloud?.deleteDay(key);
    await local.deleteDay(key);
  } catch {
    state.deleting = false;
    setSave('idle', 'Não deu para apagar');
    draw();
    return;
  }
  delete state.days[key];
  setPending(key, false);
  openDay();
  state.month = key.slice(0, 7);
  openTab('mes');
}

/** Adds or replaces several days at once. False when they couldn't be saved anywhere. */
async function saveMany(days: Days): Promise<boolean> {
  const all = { ...state.days, ...local.loadDays(), ...days };
  const device = local.saveDays(all);
  if (!device && !cloud) return false;
  state.days = all;
  const sent = await Promise.all(Object.entries(days).map(([k, d]) => sendDay(k, d)));
  return device || sent.every(Boolean);
}

function openTab(tab: Tab): void {
  state.tab = tab;
  state.deleting = false;
  state.restore = null;
  state.backupNote = '';
  draw();
  window.scrollTo(0, 0);
}

/* ---------- backup ---------- */
function downloadBackup(): void {
  const url = URL.createObjectURL(new Blob([makeBackup(state.days, car())], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `truefare-backup-${today()}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function backupNote(text: string): void {
  state.backupNote = text;
  $('avisoBackup').textContent = state.cfg?.id ? '' : text;
  if (state.cfg?.id) draw();
}

async function applyBackup(b: Backup): Promise<void> {
  state.restore = null;
  if (!(await saveMany(b.days))) return backupNote('Não deu para salvar neste aparelho.');
  if (!state.cfg?.id && b.cfg) {
    state.cfg = b.cfg;
    carBefore = null;
    saveConfig();
  }
  // Keep what the driver is typing, unless that day came in the backup.
  if (!state.draft.data || b.days[state.draft.data]) openDay(state.draft.data);
  const keys = Object.keys(b.days).sort();
  state.month = keys[keys.length - 1].slice(0, 7);
  state.tab = 'mes';
  const done = keys.length === 1 ? '1 dia restaurado.' : `${keys.length} dias restaurados.`;
  backupNote(state.cfg?.id ? done : `${done} Agora escolha seu carro.`);
  show();
}

$('jaTenho').onclick = () => $('arquivo').click();
$('arquivo').addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const backup = readBackup(await file.text().catch(() => ''));
  input.value = ''; // lets the same file be picked again
  if (!backup) return backupNote('Este arquivo não é um backup do TrueFare.');
  // Nothing to replace on a new device: restore right away.
  if (!state.cfg?.id && !Object.keys(state.days).length) return void applyBackup(backup);
  state.restore = backup;
  backupNote('');
});

/* ---------- car picker ---------- */
$('busca').addEventListener('input', renderCarList);
$('lista').addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('button[data-c]');
  if (!b) return;
  const c = CARS.find((x) => x.id === b.dataset.c)!;
  const prev = state.cfg;
  // Past days keep the old car. Today follows the new one, in case the driver is fixing a wrong pick.
  if (prev) {
    const pinned = pinDays(state.days, prev, today());
    const open = pinned[state.draft.data];
    if (open) Object.assign(state.draft, { cKmG: open.cKmG, cKmE: open.cKmE });
    if (state.dirty) local.saveDraft(state.draft);
    if (Object.keys(pinned).length) void saveMany(pinned);
  }
  carBefore = null;
  state.cfg = { id: c.id, nm: c.nm, kmG: c.kmG, kmE: c.kmE, comb: toFuel(prev?.comb), pr: { ...DEFAULT_PRICES, ...(prev?.pr || {}) } };
  saveConfig();
  show();
});
$('voltar').onclick = () => {
  state.cfg = carBefore;
  carBefore = null;
  show();
};
$('trocar').onclick = () => {
  carBefore = car();
  state.cfg = { ...car(), id: null };
  show();
  $('busca').focus();
};

/* ---------- main view ---------- */
/** Reads the hours and minutes boxes of one app into the draft. */
function readTime(t: HTMLInputElement): void {
  const k = t.dataset.time as HourField;
  const box = (part: string) => view.querySelector<HTMLInputElement>(`[data-time=${k}][data-part=${part}]`)!;
  const h = box('h');
  const min = box('min');
  // "3:40" or "3," in the hours box: the rest goes to minutes.
  const time = t === h ? parseTime(h.value) : null;
  if (time) {
    h.value = time[0];
    if (time[1]) min.value = time[1];
    min.focus();
  }
  [h, min].forEach((i) => {
    const digits = i.value.replace(/\D/g, '').slice(0, 2);
    if (i.value !== digits) i.value = digits;
  });
  state.draft[k] = joinHours(h.value, min.value) || '';
}

view.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement | HTMLSelectElement;
  if (t.dataset.time) {
    readTime(t as HTMLInputElement);
    touched();
    renderOutputs();
    return;
  }
  const k = t.dataset.k;
  if (!k) return;
  if (k === 'data') {
    if (isAllowedDay(t.value, today())) {
      goToDay(t.value);
      draw();
    }
    return;
  }
  if (k === 'dComb') {
    const fuel = toFuel(t.value);
    state.draft.dComb = fuel;
    state.draft.dPr = priceOf(fuel, state.cfg);
    const price = view.querySelector<HTMLInputElement>('[data-k=dPr]');
    if (price) price.value = typedValue(state.draft.dPr);
    const kml = view.querySelector<HTMLInputElement>('[data-k=dKml]');
    if (kml) kml.placeholder = decimal(baseKmPerLiter(fuel, carOfDay(state.draft, car())));
  } else {
    // What stays in the box is what is counted.
    const clean = t.value.replace(/[^\d.,]/g, '');
    if (t.value !== clean) t.value = clean;
    state.draft[k as DayField] = parseTyped(clean, k !== 'dPr' && k !== 'dKml') || '';
  }
  touched();
  renderOutputs();
});

view.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button');
  if (!b) return;
  if (b.dataset.p) {
    state.per = b.dataset.p as Period;
    b.parentElement!.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderOutputs();
    return;
  }
  if (b.dataset.sum) {
    state.sum = b.dataset.sum as SummaryPeriod;
    draw();
    return;
  }
  if (b.dataset.off != null) {
    state.off = !state.off;
    draw();
    view.querySelector<HTMLInputElement>(state.off ? '[data-k=dMan]' : '[data-k=uG]')?.focus();
    return;
  }
  if (b.dataset.promo) {
    const k = b.dataset.promo as PromoField;
    state.promo[k] = true;
    draw();
    view.querySelector<HTMLInputElement>(`[data-k=${k}]`)?.focus();
    return;
  }
  if (b.dataset.tab) {
    // Tapping Mês again goes back to the current month.
    if (state.tab === 'mes' && b.dataset.tab === 'mes') state.month = '';
    // Hoje always means today, unless another day has unsaved changes.
    if (b.dataset.tab === 'hoje' && !state.dirty && state.draft.data !== today()) openDay();
    openTab(b.dataset.tab as Tab);
    return;
  }
  if (b.dataset.month) {
    const { prev, next } = shownMonth();
    state.month = (b.dataset.month === 'prev' ? prev : next) || state.month;
    renderOutputs();
    return;
  }
  if (b.dataset.del) {
    if (b.dataset.del === 'yes') {
      b.disabled = true;
      void deleteDraft();
      return;
    }
    state.deleting = b.dataset.del === 'ask';
    draw();
    const next = view.querySelector<HTMLButtonElement>(state.deleting ? '[data-del=no]' : '[data-del=ask]');
    next?.focus({ preventScroll: true });
    next?.scrollIntoView({ block: 'center' }); // clear of the floating total
    return;
  }
  if (b.dataset.backup) {
    const action = b.dataset.backup;
    if (action === 'save') downloadBackup();
    if (action === 'open') $('arquivo').click();
    if (action === 'cancel') {
      state.restore = null;
      draw();
    }
    if (action === 'apply' && state.restore) void applyBackup(state.restore);
    return;
  }
  if (b.dataset.leave) {
    if (b.dataset.leave === 'yes') openDay(state.leavingTo);
    state.leavingTo = '';
    draw();
    return;
  }
  if (b.dataset.edit) {
    goToDay(b.dataset.edit);
    state.tab = 'hoje';
    draw();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

view.addEventListener('submit', (e) => {
  e.preventDefault();
  void saveDraft();
});

// The app was left open and the date turned: the form goes to the new day.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  sendPending();
  const now = today();
  if (now === lastSeen) return;
  if (!state.dirty && state.draft.data === lastSeen) openDay();
  lastSeen = now;
  if (state.cfg?.id) draw();
});
window.addEventListener('online', sendPending);

/* ---------- start ---------- */
state.days = local.loadDays();
state.cfg = local.loadConfig();
if (state.cfg) restoreDraft();
show();

// Inside Claude, sync with the artifact database. In a normal browser this does nothing.
void connectClaudeStore().then((store) => {
  cloud = store;
  let first = true;
  store?.watch({
    onConfig(cfg: CarConfig) {
      const had = !!state.cfg?.id;
      state.cfg = cfg;
      carBefore = null;
      void local.saveConfig(cfg);
      if (!had) show();
    },
    onDays(days) {
      // Days that haven't reached the cloud stay, and are sent again when it connects.
      state.days = mergeDays(days, state.days, pending);
      local.saveDays(state.days);
      if (first) sendPending();
      first = false;
      if (state.cfg?.id) {
        // Don't redraw while the driver is typing: only refresh the numbers.
        const a = document.activeElement;
        if (a && view.contains(a) && a.matches('input,select')) renderOutputs();
        else draw();
      }
    },
  });
});
