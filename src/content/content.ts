import { useEffect, useState } from "react";
import { contact, gallery, links, runway } from "./site";
import type { SiteData } from "./load";

/** Slika: w i h su u pikselima, da stranica ne skače dok se učitava. */
export type Img = { slika: string; w: number; h: number };
export type Content = {
  uvod: { naslov: string; tekst: string };
  novosti: ({ naslov: string; datum: string; tekst: string } & Partial<Img>)[];
  clanovi: { ime: string; uloga: string; sati?: string }[];
  galerija: ({ opis: string } & Img)[];
  pista: { naziv: string; vrijednost: string }[];
  linkovi: { grupa: string; naziv: string; adresa: string }[];
  kontakt: { telefon: string; email: string; tekst: string };
};

/** Početni sadržaj, ugrađen u stranicu pri buildu. */
export const initialContent = ({ members, news }: SiteData, size: Record<string, [number, number]>): Content => ({
  uvod: { naslov: "Nova Rača ponovno leti.", tekst: "Obnovljena pista, domaća ekipa i Beechcraft Sierra N670ML. Prijeđi preko aviona i zaviri ispod oplate." },
  novosti: news.map((n) => ({ naslov: n.title, datum: n.date, tekst: n.message, ...(n.image ? { slika: `/photos/${n.image}.webp`, w: size[n.image][0], h: size[n.image][1] } : {}) })),
  clanovi: members.map((m) => ({ ime: m.name, uloga: m.role })),
  galerija: gallery.map((g) => ({ slika: g.src, opis: g.alt, w: g.w, h: g.h })),
  pista: runway.map(([naziv, vrijednost]) => ({ naziv, vrijednost })),
  linkovi: Object.entries(links).flatMap(([grupa, l]) => l.map(([naziv, adresa]) => ({ grupa, naziv, adresa }))),
  kontakt: { telefon: contact.phone, email: contact.email, tekst: "Za posjet, slijetanje ili učlanjenje nazovi ili piši. Dogovor je brži od obrasca." },
});

/** Na hostingu s uređivanjem (NEXT_PUBLIC_CMS) svježi sadržaj dolazi iz datoteke koju sprema /uredi. */
export function useContent(initial: Content): Content {
  const [c, setC] = useState(initial);
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_CMS) return;
    let off = false;
    fetch("/sadrzaj/sadrzaj.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((d: Partial<Content> | null) => {
      if (off || !d) return;
      const next = { ...initial } as Record<string, unknown>;
      for (const [k, v] of Object.entries(initial)) { const x = (d as Record<string, unknown>)[k]; if (x && Array.isArray(x) === Array.isArray(v)) next[k] = x; }
      setC(next as Content);
    }).catch(() => { /* ostaje ugrađeni sadržaj */ });
    return () => { off = true; };
  }, [initial]);
  return c;
}
