import { WEEKDAY_NAMES, dayLabel, today } from '../core/dates';
import { money } from '../core/format';
import { buildInsights, type Insights, type WeekdayStats } from '../core/insights';
import { car, state } from './state';

const row = (label: string, value: string, cls = '') => `<div class="a-row"><span>${label}</span><b class="${cls}">${value}</b></div>`;
const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;
const plural = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

function weekdayRow(w: WeekdayStats, I: Insights, max: number): string {
  const width = w.avg > 0 ? Math.max(2, (w.avg / max) * 100) : 0;
  const detail = w.n ? `${plural(w.n)}${w.ph != null ? ` · ${money(w.ph)}/h` : ''}` : 'sem dados';
  return `<li class="${w === I.best ? 'best' : ''}"><span>${WEEKDAY_NAMES[w.wd]}</span><b class="${w.avg < 0 ? 'neg' : ''}">${w.n ? money(w.avg) : '–'}</b><i><i style="width:${width}%"></i></i><small>${detail}</small></li>`;
}

function headline(I: Insights): string {
  const { best, bestHour } = I;
  if (!best) return '<div class="a-sec">Salve dias diferentes da semana para descobrir em qual você ganha mais.</div>';
  const hour = bestHour ? row('Melhor por hora', `${WEEKDAY_NAMES[bestHour.wd]} · ${money(bestHour.ph!)}/h`) : '';
  const few = best.n < 3 ? '<small class="hint">Ainda são poucos dias. Quanto mais você salvar, mais certo fica.</small>' : '';
  return `<div class="a-sec"><small class="hint">Seu melhor dia da semana</small><div class="a-big">${WEEKDAY_NAMES[best.wd]}</div>${row('Média limpa', money(best.avg), best.avg < 0 ? 'neg' : '')}${hour}${few}</div>`;
}

function promotions(I: Insights): string {
  if (!I.P) return '<div class="a-sec"><h3>Promoções</h3><small class="hint">Nenhuma promoção neste período.</small></div>';
  const [uber, n99] = I.promoByApp;
  return `<div class="a-sec"><h3>Promoções</h3>${row('Total', money(I.P))}${row('Uber', money(uber))}${row('99', money(n99))}${row('Dias com promoção', String(I.promoDays))}${row('Parte do seu ganho', percent(I.P, I.G))}</div>`;
}

function moneyFlow(I: Insights): string {
  const left =
    I.L < 0
      ? 'Os gastos passaram dos ganhos neste período.'
      : `De cada R$ 100 que entram, sobram <b>${money((I.L / I.G) * 100)}</b>.`;
  const cost = (label: string, v: number) => (v ? row(label, `− ${money(v)}`) : '');
  return `<div class="a-sec"><h3>Para onde foi o dinheiro</h3><p class="lead">${left}</p>${row('Corridas', money(I.G - I.P))}${I.P ? row('Promoções', money(I.P)) : ''}${cost('Combustível', I.fuel)}${cost('Manutenção', I.man)}${cost('Extras', I.out)}${row('Limpo', money(I.L), I.L < 0 ? 'neg' : '')}</div>`;
}

/** Resumo tab: best weekdays, promotions and where the money went. */
export function summaryHtml(): string {
  const I = buildInsights(state.days, car(), state.sum === 'mes' ? today().slice(0, 7) : '');
  if (!I.n || !I.top) return '<div class="a-sec hint">Nenhum dia com ganho salvo neste período.</div>';
  const max = Math.max(...I.week.map((w) => w.avg));
  const week = I.week.map((w) => weekdayRow(w, I, max)).join('');
  const records = `${row('Melhor dia', `${dayLabel(I.top.k)} · ${money(I.top.r.L)}`)}${row('Dias rodados', String(I.n))}${I.K ? row('Km rodados', Math.round(I.K).toLocaleString('pt-BR')) + row('Limpo por km', money(I.L / I.K), I.L < 0 ? 'neg' : '') : ''}`;
  return `${headline(I)}<div class="a-sec"><h3>Média limpa por dia da semana</h3><ul class="week">${week}</ul></div>${promotions(I)}${moneyFlow(I)}<div class="a-sec"><h3>Seus números</h3>${records}</div>`;
}
