import './styles/main.css';
import { CARS } from './core/cars';
import { isDateKey } from './core/dates';
import { baseKmPerLiter, DEFAULT_PRICES, priceOf, toFuel } from './core/fuel';
import { decimal } from './core/format';
import { joinHours, parseTime } from './core/hours';
import { num } from './core/number';
import type { CarConfig, Day } from './core/types';
import { connectClaudeStore } from './storage/claude';
import { createLocalStore } from './storage/local';
import type { CloudStore } from './storage/types';
import { renderCarList } from './ui/carPicker';
import { $ } from './ui/dom';
import { car, DAY_FIELDS, loadDraft, setSave, state, type DayField, type Period, type PromoField, type SummaryPeriod, type Tab } from './ui/state';
import type { HourField } from './ui/fields';
import { renderOutputs, viewHtml } from './ui/tabs';

const local = createLocalStore();
let cloud: CloudStore | null = null;
const view = $('view');

function draw(): void {
  view.innerHTML = viewHtml();
  renderOutputs();
}

/** Shows the car picker until a car is chosen, then the app. */
function show(): void {
  const ok = !!state.cfg?.id;
  $('telaCarro').hidden = ok;
  view.hidden = !ok;
  $('trocar').hidden = !ok;
  if (ok) {
    $('carNome').textContent = car().nm;
    if (!state.draft.data) loadDraft();
    draw();
  } else {
    $<HTMLInputElement>('busca').value = '';
    renderCarList();
  }
}

function saveConfig(): void {
  const cfg = car();
  void local.saveConfig(cfg);
  void cloud?.saveConfig(cfg);
}

/** Saves a day on the device and, inside Claude, in the cloud. Tells which of them worked. */
async function persist(key: string, day: Day): Promise<{ device: boolean; synced: boolean }> {
  const ok = (p: Promise<void>) => p.then(() => true, () => false);
  const device = await ok(local.saveDay(key, day));
  const synced = cloud ? await ok(cloud.saveDay(key, day)) : false;
  return { device, synced };
}

async function saveDraft(): Promise<void> {
  const { draft } = state;
  const key = draft.data;
  if (!isDateKey(key)) return;
  const day: Day = { data: key, dComb: toFuel(draft.dComb) };
  DAY_FIELDS.forEach((f) => {
    const v = num(draft[f]);
    if (v) day[f] = v;
  });
  state.days[key] = day;

  // Remember the last fuel and its price for the next day.
  const cfg = car();
  const fuel = toFuel(day.dComb);
  if (day.dPr && (cfg.comb !== fuel || priceOf(fuel, cfg) !== day.dPr)) {
    cfg.comb = fuel;
    cfg.pr = { ...DEFAULT_PRICES, ...(cfg.pr || {}), [fuel]: day.dPr as number };
    saveConfig();
  }

  setSave('saving');
  draw();
  const { device, synced } = await persist(key, day);
  // The driver changed something meanwhile: keep the button as "Salvar".
  if (state.save !== 'saving') return;
  if (!device && !synced) setSave('error', 'Não deu para salvar');
  else setSave('saved', cloud && !synced ? 'Salvo só neste aparelho' : '');
  renderOutputs();
}

/* ---------- car picker ---------- */
$('busca').addEventListener('input', renderCarList);
$('lista').addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('button[data-c]');
  if (!b) return;
  const c = CARS.find((x) => x.id === b.dataset.c)!;
  const prev = state.cfg;
  state.cfg = { id: c.id, nm: c.nm, kmG: c.kmG, kmE: c.kmE, comb: toFuel(prev?.comb), pr: { ...DEFAULT_PRICES, ...(prev?.pr || {}) } };
  saveConfig();
  show();
});
$('trocar').onclick = () => {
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
    setSave('idle');
    renderOutputs();
    return;
  }
  const k = t.dataset.k;
  if (!k) return;
  if (k === 'data') {
    if (isDateKey(t.value)) {
      loadDraft(t.value);
      draw();
    }
    return;
  }
  if (k === 'dComb') {
    const fuel = toFuel(t.value);
    state.draft.dComb = fuel;
    state.draft.dPr = priceOf(fuel, state.cfg);
    const price = view.querySelector<HTMLInputElement>('[data-k=dPr]');
    if (price) price.value = String(state.draft.dPr);
    const kml = view.querySelector<HTMLInputElement>('[data-k=dKml]');
    if (kml) kml.placeholder = decimal(baseKmPerLiter(fuel, car()));
  } else {
    state.draft[k as DayField] = t.value;
  }
  setSave('idle');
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
  if (b.dataset.promo) {
    const k = b.dataset.promo as PromoField;
    state.promo[k] = true;
    draw();
    view.querySelector<HTMLInputElement>(`[data-k=${k}]`)?.focus();
    return;
  }
  if (b.dataset.tab) {
    state.tab = b.dataset.tab as Tab;
    draw();
    window.scrollTo(0, 0);
    return;
  }
  if (b.dataset.edit) {
    loadDraft(b.dataset.edit);
    state.tab = 'hoje';
    draw();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

view.addEventListener('submit', (e) => {
  e.preventDefault();
  void saveDraft();
});

/* ---------- start ---------- */
state.days = local.loadDays();
state.cfg = local.loadConfig();
show();

// Inside Claude, sync with the artifact database. In a normal browser this does nothing.
void connectClaudeStore().then((store) => {
  cloud = store;
  store?.watch({
    onConfig(cfg: CarConfig) {
      const had = !!state.cfg?.id;
      state.cfg = cfg;
      void local.saveConfig(cfg);
      if (!had) show();
    },
    onDays(days) {
      state.days = days;
      local.saveDays(days);
      if (state.cfg?.id) {
        // Don't redraw while the driver is typing: only refresh the numbers.
        const a = document.activeElement;
        if (a && view.contains(a) && a.matches('input,select')) renderOutputs();
        else draw();
      }
    },
  });
});
