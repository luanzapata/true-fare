import { searchCars } from '../core/cars';
import { decimal } from '../core/format';
import { $ } from './dom';

/** Draws the car list filtered by the search box. */
export function renderCarList(): void {
  const q = $<HTMLInputElement>('busca').value;
  $('lista').innerHTML = searchCars(q)
    .map((c) => `<li><button data-c="${c.id}">${c.nm}<small>${decimal(c.kmG)} km/L na gasolina</small></button></li>`)
    .join('');
}
