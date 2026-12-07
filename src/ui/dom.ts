export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

/** Updates every output slot (`data-o="name"`) inside the main view. */
export function out(name: string, fn: (el: HTMLElement) => void): void {
  document.querySelectorAll<HTMLElement>(`#view [data-o="${name}"]`).forEach(fn);
}
