/** Warns that some days have rides but no km, so the net is higher than it should be. */
export const noKmHtml = (days: number): string =>
  days ? `<p class="warn">${days === 1 ? '1 dia tem ganho sem km' : `${days} dias têm ganho sem km`}: falta descontar combustível.</p>` : '';
