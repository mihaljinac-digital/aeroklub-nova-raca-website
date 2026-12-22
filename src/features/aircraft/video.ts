/** Gusti film (H.264 u malim skupinama) koji WebCodecs dekodira na grafičkoj kartici. Izrađuje ga 3d/film-video.mjs. */
export type VideoManifest = { codec: string; w: number; h: number; gop: number; main: number; fin: number; x: number; bytes: number; v: string; pos: number[][] };

export const videoConfig = (m: VideoManifest): VideoDecoderConfig => ({ codec: m.codec, codedWidth: m.w, codedHeight: m.h, optimizeForLatency: true });
export const canPlay = async (m: VideoManifest) => { try { return typeof VideoDecoder !== "undefined" && !!(await VideoDecoder.isConfigSupported(videoConfig(m))).supported; } catch { return false; } };

export class VideoFrames {
  private data: Uint8Array; private got = 0; private cache = new Map<number, (ImageBitmap | undefined)[]>(); private done = new Set<number>(); private dec!: VideoDecoder; private busy = -1; private dead = false; private keep = new Set<number>(); private last = 0; private dir = 1;
  constructor(private url: string, private m: VideoManifest, private fail: () => void) { this.data = new Uint8Array(m.bytes); this.open(); this.load(0); }
  private open() {
    this.dec = new VideoDecoder({
      output: (f) => { const i = f.timestamp; createImageBitmap(f).then((b) => { const g = Math.floor(i / this.m.gop), a = this.cache.get(g); if (this.dead || !a) b.close(); else a[i % this.m.gop] = b; }).catch(() => {}).finally(() => f.close()); },
      error: () => { if (!this.dead) this.fail(); },
    });
    this.dec.configure(videoConfig(this.m));
  }
  /** Preuzima datoteku redom; nakon prekida mreže nastavlja od početka datoteke. */
  private async load(tries: number) {
    try {
      const r = await fetch(this.url); if (!r.ok || !r.body) throw new Error(String(r.status)); const rd = r.body.getReader(); let at = 0;
      for (;;) { const { done, value } = await rd.read(); if (this.dead) return void rd.cancel(); if (done) break; this.data.set(value, at); at += value.length; this.got = Math.max(this.got, at); }
      if (at !== this.m.bytes) throw new Error("nepotpuno");
    } catch { if (this.dead) return; if (tries < 3) setTimeout(() => this.load(tries + 1), 1500 * (tries + 1)); else this.fail(); }
  }
  /** Broj kadra za vrijeme filma. */
  index(t: number) { const { main, fin } = this.m; return t < 7.9 ? Math.min(main - 1, Math.round(t * 144)) : main + Math.max(0, Math.min(fin - 1, Math.round((t - 8) * 160))); }
  xray(i: number) { return this.m.main + this.m.fin + i; }
  get xrays() { return this.m.x; }
  private ready(g: number) { const p = this.m.pos[g]; return !!p && p.reduce((a, b) => a + b, 0) <= this.got; }
  want(cur: number, lens: boolean) {
    if (cur !== this.last) { this.dir = cur > this.last ? 1 : -1; this.last = cur; }
    const c = Math.floor(cur / this.m.gop), l = [c]; if (lens) { const x = Math.floor(this.xray(cur) / this.m.gop); l.push(x, x + this.dir); }
    l.push(c + this.dir, c - this.dir); this.keep = new Set(l);
    for (const [g, a] of this.cache) if (!this.keep.has(g) && g !== this.busy) { for (const b of a) b?.close(); this.cache.delete(g); this.done.delete(g); }
    if (this.busy < 0) { const g = l.find((x) => x >= 0 && !this.done.has(x) && this.ready(x)); if (g !== undefined) this.decode(g); }
  }
  private decode(g: number) {
    const [off, ...z] = this.m.pos[g]; let at = off; this.busy = g; this.done.add(g); this.cache.set(g, []);
    try {
      z.forEach((n, i) => { this.dec.decode(new EncodedVideoChunk({ type: i ? "delta" : "key", timestamp: g * this.m.gop + i, data: this.data.subarray(at, at + n) })); at += n; });
      this.dec.flush().catch(() => {}).finally(() => { this.busy = -1; if (!this.dead) this.want(this.last, this.keep.has(Math.floor(this.xray(this.last) / this.m.gop))); });
    } catch { this.busy = -1; if (!this.dead) this.fail(); }
  }
  /** Traženi kadar ili najbliži dekodirani u istom dijelu filma. */
  get(i: number, x = false) {
    const { main, fin, gop } = this.m, lo = x ? main + fin : i < main ? 0 : main, hi = x ? main + fin + this.m.x : i < main ? main : main + fin;
    for (let d = 0; d < 40; d++) for (const n of d ? [i - d * this.dir, i + d * this.dir] : [i]) { if (n < lo || n >= hi) continue; const b = this.cache.get(Math.floor(n / gop))?.[n % gop]; if (b) return b; }
    return null;
  }
  close() { this.dead = true; if (this.dec.state !== "closed") this.dec.close(); for (const a of this.cache.values()) for (const b of a) b?.close(); this.cache.clear(); }
}
