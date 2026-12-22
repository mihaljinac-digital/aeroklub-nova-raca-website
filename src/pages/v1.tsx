/* eslint-disable @next/next/no-img-element */
import Head from "next/head";
import { Instrument_Sans, Saira_Extra_Condensed } from "next/font/google";
import { Film } from "@/features/aircraft/Film";
import type { FilmTheme } from "@/features/aircraft/Scene";
import { PARTS } from "@/features/aircraft/parts";
import { Runway } from "@/features/runway/Runway";
import { Gallery } from "@/features/gallery/Gallery";
import { aircraftFacts, photos, runwayEn, story, storySource } from "@/content/site";
import { initialContent, useContent, type Content } from "@/content/content";
import { loadPublished, loadSiteData } from "@/content/load";
import { asset } from "@/shared/asset";
import { hrDate } from "@/shared/date";
import { Logo } from "@/shared/Logo";
import { Menu } from "@/shared/Menu";
import { ToTop } from "@/shared/ToTop";
import s from "@/styles/v1.module.css";

const display = Saira_Extra_Condensed({ subsets: ["latin", "latin-ext"], weight: ["700", "800"], variable: "--f-display" });
const body = Instrument_Sans({ subsets: ["latin", "latin-ext"], variable: "--f-body" });
const theme: FilmTheme = {
  mode: "zlato", lensBg: "#0a2342", lensLine: "#8fd0ff", accent: "#ff5a3c",
  bands: [[0, "#eadfc9"], [1.45, "#eadfc9"], [1.76, "#a81620"], [3.85, "#a81620"], [4.15, "#0d2036"], [5.12, "#0d2036"], [5.45, "#eadfc9"], [6.5, "#eadfc9"], [10, "#eadfc9"]],
};
/** Puna adresa objave, npr. https://aeroklub.example.hr; potrebna za pregled linka u porukama. */
const SITE = process.env.NEXT_PUBLIC_SITE;
export const getStaticProps = () => ({ props: { initial: { ...initialContent(loadSiteData(), Object.fromEntries(Object.values(photos).map((p) => [p.src.slice(8, -5), [p.w, p.h]]))), ...loadPublished() } } });
const FALLBACK = { slika: photos.naPisti.src, w: photos.naPisti.w, h: photos.naPisti.h };

export default function V1({ initial, prototype }: { initial: Content; prototype?: boolean }) {
  const c = useContent(initial), tel = `tel:${c.kontakt.telefon.replace(/[^+\d]/g, "")}`;
  const [lead, ...rest] = [...c.novosti].sort((a, b) => b.datum.localeCompare(a.datum)), groups = [...new Set(c.linkovi.map((l) => l.grupa))];
  return (
    <>
      <Head><title>Aeroklub Nova Rača</title><meta name="description" content="Aeroklub Nova Rača: pista 05/23, Beechcraft Sierra N670ML i ekipa koja je vratila letenje u Novu Raču." /><meta name="theme-color" content="#eadfc9" />
        <meta property="og:type" content="website" /><meta property="og:locale" content="hr_HR" /><meta property="og:site_name" content="Aeroklub Nova Rača" /><meta property="og:title" content={c.uvod.naslov} /><meta property="og:description" content="Pista 05/23, Beechcraft Sierra N670ML i ekipa koja je vratila letenje." />
        {SITE && <><link rel="canonical" href={`${SITE}/`} /><meta property="og:url" content={`${SITE}/`} /><meta property="og:image" content={`${SITE}/og.jpg`} /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta name="twitter:card" content="summary_large_image" /></>}</Head>
      <Film rendered theme={theme} className={`${s.page} ${display.variable} ${body.variable}`} heroTone="light"
        header={() => <header className={s.header}><a href="#film" className={s.brand} aria-label="Aeroklub Nova Rača, početak"><Logo /><span>Aeroklub Nova Rača</span></a>{prototype && <span className={s.proto}>Prototip, dorađujemo</span>}<Menu className={s.menu} /></header>}
        hero={<div className={s.hero}><h1>{c.uvod.naslov}</h1><p>{c.uvod.tekst}</p></div>}
        finale={<div className={s.finale}><h2>Vidimo se na pisti.</h2><a className={s.cta} href={tel}>Nazovi klub</a></div>}
        content={<>
          <section id="avion" className={s.plane}>
            <p className={s.reg} aria-hidden="true">N670ML</p>
            <div className={s.planeGrid}>
              <img src={asset(photos.uzPistu.src)} alt={photos.uzPistu.alt} width={photos.uzPistu.w} height={photos.uzPistu.h} loading="lazy" />
              <div><h2>Sierra iz 1970.</h2><p>Četverosjed s uvlačivim trapom, prostranom kabinom i motorom od 200 konja. U Novoj Rači ima svoj dom i svoju pistu.</p>
                <dl className={s.facts}>{aircraftFacts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
            </div>
            <details className={s.parts}><summary>Svi dijelovi iz 3D prikaza</summary><dl>{PARTS.map((p) => <div key={p.id}><dt>{p.title}</dt><dd>{p.text}</dd></div>)}</dl><p>Ilustrativni prikaz, nije tehnička dokumentacija.</p></details>
          </section>
          <section id="pista" className={s.runway}><h2>595 metara dobrodošlice</h2><Runway />
            <dl className={s.pilot}>{c.pista.map((r, i) => <div key={i}><dt>{r.naziv}</dt><dd>{r.vrijednost}</dd></div>)}</dl>
            <p className={s.en} lang="en">{runwayEn}</p></section>
          <section id="prica" className={s.story}><h2>Pista koja se nije dala</h2>
            <ol>{story.map((x) => <li key={x.title} data-photo={x.photo ? "" : undefined}>{x.photo && <img src={asset(x.photo.src)} alt={x.photo.alt} width={x.photo.w} height={x.photo.h} loading="lazy" />}<div><span>{x.year}</span><h3>{x.title}</h3><p>{x.text}</p></div></li>)}</ol>
            <p className={s.source}>Povijest prema članku: <a href={storySource.href} target="_blank" rel="noopener noreferrer">{storySource.label}</a></p></section>
          {lead && <section id="novosti" className={s.news}><h2>S piste</h2>
            <div className={s.newsGrid}><article className={s.leadNews}><img src={asset(lead.slika || FALLBACK.slika)} alt="" width={lead.slika ? lead.w : FALLBACK.w} height={lead.slika ? lead.h : FALLBACK.h} loading="lazy" /><time dateTime={lead.datum}>{hrDate(lead.datum)}</time><h3>{lead.naslov}</h3><p>{lead.tekst}</p></article>
              <div>{rest.map((n, i) => <article key={`${n.datum}-${i}`}>{n.slika && <img src={asset(n.slika)} alt="" width={n.w} height={n.h} loading="lazy" className={s.newsImg} />}<time dateTime={n.datum}>{hrDate(n.datum)}</time><h3>{n.naslov}</h3><p>{n.tekst}</p></article>)}</div></div></section>}
          {c.clanovi.length > 0 && <section id="clanovi" className={s.crew}><h2>Ekipa</h2><ul>{c.clanovi.map((m, i) => <li key={i}><strong>{m.ime}</strong>{m.uloga && <span>{m.uloga}</span>}{m.sati && <span className={s.hours} title="Sati letenja">{Number(m.sati).toLocaleString("hr-HR")} h</span>}</li>)}</ul></section>}
          {c.galerija.length > 0 && <section id="galerija" className={s.gallery}><h2>Iz zraka i sa zemlje</h2><Gallery className={s.mosaic} photos={c.galerija.map((g) => ({ src: g.slika, alt: g.opis, w: g.w, h: g.h }))} /></section>}
          <section id="kontakt" className={s.contact}><div><h2>Dođi letjeti.</h2><p>{c.kontakt.tekst}</p><a className={s.big} href={tel}>{c.kontakt.telefon}</a><a className={s.big} href={`mailto:${c.kontakt.email}`}>{c.kontakt.email}</a></div>
            <div className={s.links}>{groups.map((g) => <div key={g}><h3>{g} linkovi</h3><ul>{c.linkovi.filter((l) => l.grupa === g).map((l, i) => <li key={i}><a href={l.adresa} target="_blank" rel="noopener noreferrer">{l.naziv}</a></li>)}</ul></div>)}</div></section>
        </>} />
      <ToTop className={s.toTop} />
    </>
  );
}
