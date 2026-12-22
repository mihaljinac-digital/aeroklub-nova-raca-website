/* eslint-disable @next/next/no-img-element */
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import dynamic from "next/dynamic";
import { asset } from "@/shared/asset";
import { CALLOUTS, CHAPTERS, REEL_CALLOUTS, REEL_CHAPTERS } from "./chapters";
import { PARTS, QUICK } from "./parts";
import { FILM_END, FINALE } from "./time";
import { FILM_V } from "./film-version";
import type { FilmTheme } from "./Scene";
import s from "./film.module.css";

const Stage = dynamic(() => import("./Stage"), { ssr: false });
const Reel = dynamic(() => import("./Reel"), { ssr: false });

class Guard extends Component<{ onFail: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
const hasWebGL = () => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } };

export type FilmState = { chapter: string; tone: "light" | "dark" };
type Props = {
  theme: FilmTheme; className: string; heroTone: "light" | "dark"; chapterTone?: "light" | "dark";
  hero: ReactNode; header: (st: FilmState) => ReactNode; content: ReactNode; finale: ReactNode; overlay?: (st: FilmState) => ReactNode;
  /** Unaprijed renderirani kadrovi umjesto 3D prikaza uživo. */
  rendered?: boolean;
};

export function Film({ theme, className, heroTone, chapterTone, hero, header, content, finale, overlay, rendered = false }: Props) {
  const chapters = rendered ? REEL_CHAPTERS : CHAPTERS, callouts = rendered ? REEL_CALLOUTS : CALLOUTS;
  const root = useRef<HTMLDivElement>(null), film = useRef<HTMLElement>(null), fin = useRef<HTMLElement>(null), heroEl = useRef<HTMLDivElement>(null);
  const time = useRef(0), calloutEls = useRef<Record<string, HTMLElement | null>>({}), chapterEls = useRef<Record<string, HTMLElement | null>>({}), bar = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<"wait" | "3d" | "static">("wait");
  const [ready, setReady] = useState(false), [covered, setCovered] = useState(false), [atHero, setAtHero] = useState(true);
  const [chapter, setChapter] = useState("hero"), [selected, setSelected] = useState<string | null>(null), [hover, setHover] = useState<string | null>(null);

  useEffect(() => { setMode(matchMedia("(prefers-reduced-motion: reduce)").matches || (!rendered && !hasWebGL()) ? "static" : "3d"); }, [rendered]);

  useEffect(() => {
    if (mode !== "3d") return;
    let raf = 0;
    const update = () => {
      raf = 0; if (!film.current || !fin.current) return;
      const vh = innerHeight, f = film.current.getBoundingClientRect(), z = fin.current.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -f.top / (f.height - vh))), inFinale = z.top < vh;
      const t = inFinale ? FINALE[0] + (FINALE[1] - FINALE[0]) * Math.min(1, (vh - z.top) / z.height) : p * FILM_END;
      time.current = t; setCovered(f.bottom < -4 && !inFinale);
      const fade = (el: HTMLElement | null, a: number) => { if (!el) return; el.style.opacity = a.toFixed(3); el.style.visibility = a > 0.01 ? "visible" : "hidden"; el.style.setProperty("--in", a.toFixed(3)); };
      fade(heroEl.current, inFinale ? 0 : 1 - Math.min(1, Math.max(0, (t - 0.3) / 0.35)));
      let cur = t < 0.8 ? "hero" : inFinale ? "finale" : "";
      for (const c of chapters) { const a = inFinale ? 0 : Math.min(1, Math.max(0, (t - c.from) / 0.1)) * (c.id === "spreman" ? 1 : 1 - Math.min(1, Math.max(0, (t - c.to + 0.1) / 0.1))); fade(chapterEls.current[c.id], a); if (!inFinale && t >= c.from - 0.12) cur = c.id; }
      if (f.bottom < 90 && z.top > 60) cur = "content";
      setChapter(cur || "hero"); setAtHero(t < 0.55); if (t > 0.6) setSelected(null);
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const on = () => { raf ||= requestAnimationFrame(update); };
    update(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, [mode, chapters]);

  const onReady = useCallback(() => setReady(true), []);
  const part = PARTS.find((p) => p.id === (selected ?? hover));
  const tone = chapter === "hero" ? heroTone : chapter === "content" ? "dark" : chapter === "finale" ? "light" : chapterTone ?? chapters.find((c) => c.id === chapter)?.tone ?? "light";
  const st = useMemo(() => ({ chapter, tone }), [chapter, tone]);
  const isStatic = mode === "static";

  return (
    <div ref={root} className={`${s.root} ${className}`} data-mode={mode} data-tone={tone} data-chapter={chapter}>
      <a className={s.skip} href="#avion">Preskoči na sadržaj</a>
      <div className={s.stage} data-ready={ready || undefined} aria-hidden="true">
        {rendered && !isStatic && <picture><source media="(max-aspect-ratio: 19/20)" srcSet={asset(`/film/p/000.webp?v=${FILM_V}`)} /><img className={s.first} src={asset(`/film/w/000.webp?v=${FILM_V}`)} alt="" fetchPriority="high" /></picture>}
        {isStatic && <img className={s.poster} src={asset("/photos/n670ml-zalazak.webp")} alt="" />}
        {mode === "3d" && <Guard onFail={() => setMode("static")}><Suspense fallback={null}>{rendered ? <Reel paused={covered} time={time} selected={selected} line={theme.lensLine} onHover={setHover} onReady={onReady} callouts={callouts} calloutEls={calloutEls} /> : <Stage root={root as RefObject<HTMLElement>} paused={covered} theme={theme} time={time} selected={selected} onHover={setHover} onReady={onReady} callouts={callouts} calloutEls={calloutEls} reduced={false} />}</Suspense></Guard>}
        {mode === "3d" && callouts.map((c) => (
          <div key={c.part} ref={(el) => { calloutEls.current[c.part] = el; }} className={s.callout} data-hot={part?.id === c.part || undefined}><i /><span>{PARTS.find((p) => p.id === c.part)!.title}</span></div>
        ))}
      </div>
      {header(st)}
      <div className={s.overlay} hidden={covered}>
        <div ref={heroEl} className={s.hero}>
          {hero}
          {mode === "3d" && (
            <div className={s.quick} role="group" aria-label="Pogledaj dio aviona">
              {QUICK.map((id) => { const p = PARTS.find((x) => x.id === id)!; return <button key={id} type="button" aria-pressed={selected === id} onClick={() => setSelected(selected === id ? null : id)}>{p.title}</button>; })}
            </div>
          )}
        </div>
        {!isStatic && chapters.map((c) => <div key={c.id} ref={(el) => { chapterEls.current[c.id] = el; }} className={s.chapter} data-id={c.id} style={{ opacity: 0, visibility: "hidden" }}><h2>{c.title}</h2><p>{c.text}</p></div>)}
        {overlay?.(st)}
        <div className={s.card} data-open={!!part || undefined} data-hero={atHero || undefined} aria-live="polite">{part && <><strong>{part.title}</strong><p>{part.text}</p></>}</div>
        <span className={s.bar}><span ref={bar} /></span>
      </div>
      <main className={s.main}>
        <section ref={film} className={s.film} id="film" aria-label="Avion N670ML iznutra" />
        <div className={s.content}>{content}</div>
        <section ref={fin} className={s.finale}><div className={s.finaleIn}>{finale}</div></section>
      </main>
    </div>
  );
}
