/** Vremenska crta filma, bez ovisnosti o three.js. T = 0..7.8; završno polijetanje je T = 8..9.4. */
export const FILM_END = 7.8;
export const FINALE = [8, 9.4] as const;
export const seg = (t: number, a: number, b: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
