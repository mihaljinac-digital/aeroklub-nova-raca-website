// Renderirani kadrovi → public/film/{w,p}: node 3d/film-pack.mjs [--dio]  (--dio: pakira što postoji)
import sharp from "sharp"; import fs from "node:fs"; import os from "node:os"; import { createHash } from "node:crypto"; const hash = createHash("sha1");
const seg = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const name = (t) => t.toFixed(4).padStart(7, "0"), pad = (i) => String(i).padStart(3, "0"), part = process.argv.includes("--dio");
for (const set of ["w", "p"]) {
  const src = `3d/out/film/${set}`, dst = `public/film/${set}`; if (!fs.existsSync(`${src}/dijelovi.json`)) continue;
  fs.mkdirSync(dst, { recursive: true });
  const d = JSON.parse(fs.readFileSync(`${src}/dijelovi.json`)), q = { quality: set === "w" ? 74 : 70, effort: 5 }, jobs = [], miss = [], xray = [];
  d.t.forEach((t, i) => {
    const f = `${src}/f${name(t)}`, x = `${src}/x${name(t)}.png`, out = `${dst}/${pad(i)}.webp`;
    if (fs.existsSync(f + ".png")) jobs.push(() => sharp(f + ".png").webp(q).toFile(out));
    else if (fs.existsSync(f + ".p.png") && fs.existsSync(f + ".s.png")) jobs.push(async () => { // pretapanje polje ↔ studio
      const k = t > 7.95 ? 0 : seg(t, 0.85, 1.25) * (1 - seg(t, 6.45, 7.0)), s = await sharp(f + ".s.png").removeAlpha().ensureAlpha(k).png({ compressionLevel: 1 }).toBuffer();
      await sharp(f + ".p.png").removeAlpha().composite([{ input: s }]).webp(q).toFile(out); });
    else miss.push(i);
    if (fs.existsSync(x)) { xray.push(i); jobs.push(() => sharp(x).webp(q).toFile(`${dst}/x${pad(i)}.webp`)); }
  });
  if (miss.length && !part) throw new Error(`${set}: nedostaje ${miss.length} kadrova`);
  const run = async () => { for (let j; (j = jobs.shift()); ) await j(); }; await Promise.all(Array.from({ length: Math.max(2, os.cpus().length - 4) }, run));
  const any = fs.readdirSync(dst).find((f) => f.endsWith(".webp")); if (!any) continue; const m = await sharp(`${dst}/${any}`).metadata();
  fs.writeFileSync(`${dst}/film.json`, JSON.stringify({ w: m.width, h: m.height, t: d.t, xray: xray.length, parts: d.parts }));
  for (const f of fs.readdirSync(dst).filter((f) => f !== "film.bin").sort()) hash.update(f).update(fs.readFileSync(`${dst}/${f}`));
  const size = fs.readdirSync(dst).reduce((a, f) => a + fs.statSync(`${dst}/${f}`).size, 0); console.log(set, d.t.length - miss.length, "kadrova,", (size / 1e6).toFixed(1), "MB");
}
fs.writeFileSync("src/features/aircraft/film-version.ts", `/** Upisuje 3d/film-pack.mjs. Mijenja se sa svakim novim filmom pa se kadrovi smiju trajno keširati. */\nexport const FILM_V = "${hash.digest("hex").slice(0, 8)}";\n`);
