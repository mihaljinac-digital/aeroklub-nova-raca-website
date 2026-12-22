import { useEffect, useRef, type RefObject } from "react";
import { asset } from "@/shared/asset";
import type { Callout } from "./Scene";
import { seg } from "./time";
import { FILM_V } from "./film-version";
import { VideoFrames, canPlay, type VideoManifest } from "./video";

/** Renderirani film: skrol bira kadar, leća otkriva presjek. Kadrove izrađuje 3d/render-film.sh. */
type Box = [x0: number, y0: number, x1: number, y1: number, dist: number];
type Manifest = { w: number; h: number; t: number[]; xray: number; parts: Record<string, (Box | 0)[]> };
type Props = {
  paused: boolean; time: RefObject<number>; selected: string | null; line: string; onHover: (id: string | null) => void; onReady: () => void;
  callouts: Callout[]; calloutEls: RefObject<Record<string, HTMLElement | null>>;
};
const NEAR = 10, PARALLEL = 8;

/** Preuzima kadrove od grubog prema finom i drži dekodirane samo one oko trenutačnog. */
class Frames {
  blobs = new Map<string, Blob>(); bitmaps = new Map<string, ImageBitmap>(); busy = new Set<string>(); order: string[] = []; rest = 0; go = false; active = 0; dead = false;
  constructor(private base: string, private n: number, xray: number) {
    const seen = new Set<string>(), add = (k: string) => { if (!seen.has(k)) { seen.add(k); this.order.push(k); } };
    add(this.key(0)); if (xray) add(this.key(0, true));
    for (const step of [16, 4]) for (let i = 0; i < n; i += step) add(this.key(i));
    for (let i = 0; i < xray; i++) add(this.key(i, true));
    const coarse = this.order.length;
    for (const step of [2, 1]) for (let i = 0; i < n; i += step) add(this.key(i));
    this.rest = this.order.length - coarse; // fini kadrovi čekaju prvi pomak skrola
  }
  key(i: number, x = false) { return `${x ? "x" : ""}${String(i).padStart(3, "0")}`; }
  pump(cur: number) {
    while (!this.dead && this.active < PARALLEL) {
      // prvo ono što korisnik upravo gleda
      let k: string | undefined;
      for (let d = 0; d < 6 && !k; d++) for (const i of [cur + d, cur - d]) { const q = this.key(i); if (i >= 0 && i < this.n && !this.blobs.has(q) && !this.busy.has(q)) { k = q; break; } }
      while (!k && this.order.length > (this.go ? 0 : this.rest)) { const q = this.order.shift()!; if (!this.blobs.has(q) && !this.busy.has(q)) k = q; }
      if (!k) return;
      const key = k; this.busy.add(key); this.active++;
      fetch(`${this.base}/${key}.webp?v=${FILM_V}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then((b) => this.blobs.set(key, b)).catch(() => {})
        .finally(() => { this.active--; setTimeout(() => this.busy.delete(key), this.blobs.has(key) ? 0 : 4000); });
    }
  }
  decode(k: string) {
    const b = this.blobs.get(k), tag = `d${k}`; if (!b || this.bitmaps.has(k) || this.busy.has(tag)) return; this.busy.add(tag);
    createImageBitmap(b).then((m) => { if (this.dead) m.close(); else this.bitmaps.set(k, m); }).catch(() => {}).finally(() => this.busy.delete(tag));
  }
  around(cur: number, xray: boolean) {
    for (let d = 0; d <= NEAR; d++) for (const i of [cur + d, cur - d]) if (i >= 0 && i < this.n) { this.decode(this.key(i)); if (xray && d < 5) this.decode(this.key(i, true)); }
    for (const [k, m] of this.bitmaps) { const x = k[0] === "x", i = Number(x ? k.slice(1) : k); if (Math.abs(i - cur) > NEAR * 2 || (x && !xray)) { m.close(); this.bitmaps.delete(k); } }
  }
  nearest(cur: number, x = false) {
    for (let d = 0; d <= NEAR * 2; d++) for (const i of [cur - d, cur + d]) { const m = this.bitmaps.get(this.key(i, x)); if (m) return m; }
    return null;
  }
  /** Ako blizu nema ničega, dekodiraj najbliži preuzeti kadar. */
  rescue(cur: number) { for (let d = 0; d < this.n; d++) for (const i of [cur - d, cur + d]) { const k = this.key(i); if (this.blobs.has(k)) return this.decode(k); } }
  close() { this.dead = true; for (const m of this.bitmaps.values()) m.close(); this.bitmaps.clear(); this.blobs.clear(); }
}
const damp = (a: number, b: number, l: number, dt: number) => b + (a - b) * Math.exp(-l * dt);

export default function Reel({ paused, time, selected, line, onHover, onReady, callouts, calloutEls }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), live = useRef({ paused, selected }); live.current = { paused, selected };
  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d", { alpha: false }); if (!el || !g) return;
    let raf = 0, stop = false, set = "", man: Manifest | null = null, fr: Frames | null = null, vf: VideoFrames | null = null, T = time.current ?? 0, last = 0, drawn: ImageBitmap | null = null, told = false, W = 0, H = 0, dpr = 1, R = 0, hovered: string | null = null, dirty = true;
    const p = { x: 0, y: 0, on: false }, lens = { x: 0, y: 0 };
    const hover = (id: string | null) => { if (hovered !== id) { hovered = id; onHover(id); } };
    const size = () => {
      W = el.clientWidth; H = el.clientHeight; dpr = Math.max(1, Math.min(2, devicePixelRatio || 1, 2400 / Math.max(W, H))); el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); dirty = true;
      const want = W / H > 0.95 ? "w" : "p"; if (want === set) return; set = want;
      fetch(asset(`/film/${want}/film.json?v=${FILM_V}`)).then((r) => r.json()).then(async (m: Manifest) => {
        const slike = () => { vf?.close(); vf = null; fr?.close(); fr = new Frames(asset(`/film/${want}`), m.t.length, m.xray); };
        const v: VideoManifest | null = await fetch(asset(`/film/${want}/video.json?v=${process.env.NEXT_PUBLIC_VIDEO_V ?? FILM_V}`)).then((x) => (x.ok ? x.json() : null)).catch(() => null), ok = !!v && (await canPlay(v));
        if (stop || set !== want) return; fr?.close(); vf?.close(); fr = vf = null; drawn = null; man = m;
        if (v && ok) vf = new VideoFrames(asset(`/film/${want}/film.bin?v=${v.v}`), v, slike); else slike();
      }).catch(() => {});
    };
    const mv = (e: PointerEvent) => { p.x = e.clientX; p.y = e.clientY; if (!p.on) { lens.x = p.x; lens.y = p.y; } p.on = true; };
    const off = () => { p.on = false; };
    const up = (e: PointerEvent) => { if (e.pointerType === "touch") p.on = false; };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      if (live.current.paused || !man || (!fr && !vf)) return;
      const goal = time.current ?? 0; T = Math.abs(goal - T) > 1.6 ? goal : damp(T, goal, 7, dt); if (Math.abs(T - goal) < 0.002) T = goal;
      const M = man, F = fr, V = vf; let lo = 0, hi = M.t.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (M.t[m] <= T) lo = m; else hi = m; }
      const cur = T - M.t[lo] > M.t[hi] - T ? hi : lo, k = Math.max(0, Math.min(1, (T - M.t[lo]) / (M.t[hi] - M.t[lo]))), xr = cur < M.xray;
      const vi = V?.index(T) ?? 0; if (V) V.want(vi, xr);
      if (F) { if (T > 0.02) F.go = true; F.pump(cur); F.around(cur, xr); }
      const img = V ? V.get(vi) : F!.nearest(cur); if (F && !img) F.rescue(cur);
      const s = Math.max(W / M.w, H / M.h), ox = (W - M.w * s) / 2, oy = (H - M.h * s) / 2, X = (u: number) => ox + u * M.w * s, Y = (v: number) => oy + v * M.h * s;
      const box = (id: string): Box | null => { const a = M.parts[id]?.[lo], b = M.parts[id]?.[hi]; if (!a || !b) return a || b || null; const m = (i: number) => a[i] + (b[i] - a[i]) * k; return [X(m(0)), Y(m(1)), X(m(2)), Y(m(3)), m(4)]; };
      const inside = (b: Box, q = 0) => p.x > b[0] - q && p.x < b[2] + q && p.y > b[1] - q && p.y < b[3] + q, area = (b: Box) => (b[2] - b[0]) * (b[3] - b[1]);
      const pick = (ids: string[]) => { let id: string | null = null, a = 1e12; for (const q of ids) { const b = box(q); if (b && b[0] < b[2] && inside(b) && area(b) < a) { a = area(b); id = q; } } return id; };

      // leća
      const sel = live.current.selected, big = Math.min(230, W * 0.2) * (W < H ? 1.25 : 1); let want = 0;
      if (xr && sel) { const b = box(sel); if (b) { lens.x = damp(lens.x || W / 2, (b[0] + b[2]) / 2, 7, dt); lens.y = damp(lens.y || H / 2, (b[1] + b[3]) / 2, 7, dt); want = big; } }
      else if (xr && p.on) { const near = ["trup", "motor", "krilo", "propeler", "trap", "sajle"].some((q) => { const b = box(q); return b && inside(b, 24); }); if (near) want = big; lens.x = damp(lens.x, p.x, 16, dt); lens.y = damp(lens.y, p.y, 16, dt); }
      const r0 = R; R = damp(R, want, want ? 9 : 12, dt); if (R < 1 && !want) R = 0;
      const moving = R > 0 || r0 > 0;

      if (img && (img !== drawn || moving || dirty)) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = "high"; g.drawImage(img, ox, oy, M.w * s, M.h * s);
        const x = R > 0 ? (V ? V.get(V.xray(Math.min(vi, V.xrays - 1)), true) : F!.nearest(cur, true)) : null;
        if (x) {
          g.save(); g.beginPath(); g.arc(lens.x, lens.y, R, 0, 7); g.clip(); g.drawImage(x, ox, oy, M.w * s, M.h * s);
          const v = g.createRadialGradient(lens.x, lens.y, R * 0.72, lens.x, lens.y, R); v.addColorStop(0, "rgba(6,14,26,0)"); v.addColorStop(1, "rgba(6,14,26,.42)"); g.fillStyle = v; g.fillRect(lens.x - R, lens.y - R, R * 2, R * 2); g.restore();
          g.strokeStyle = line; g.lineWidth = 2; g.beginPath(); g.arc(lens.x, lens.y, R, 0, 7); g.stroke(); g.lineWidth = 1; g.beginPath();
          for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, q = R + (i % 6 ? 9 : 15); g.moveTo(lens.x + Math.cos(a) * (R + 4), lens.y + Math.sin(a) * (R + 4)); g.lineTo(lens.x + Math.cos(a) * q, lens.y + Math.sin(a) * q); } g.stroke();
        }
        drawn = img; dirty = false; if (!told) { told = true; onReady(); }
      }
      const active = callouts.filter((c) => T > c.from && T < c.to).map((c) => c.part);
      hover(!p.on ? null : R > 40 && !sel ? pick(Object.keys(M.parts).filter((q) => q !== "trup" && q !== "sajle")) : active.length ? pick(active) : null);

      // oznake na dijelovima
      const placed: number[][] = [];
      for (const c of callouts) {
        const n = calloutEls.current?.[c.part]; if (!n) continue; const b = box(c.part), a = !b || (c.wide && W < H) ? 0 : seg(T, c.from, c.from + 0.12) * (1 - seg(T, c.to - 0.12, c.to));
        n.style.opacity = String(a); n.style.visibility = a > 0.01 ? "visible" : "hidden"; if (a <= 0.01 || !b) continue;
        const px = Math.max(12, Math.min(W - 12, (b[0] + b[2]) / 2)), py = (b[1] + b[3]) / 2; n.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
        const lw = (n.lastElementChild as HTMLElement).offsetWidth + 38, was = n.dataset.dir ?? "ur", rect = (q: string) => { const x0 = q[1] === "r" ? px : px - lw, y0 = q[0] === "u" ? py - 54 : py + 4; return [x0, y0, x0 + lw, y0 + 50]; };
        const fits = (q: string) => { const r = rect(q); return r[0] > 6 && r[2] < W - 6 && r[1] > 76 && r[3] < H - 6 && !placed.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]); };
        const dir = [was, "ur", "dr", "ul", "dl"].find(fits) ?? was; n.dataset.dir = dir; placed.push(rect(dir));
      }
    };
    size(); raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(size); ro.observe(el);
    addEventListener("pointermove", mv, { passive: true }); addEventListener("pointerdown", mv, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up); document.documentElement.addEventListener("pointerleave", off);
    return () => { stop = true; cancelAnimationFrame(raf); ro.disconnect(); fr?.close(); vf?.close(); removeEventListener("pointermove", mv); removeEventListener("pointerdown", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); document.documentElement.removeEventListener("pointerleave", off); };
  }, [time, line, onHover, onReady, callouts, calloutEls]);
  return <canvas ref={canvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
}
