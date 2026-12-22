// Gusti film → public/film/{w,p}/film.bin (H.264, skupine od 10 kadrova) i video.json. node 3d/film-video.mjs [w|p]
// Mreža: 0..1124 = T/144, 1125..1349 = 8+n/160, 1350..1454 = rendgen T/144. Kadrove koji nisu renderirani računa 3d/medukadrovi.swift.
import sharp from "sharp"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn, execFileSync } from "node:child_process"; import { createHash } from "node:crypto";
const FF = process.env.FFMPEG ?? path.join(os.homedir(), ".local/bin/ffmpeg"), GOP = 10, MAIN = 1125, FIN = 225, X = 105, set = process.argv[2] ?? "w";
const seg = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); }, name = (t) => t.toFixed(4).padStart(7, "0");
const IN = process.env.FILM_IN ?? "3d/out/film", src = `${IN}/${set}`, mix = `${IN}/${set}-spoj`, dst = `${process.env.FILM_OUT ?? "public/film"}/${set}`, tmp = `${IN}/${set}.h264`; fs.mkdirSync(mix, { recursive: true }); fs.mkdirSync(dst, { recursive: true });
const have = new Set(fs.readdirSync(src).filter((f) => Date.now() - fs.statSync(`${src}/${f}`).mtimeMs > 15e3)), jobs = [], pick = (n, t, pre) => {
  const b = pre + name(t); if (have.has(b + ".png")) return `${src}/${b}.png`;
  if (!have.has(b + ".p.png") || !have.has(b + ".s.png")) return null;
  const o = `${mix}/${b}.png`; if (!fs.existsSync(o)) jobs.push(async () => { const k = seg(t, 0.85, 1.25) * (1 - seg(t, 6.45, 7.0)), s = await sharp(`${src}/${b}.s.png`).removeAlpha().ensureAlpha(k).png({ compressionLevel: 1 }).toBuffer(); await sharp(`${src}/${b}.p.png`).removeAlpha().composite([{ input: s }]).removeAlpha().png({ compressionLevel: 1 }).toFile(o); });
  return o; };
const list = (n0, n, f, pre) => { const l = []; for (let i = 0; i < n; i++) { const p = pick(n0 + i, f(i), pre); if (p) l.push([i, path.resolve(p)]); } if (l[0][0] !== 0 || l.at(-1)[0] !== n - 1) throw new Error(`${set}/${pre}${n0}: nedostaje rubni kadar`); console.log(set, pre + n0, "renderirano", l.length, "od", n, "najveća rupa", Math.max(...l.slice(1).map((x, i) => x[0] - l[i][0]))); return l; };
const parts = [list(0, MAIN, (i) => i / 144, "f"), list(MAIN, FIN, (i) => 8 + i / 160, "f"), list(MAIN + FIN, X, (i) => i / 144, "x")];
await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = jobs.shift()); ) await j(); }));
const { width: w, height: h } = await sharp(parts[0][0][1]).metadata();
const enc = spawn(FF, ["-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", `${w}x${h}`, "-r", "60", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", set === "w" ? "25" : "25", "-profile:v", "high", "-level", "4.0", "-x264-params", `keyint=${GOP}:min-keyint=${GOP}:scenecut=0:bframes=0:ref=2:open-gop=0:repeat-headers=1:aud=1:aq-mode=1`, "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", "-f", "h264", tmp], { stdio: ["pipe", "inherit", "inherit"] });
for (const [i, l] of parts.entries()) { const f = path.join(os.tmpdir(), `popis-${set}-${i}.txt`); fs.writeFileSync(f, l.map((x) => x.join(" ")).join("\n")); await new Promise((ok, no) => { const m = spawn("3d/out/medukadrovi", [f], { stdio: ["ignore", "pipe", "ignore"] }); m.stdout.pipe(enc.stdin, { end: false }); m.on("close", (c) => (c ? no(new Error("medukadrovi " + c)) : ok())); }); }
enc.stdin.end(); await new Promise((r) => enc.on("close", r));
// pristupne jedinice počinju graničnikom (NAL 9)
const b = fs.readFileSync(tmp), at = []; for (let i = 0; (i = b.indexOf("0000000109", i, "hex")) !== -1; i += 5) at.push(i); at.push(b.length); const N = MAIN + FIN + X; if (at.length - 1 !== N) throw new Error(`kadrova ${at.length - 1}, očekivano ${N}`);
const G = Math.ceil(N / GOP), xg = Math.floor((MAIN + FIN) / GOP), order = [...Array(G).keys()].sort((x, y) => key(x) - key(y)); function key(g) { return g >= xg ? 11 + (g - xg) / 100 : g; } // rendgen odmah iza početka
const sps = b.indexOf("0000000167", 0, "hex"), codec = "avc1." + (sps < 0 ? "640028" : b.subarray(sps + 5, sps + 8).toString("hex")), pos = Array(G), out = []; let off = 0;
for (const g of order) { const s = at.slice(g * GOP, Math.min(N, (g + 1) * GOP) + 1), z = s.slice(1).map((e, i) => e - s[i]); pos[g] = [off, ...z]; out.push(b.subarray(s[0], s.at(-1))); off += s.at(-1) - s[0]; }
const bin = Buffer.concat(out), v = createHash("sha1").update(bin).digest("hex").slice(0, 8); fs.writeFileSync(`${dst}/film.bin`, bin); fs.writeFileSync(`${dst}/video.json`, JSON.stringify({ codec, w, h, gop: GOP, main: MAIN, fin: FIN, x: X, bytes: bin.length, v, pos })); fs.rmSync(tmp);
console.log(set, N, "kadrova,", codec, (bin.length / 1e6).toFixed(1), "MB");
