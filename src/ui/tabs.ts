import { appsWithoutKm, compareApps, noRides, onlyCosts, rateNet, summarizeMonth, type Comparison } from '../core/calc';
import { dayLabel, today } from '../core/dates';
import { money, moneyShort } from '../core/format';
import { dateField, fuelSelect, hoursFields, numberField as field, promoField } from './fields';
import { out } from './dom';
import { noKmHtml } from './notes';
import { summaryHtml } from './summary';
import { car, draftResult, monthSummary, shownMonth, state, type SaveStatus, type Tab } from './state';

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

/** Delete button of a saved day. Asks first, because there is no undo. */
function deleteHtml(): string {
  const key = state.draft.data;
  if (!state.days[key]) return '';
  return state.deleting
    ? `<div class="a-sec ask" role="alert"><p class="lead">Apagar ${dayLabel(key)}? Não dá para desfazer.</p><div class="g2"><button type="button" data-del="no">Cancelar</button><button type="button" class="danger" data-del="yes">Apagar</button></div></div>`
    : '<button type="button" class="add" data-del="ask">Apagar este dia</button>';
}

/** "Hoje", or the date when the form has another day. */
const dayTitle = () => (state.draft.data === today() ? 'Hoje' : dayLabel(state.draft.data));

/** Asks before opening another day over unsaved changes. */
function leavingHtml(): string {
  const { leavingTo, draft } = state;
  return leavingTo
    ? `<div class="a-sec ask" role="alert"><p class="lead">O que você mudou em ${dayLabel(draft.data)} ainda não foi salvo. Descartar e abrir ${dayLabel(leavingTo)}?</p><div class="g2"><button type="button" data-leave="no">Continuar aqui</button><button type="button" class="danger" data-leave="yes">Descartar</button></div></div>`
    : '';
}

const offButton = () =>
  `<button type="button" class="add" data-off data-o="off">${state.off ? 'Rodei neste dia' : 'Não rodei, só tive gasto'}</button>`;

/** Uber, 99 and fuel: hidden on a day without rides. */
const ridesHtml = () => `
      <div class="a-sec"><h3><span class="a-pill" style="background:#000;color:#fff">Uber</span></h3><div class="g2">${field('uG')}${field('uK')}${hoursFields('uH')}</div><p class="warn" data-o="km0"></p>${promoField('uP')}</div>
      <div class="a-sec"><h3><span class="a-pill" style="background:#ffc800;color:#000">99</span></h3><div class="g2">${field('nG')}${field('nK')}${hoursFields('nH')}</div><p class="warn" data-o="km1"></p>${promoField('nP')}</div>
      <div class="a-sec"><h3>Combustível</h3>${fuelSelect('Tipo')}<div class="g2" style="margin-top:8px">${field('dPr')}${field('dKml')}</div></div>`;

/* ---------- Hoje: daily form + floating net total ---------- */
const todayHtml = () => `<div class="a-h">${dayTitle()}</div><form data-form novalidate>
      <div class="a-sec">${dateField()}${offButton()}</div>${leavingHtml()}${state.off ? '' : ridesHtml()}
      <div class="a-sec"><h3>Gastos</h3>${state.off ? '<p class="hint">Entra no limpo do mês, sem contar como dia rodado.</p>' : ''}<div class="g2">${field('dMan')}${field('dOut')}</div></div>${deleteHtml()}
      <div class="a-float"><div><div><small data-o="flab">Limpo do dia</small><b data-o="L"></b></div><button data-o="save" aria-live="polite"></button></div></div></form>`;

const plural = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

/** Backup section: download, restore and the confirmation before replacing days. */
function backupHtml(): string {
  const { restore, backupNote } = state;
  let body: string;
  if (restore) {
    const keys = Object.keys(restore.days);
    const same = keys.filter((k) => state.days[k]).length;
    const warn = same ? ` ${same === 1 ? '1 dia já está aqui e será trocado' : `${same} já estão aqui e serão trocados`} pelo que está no backup.` : '';
    body = `<p class="lead" role="alert">Este backup tem ${plural(keys.length)}.${warn}</p><div class="g2"><button type="button" data-backup="cancel">Cancelar</button><button type="button" class="main" data-backup="apply">Restaurar</button></div>`;
  } else {
    body = `<p class="hint">Seus dias ficam salvos no navegador. Baixe uma cópia e guarde fora do celular, no Drive ou no WhatsApp, para não perder.</p><div class="g2"><button type="button" data-backup="save"${Object.keys(state.days).length ? '' : ' disabled'}>Baixar</button><button type="button" data-backup="open">Restaurar</button></div>`;
  }
  return `<div class="a-sec"><h3>Backup</h3>${body}<p class="note" role="status">${backupNote}</p></div>`;
}

/* ---------- Mês: month total and saved days ---------- */
const monthHtml = () => `<div class="a-h a-month"><button type="button" data-month="prev" aria-label="Mês anterior">‹</button><span data-o="mnome" aria-live="polite"></span><button type="button" data-month="next" aria-label="Próximo mês">›</button></div><div data-o="mes"></div>${backupHtml()}`;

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
  out('flab', (t) => (t.textContent = state.note || (r.H ? `Limpo · ${money(rateNet(r.apps, 'h') / r.H)}/h` : 'Limpo do dia')));
  // Once there are rides typed, hiding them would be confusing.
  out('off', (t) => (t.hidden = !state.off && !noRides(r)));
  const noKm = appsWithoutKm(r);
  r.apps.forEach((a, i) => out(`km${i}`, (t) => (t.textContent = noKm.includes(a) ? 'Sem o km, o combustível não é descontado.' : '')));
  const { month, prev, next } = shownMonth();
  const S = summarizeMonth(state.days, car(), month);
  const year = month.slice(0, 4);
  out('mnome', (t) => (t.textContent = year === today().slice(0, 4) ? S.nome : `${S.nome} ${year}`));
  document.querySelectorAll<HTMLButtonElement>('#view [data-month]').forEach((b) => (b.disabled = !(b.dataset.month === 'prev' ? prev : next)));
  out('mes', (t) => {
    const days = S.rs.length
      ? S.rs
          .map(
            ({ k, r }) =>
              `<div class="a-row"><span>${dayLabel(k)}${onlyCosts(r) ? ' <small class="hint">só gasto</small>' : ''}</span><span><b class="${r.L < 0 ? 'neg' : ''}">${money(r.L)}</b> <button type="button" data-edit="${k}" style="min-height:32px;padding:0 10px;font-size:13px;margin-left:6px">Editar</button></span></div>`,
          )
          .join('')
      : '<span style="color:var(--mut)">Nenhum dia salvo neste mês.</span>';
    const promo = S.P ? `<div class="a-row"><span>Ganho em corridas</span><b>${money(S.G - S.P)}</b></div><div class="a-row"><span>Ganho em promoções</span><b>${money(S.P)}</b></div>` : '';
    t.innerHTML = `<div class="a-sec"><small style="color:var(--mut)">Limpo no mês</small><div class="a-big${S.L < 0 ? ' neg' : ''}">${moneyShort(S.L)}</div>${promo}<div class="a-row"><span>Dias rodados</span><b>${S.n}</b></div><div class="a-row"><span>Média por dia</span><b>${S.n ? money(S.L / S.n) : '–'}</b></div><div class="a-row"><span>Por hora</span><b>${S.ph != null ? money(S.ph) : '–'}</b></div>${noKmHtml(S.noKm)}</div><div class="a-sec">${days}</div>`;
  });

  out('res', (t) => (t.innerHTML = summaryHtml()));

  const C = compareApps(state.per === 'dia' ? [r] : M.rs.map((x) => x.r));
  const anyPromo = C.A.some((a) => a.p);
  out('cmp', (t) => {
    const cards = C.A.map(
      (a, i) =>
        `<div class="${i === C.w ? 'win' : ''}"><span class="a-pill" style="${i ? 'background:#ffc800;color:#000' : 'background:#000;color:#fff'}">${a.nm}</span><b style="margin-top:8px">${a.ph != null ? money(a.ph) : '–'}</b><small style="color:var(--mut)">por hora</small><div class="a-row"><span>Limpo</span><b style="font-size:15px">${money(a.l)}</b></div><div class="a-row"><span>Por km</span><b style="font-size:15px">${a.pk != null ? money(a.pk) : '–'}</b></div>${anyPromo ? `<div class="a-row"><span>Promoção</span><b style="font-size:15px">${money(a.p)}</b></div>` : ''}</div>`,
    ).join('');
    t.innerHTML = `<div class="a-vs">${cards}</div><div class="a-sec" style="margin-top:10px">${verdict(C, state.per === 'mes' ? 'neste mês' : state.draft.data === today() ? 'hoje' : `no dia ${dayLabel(state.draft.data).slice(-5)}`)}</div>`;
  });
}
