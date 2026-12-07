import type { Car } from './types';

/** Popular ride-hailing cars in Brazil with average km/L (gasoline, ethanol). */
const RAW: [id: string, name: string, kmG: number, kmE: number][] = [
  ['polo-tsi', 'VW Polo 1.0 TSI', 11.2, 7.8],
  ['polo-mpi', 'VW Polo 1.0', 12.8, 8.9],
  ['virtus', 'VW Virtus', 11.8, 8.2],
  ['gol', 'VW Gol', 12.9, 8.9],
  ['voyage', 'VW Voyage', 12.7, 8.8],
  ['onix', 'Chevrolet Onix', 13.3, 9.2],
  ['onix-plus', 'Chevrolet Onix Plus', 13.2, 9.1],
  ['onix-t', 'Chevrolet Onix Turbo', 12.3, 8.6],
  ['prisma', 'Chevrolet Prisma', 11.4, 7.9],
  ['spin', 'Chevrolet Spin', 9.8, 6.8],
  ['argo', 'Fiat Argo', 13.4, 9.3],
  ['cronos', 'Fiat Cronos', 12.2, 8.5],
  ['mobi', 'Fiat Mobi', 13.6, 9.5],
  ['siena', 'Fiat Grand Siena', 11.3, 7.9],
  ['hb20', 'Hyundai HB20', 13.3, 9.3],
  ['hb20s', 'Hyundai HB20S', 13.1, 9.1],
  ['logan', 'Renault Logan', 12.4, 8.6],
  ['sandero', 'Renault Sandero', 12.6, 8.8],
  ['kwid', 'Renault Kwid', 14.9, 10.4],
  ['yaris', 'Toyota Yaris', 12.3, 8.6],
  ['corolla', 'Toyota Corolla', 11.0, 7.7],
  ['corolla-h', 'Toyota Corolla Hybrid', 16.8, 11.6],
  ['versa', 'Nissan Versa', 11.8, 8.2],
  ['kicks', 'Nissan Kicks', 11.4, 8.0],
  ['city', 'Honda City', 12.4, 8.7],
  ['208', 'Peugeot 208', 13.6, 9.5],
  ['c3', 'Citroën C3', 13.4, 9.3],
  ['renegade', 'Jeep Renegade', 10.7, 7.5],
  ['outro', 'Outro carro', 12, 8.4],
];

export const CARS: Car[] = RAW.map(([id, nm, kmG, kmE]) => ({ id, nm, kmG, kmE }));

/** Removes accents and case so "citroen" finds "Citroën". */
export const plain = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Cars whose name matches the search. "Outro carro" is always listed. */
export function searchCars(query: string, cars: Car[] = CARS): Car[] {
  const q = plain(query.trim());
  return cars.filter((c) => c.id === 'outro' || plain(c.nm).includes(q));
}
