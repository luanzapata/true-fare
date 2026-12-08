import { dayLabel, ON_WEEKDAYS, today } from '../core/dates';
import { money } from '../core/format';
import { buildInsights, ENOUGH, type Insights, type WeekdayStats } from '../core/insights';
import { noKmHtml } from './notes';
import { car, state } from './state';

const row = (label: string, value: string, cls = '') => `<div class="a-row"><span>${label}</span><b class="${cls}">${value}</b></div>`;
const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

/** Tells the driver which weekdays tend to pay more, in words instead of numbers. */
function habits(I: Insights): string {
  const { best, bestHour, worst } = I;
  if (!best) return '<div class="a-sec">Salve dias diferentes da semana para descobrir quando você ganha mais.</div>';
  const on = (w: WeekdayStats) => `<b>${ON_WEEKDAYS[w.wd]}</b>`;
  if (best.n < ENOUGH) {
    return `<div class="a-sec"><p class="tip">Por enquanto, seus ganhos estão mais altos ${on(best)}.</p><small class="hint">Ainda são poucos dias. Quanto mais você salvar, mais certo fica.</small></div>`;
  }
  const lines: string[] = [];
  if (bestHour && bestHour.nh >= ENOUGH) {
    lines.push(bestHour.wd === best.wd ? 'É também quando sua hora rende mais.' : `Mas sua hora rende mais ${on(bestHour)}.`);
  }
  if (worst && worst.n >= ENOUGH && worst.avg < best.avg) lines.push(`Os ganhos costumam ser mais baixos ${on(worst)}.`);
  return `<div class="a-sec"><p class="tip">Seus ganhos costumam ser mais altos ${on(best)}.</p>${lines.map((l) => `<p class="lead">${l}</p>`).join('')}</div>`;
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
  return `<div class="a-sec"><h3>Para onde foi o dinheiro</h3><p class="lead">${left}</p>${row('Corridas', money(I.G - I.P))}${I.P ? row('Promoções', money(I.P)) : ''}${cost('Combustível', I.fuel)}${cost('Manutenção', I.man)}${cost('Extras', I.out)}${row('Limpo', money(I.L), I.L < 0 ? 'neg' : '')}${noKmHtml(I.noKm)}</div>`;
}

/** Resumo tab: best weekdays, promotions and where the money went. */
export function summaryHtml(): string {
  const I = buildInsights(state.days, car(), state.sum === 'mes' ? today().slice(0, 7) : '');
  if (!I.n || !I.top) return '<div class="a-sec hint">Nenhum dia com ganho salvo neste período.</div>';
  const records = `${row('Melhor dia', `${dayLabel(I.top.k)} · ${money(I.top.r.L)}`)}${row('Dias rodados', String(I.n))}${I.K ? row('Km rodados', Math.round(I.K).toLocaleString('pt-BR')) + row('Limpo por km', money(I.pk ?? 0), (I.pk ?? 0) < 0 ? 'neg' : '') : ''}`;
  return `${habits(I)}${promotions(I)}${moneyFlow(I)}<div class="a-sec"><h3>Seus números</h3>${records}</div>`;
}
