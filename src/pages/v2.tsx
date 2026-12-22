/* eslint-disable @next/next/no-img-element */
import Head from "next/head";
import { Overpass, Overpass_Mono } from "next/font/google";
import { Film } from "@/features/aircraft/Film";
import { CHAPTERS } from "@/features/aircraft/chapters";
import type { FilmTheme } from "@/features/aircraft/Scene";
import { PARTS } from "@/features/aircraft/parts";
import { Runway } from "@/features/runway/Runway";
import { Gallery } from "@/features/gallery/Gallery";
import { aircraftFacts, contact, links, photos, runway, runwayEn, story, storySource } from "@/content/site";
import { loadSiteData, type SiteData } from "@/content/load";
import { asset } from "@/shared/asset";
import { hrDate } from "@/shared/date";
import { Logo } from "@/shared/Logo";
import { Menu } from "@/shared/Menu";
import s from "@/styles/v2.module.css";

const sans = Overpass({ subsets: ["latin", "latin-ext"], variable: "--f-sans" });
const mono = Overpass_Mono({ subsets: ["latin", "latin-ext"], variable: "--f-mono" });
const theme: FilmTheme = {
  mode: "nacrt", lensBg: "#e9eef2", lensLine: "#1c5fa8", accent: "#ffb000",
  bands: [[0, "#0a2a52"], [1.4, "#0a2a52"], [2.2, "#04101f"], [3.9, "#04101f"], [4.3, "#0a2a52"], [5.1, "#071d3a"], [5.5, "#0d3566"], [6.6, "#0a2a52"], [10, "#0a2a52"]],
};
const STEPS = [{ id: "hero", t: 0, label: "Nacrt" }, ...CHAPTERS.map((c) => ({ id: c.id, t: (c.from + Math.min(c.to, 7.8)) / 2, label: { propeler: "Propeler", nos: "Usisnik", motor: "Motor", kostur: "Kostur", kabina: "Kabina", dijelovi: "Dijelovi", spreman: "Polijetanje" }[c.id] ?? c.id }))];
const jump = (t: number) => { const f = document.getElementById("film"); if (f) scrollTo({ top: f.offsetTop + (t / 7.8) * (f.offsetHeight - innerHeight) }); };
export const getStaticProps = () => ({ props: loadSiteData() });

export default function V2({ members, news }: SiteData) {
  return (
    <>
      <Head><title>Aeroklub Nova Rača</title><meta name="description" content="Aeroklub Nova Rača: tehnički nacrt aviona N670ML, pista 05/23 i ljudi koji lete iz Nove Rače." /><meta name="theme-color" content="#0a2a52" /></Head>
      <Film theme={theme} className={`${s.page} ${sans.variable} ${mono.variable}`} heroTone="light" chapterTone="light"
        header={() => <header className={s.header}><a href="#film" className={s.brand} aria-label="Aeroklub Nova Rača, početak"><Logo /></a><Menu className={s.menu} /><a className={s.call} href={`tel:${contact.tel}`}>{contact.phone}</a></header>}
        overlay={(st) => <>
          <div className={s.frame} aria-hidden="true" />
          <nav className={s.steps} aria-label="Poglavlja nacrta">{STEPS.map((x) => <button key={x.id} type="button" aria-current={st.chapter === x.id ? "step" : undefined} onClick={() => jump(x.t)}><i />{x.label}</button>)}</nav>
          <dl className={s.block} data-off={st.chapter !== "hero" || undefined}><div><dt>Zrakoplov</dt><dd>N670ML</dd></div><div><dt>Tip</dt><dd>Beechcraft A24R</dd></div><div><dt>Raspon</dt><dd>9,98 m</dd></div><div><dt>Duljina</dt><dd>7,85 m</dd></div></dl>
        </>}
        hero={<div className={s.hero}><h1>Od nacrta do neba</h1><p>Avion Aerokluba Nova Rača, liniju po liniju. Prijeđi preko crteža i otkrij što je unutra.</p></div>}
        finale={<div className={s.finale}><h2>Nacrt je gotov. Letimo.</h2><a href="#kontakt">Javi se klubu</a></div>}
        content={<>
          <section id="avion" className={s.plane}><div className={s.sheet}><h2>N670ML</h2><p>Beechcraft A24R Sierra iz 1970. Četverosjed s motorom od 200 konja i trapom koji se uvlači.</p></div>
            <figure><img src={asset(photos.zalazak.src)} alt={photos.zalazak.alt} width={photos.zalazak.w} height={photos.zalazak.h} loading="lazy" /><figcaption>7,85 m</figcaption></figure>
            <dl className={s.specs}>{aircraftFacts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <details className={s.parts}><summary>Popis dijelova</summary><table><tbody>{PARTS.map((p) => <tr key={p.id}><th scope="row">{p.title}</th><td>{p.text}</td></tr>)}</tbody></table><p>Ilustrativni prikaz, nije tehnička dokumentacija.</p></details></section>
          <section id="pista" className={s.runway}><div className={s.rwyHead}><h2>Pista 05/23</h2><p lang="en">{runwayEn}</p></div><Runway /><dl className={s.pilot}>{runway.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
          <section id="prica" className={s.story}><h2>Revizije kroz pola stoljeća</h2><ol>{story.map((x) => <li key={x.title}><span>{x.year}</span><div><h3>{x.title}</h3><p>{x.text}</p></div>{x.photo ? <img src={asset(x.photo.src)} alt={x.photo.alt} width={x.photo.w} height={x.photo.h} loading="lazy" /> : <b aria-hidden="true" />}</li>)}</ol><p className={s.source}>Povijest prema članku: <a href={storySource.href} target="_blank" rel="noopener noreferrer">{storySource.label}</a></p></section>
          <section id="novosti" className={s.news}><h2>Dnevnik letenja</h2><table><thead><tr><th>Datum</th><th>Događaj</th><th>Bilješka</th></tr></thead><tbody>{news.map((n) => <tr key={n.id}><td><time dateTime={n.date}>{hrDate(n.date)}</time></td><th scope="row">{n.title}</th><td>{n.message}</td></tr>)}</tbody></table></section>
          <section id="clanovi" className={s.crew}><h2>Posada</h2><ul>{members.map((m) => <li key={m.id}><strong>{m.name}</strong>{m.role && <span>{m.role}</span>}</li>)}</ul></section>
          <section id="galerija" className={s.gallery}><h2>Snimke s terena</h2><Gallery className={s.film} /></section>
          <section id="kontakt" className={s.contact}><div><h2>Upiši se u posadu</h2><p>Za članstvo, posjet ili slijetanje dovoljan je poziv.</p><a href={`tel:${contact.tel}`}>{contact.phone}</a><a href={`mailto:${contact.email}`}>{contact.email}</a></div>
            {Object.entries(links).map(([g, l]) => <div key={g}><h3>{g} linkovi</h3><ul>{l.map(([t, h]) => <li key={h}><a href={h} target="_blank" rel="noopener noreferrer">{t}</a></li>)}</ul></div>)}</section>
        </>} />
    </>
  );
}
