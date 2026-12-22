import type { Callout } from "./Scene";
export type Chapter = { id: string; from: number; to: number; title: string; text: string; tone: "light" | "dark" };
/** tone: light = svijetao tekst na tamnom prizoru. */
export const CHAPTERS: Chapter[] = [
  { id: "propeler", from: 0.98, to: 1.5, title: "Slijedi propeler.", text: "Odvojio se od aviona i sad vodi priču. Dva kraka, a iza njih 200 konjskih snaga.", tone: "dark" },
  { id: "nos", from: 1.74, to: 2.2, title: "Ravno u srce.", text: "Kroz nos aviona, istim putem kojim ulazi zrak za hlađenje motora.", tone: "light" },
  { id: "motor", from: 2.78, to: 3.88, title: "Četiri cilindra. 200 konja.", text: "Lycoming IO-360, rastavljen na sklopove. Prijeđi preko dijela i saznaj čemu služi.", tone: "light" },
  { id: "kabina", from: 4.24, to: 4.62, title: "Tvoje mjesto.", text: "Kroz motor ravno u kabinu. Četiri sjedala, pogled na sve strane.", tone: "light" },
  { id: "kostur", from: 4.7, to: 5.12, title: "Bez oplate.", text: "Okviri, uzdužnice i sajle koje u letu nitko ne vidi.", tone: "light" },
  { id: "dijelovi", from: 5.5, to: 6.12, title: "Svaki dio ima posao.", text: "Krila nose, spremnici hrane motor, trap čeka slijetanje.", tone: "dark" },
  { id: "spreman", from: 7.22, to: 8, title: "Sklopljen. Upaljen. Spreman.", text: "Propeler se vratio na svoje mjesto. Sad je red na pistu.", tone: "light" },
];
export const CALLOUTS: Callout[] = [
  ...["cilindri", "usis", "ispuh", "ulje", "paljenje"].map((part) => ({ part, from: 3.02, to: 3.8 })),
  ...["krilo", "gorivo", "kabina", "ploca", "trap"].map((part) => ({ part, from: 5.55, to: 6.05, wide: part === "kabina" || part === "gorivo" })),
];

/** Renderirani film: u kabini se kamera okrene prema ploči pa unatraške prolazi kroz kostur. */
const REEL: Record<string, Partial<Chapter>> = {
  kabina: { from: 4.52, to: 4.84, text: "Kroz motor ravno u kabinu. Četiri sjedala i svi instrumenti pred tobom." },
  kostur: { from: 4.9, to: 5.2 }, dijelovi: { from: 5.58, to: 6.14 },
};
export const REEL_CHAPTERS: Chapter[] = CHAPTERS.map((c) => ({ ...c, ...REEL[c.id] }));
export const REEL_CALLOUTS: Callout[] = [...CALLOUTS.slice(0, 5), ...["krilo", "gorivo", "kabina", "ploca", "trap"].map((part) => ({ part, from: 5.6, to: 6.06, wide: part === "kabina" || part === "gorivo" }))];
