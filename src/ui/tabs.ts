import { compareApps, type Comparison } from '../core/calc';
import { dayLabel } from '../core/dates';
import { money, moneyShort } from '../core/format';
import { dateField, fuelSelect, hoursFields, numberField as field, promoField } from './fields';
import { out } from './dom';
import { summaryHtml } from './summary';
import { draftResult, monthSummary, state, type SaveStatus, type Tab } from './state';

const ICONS: Record<Tab, string> = {
  hoje: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  mes: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  cmp: '<path d="M6 20V10M12 20V4M18 20v-7"/>',
  res: '<path d="M4 17l5-6 4 4 7-9M15 6h5v5"/>',
};
const TABS: [Tab, string][] = [
  ['hoje', 'Hoje'],
  ['mes', 'Mês'],
  ['cmp', 'Comparar'],
  ['res', 'Resumo'],
];

const SAVE_LABELS: Record<SaveStatus, string> = { idle: 'Salvar', saving: 'Salvando…', saved: 'Salvo ✓', error: 'Tentar de novo' };

function tabBar(): string {
  const buttons = TABS.map(
    ([k, l]) =>
      `<button type="button" data-tab="${k}" aria-pressed="${state.tab === k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${ICONS[k]}</svg>${l}</button>`,
  ).join('');
  return `<nav class="a-tabs"><div>${buttons}</div></nav>`;
}

const periodToggle = () =>
  `<button data-p="dia" aria-pressed="${state.per === 'dia'}">Dia</button><button data-p="mes" aria-pressed="${state.per === 'mes'}">Mês</button>`;

/* ---------- Hoje: daily form + floating net total ---------- */
const todayHtml = () => `<div class="a-h">Hoje</div><form data-form novalidate>
      <div class="a-sec">${dateField()}</div>
      <div class="a-sec"><h3><span class="a-pill" style="background:#000;color:#fff">Uber</span></h3><div class="g2">${field('uG')}${field('uK')}${hoursFields('uH')}</div>${promoField('uP')}</div>
      <div class="a-sec"><h3><span class="a-pill" style="background:#ffc800">99</span></h3><div class="g2">${field('nG')}${field('nK')}${hoursFields('nH')}</div>${promoField('nP')}</div>
      <div class="a-sec"><h3>Combustível</h3>${fuelSelect('Tipo')}<div class="g2" style="margin-top:8px">${field('dPr')}${field('dKml')}</div></div>
      <div class="a-sec"><h3>Gastos</h3><div class="g2">${field('dMan')}${field('dOut')}</div></div>
      <div class="a-float"><div><div><small data-o="flab">Limpo do dia</small><b data-o="L"></b></div><button data-o="save" aria-live="polite"></button></div></div></form>`;

/* ---------- Mês: month total and saved days ---------- */
const monthHtml = () => `<div class="a-h" data-o="mnome"></div><div data-o="mes"></div>`;

/* ---------- Comparar: Uber x 99 ---------- */
const compareHtml = () =>
  `<div class="a-h">Uber x 99</div><div class="seg" data-per style="margin-bottom:12px">${periodToggle()}</div><div data-o="cmp"></div>`;

/* ---------- Resumo: weekdays, promotions and costs ---------- */
const summaryTab = () =>
  `<div class="a-h">Resumo</div><div class="seg" style="margin-bottom:12px"><button data-sum="mes" aria-pressed="${state.sum === 'mes'}">Este mês</button><button data-sum="tudo" aria-pressed="${state.sum === 'tudo'}">Tudo</button></div><div data-o="res"></div>`;

const BODIES: Record<Tab, () => string> = { hoje: todayHtml, mes: monthHtml, cmp: compareHtml, res: summaryTab };

export function viewHtml(): string {
  return BODIES[state.tab]() + tabBar();
}

function verdict(C: Comparison, when: string): string {
  return C.w >= 0
    ? `${when[0].toUpperCase() + when.slice(1)}, a <b>${C.A[C.w].nm}</b> deixou <b>${money(C.diff)}</b> a mais por hora.`
    : `Coloque as horas dos dois apps para comparar ${when}.`;
}

/** Fills every output slot with fresh numbers, without redrawing the form. */
export function renderOutputs(): void {
  const r = draftResult();
  const M = monthSummary();

  out('L', (t) => {
    t.textContent = money(r.L);
    t.classList.toggle('neg', r.L < 0);
  });
  out('save', (t) => {
    t.textContent = SAVE_LABELS[state.save];
    t.dataset.status = state.save;
  });
  out('flab', (t) => (t.textContent = state.note || (r.H ? `Limpo · ${money(r.L / r.H)}/h` : 'Limpo do dia')));
  out('mnome', (t) => (t.textContent = M.nome));
  out('mes', (t) => {
    const days = M.n
      ? M.rs
          .map(
            ({ k, r }) =>
              `<div class="a-row"><span>${dayLabel(k)}</span><span><b class="${r.L < 0 ? 'neg' : ''}">${money(r.L)}</b> <button type="button" data-edit="${k}" style="min-height:32px;padding:0 10px;font-size:13px;margin-left:6px">Editar</button></span></div>`,
          )
          .join('')
      : '<span style="color:var(--mut)">Nenhum dia salvo ainda.</span>';
    const promo = M.P ? `<div class="a-row"><span>Ganho em corridas</span><b>${money(M.G - M.P)}</b></div><div class="a-row"><span>Ganho em promoções</span><b>${money(M.P)}</b></div>` : '';
    t.innerHTML = `<div class="a-sec"><small style="color:var(--mut)">Limpo no mês</small><div class="a-big${M.L < 0 ? ' neg' : ''}">${moneyShort(M.L)}</div>${promo}<div class="a-row"><span>Dias rodados</span><b>${M.n}</b></div><div class="a-row"><span>Média por dia</span><b>${M.n ? money(M.L / M.n) : '–'}</b></div><div class="a-row"><span>Por hora</span><b>${M.H ? money(M.L / M.H) : '–'}</b></div></div><div class="a-sec">${days}</div>`;
  });

  out('res', (t) => (t.innerHTML = summaryHtml()));

  const C = compareApps(state.per === 'dia' ? [r] : M.rs.map((x) => x.r));
  const anyPromo = C.A.some((a) => a.p);
  out('cmp', (t) => {
    const cards = C.A.map(
      (a, i) =>
        `<div class="${i === C.w ? 'win' : ''}"><span class="a-pill" style="${i ? 'background:#ffc800' : 'background:#000;color:#fff'}">${a.nm}</span><b style="margin-top:8px">${a.ph != null ? money(a.ph) : '–'}</b><small style="color:var(--mut)">por hora</small><div class="a-row"><span>Limpo</span><b style="font-size:15px">${money(a.l)}</b></div><div class="a-row"><span>Por km</span><b style="font-size:15px">${a.pk != null ? money(a.pk) : '–'}</b></div>${anyPromo ? `<div class="a-row"><span>Promoção</span><b style="font-size:15px">${money(a.p)}</b></div>` : ''}</div>`,
    ).join('');
    t.innerHTML = `<div class="a-vs">${cards}</div><div class="a-sec" style="margin-top:10px">${verdict(C, state.per === 'dia' ? 'hoje' : 'neste mês')}</div>`;
  });
}
