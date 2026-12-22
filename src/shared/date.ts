export const hrDate = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d}. ${m}. ${y}.`; };
