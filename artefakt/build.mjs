// Samostalna verzija V1 za claude.ai artefakt: node artefakt/build.mjs → artefakt/dist
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import Papa from "papaparse";
const here = import.meta.dirname, root = path.join(here, ".."), dist = path.join(here, "dist"), tmp = path.join(root, "node_modules/.artefakt");
for (const d of [dist, tmp]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
const csv = (f) => Papa.parse(fs.readFileSync(path.join(root, "public/data", f), "utf8"), { header: true, skipEmptyLines: true, transform: (v) => v.trim() }).data;
const data = { prototype: true, members: csv("members.csv").map((m) => ({ ...m, role: m.role ?? "" })), news: csv("notifications.csv").sort((a, b) => b.date.localeCompare(a.date)) };
const st = (f) => path.join(here, "stubs", f);
const common = { bundle: true, jsx: "automatic", define: { "process.env.NEXT_PUBLIC_BASE": '"."', "process.env.NEXT_PUBLIC_SITE": '""', "process.env.NEXT_PUBLIC_VIDEO_V": '"1"', "process.env.NODE_ENV": '"production"' }, tsconfig: path.join(root, "tsconfig.json"), logLevel: "warning",
  plugins: [{ name: "next", setup(b) { for (const [re, f] of [[/^next\/head$/, "head.tsx"], [/^next\/dynamic$/, "dynamic.tsx"], [/^next\/font\/google$/, "font.ts"], [/^@\/content\/load$/, "load.ts"], [/^\.\/Stage$/, "stage.tsx"]]) b.onResolve({ filter: re }, () => ({ path: st(f) })); } }] };
const app = `import V1 from "@/pages/v1"; const data = ${JSON.stringify(data)};`;
await build({ ...common, stdin: { contents: `${app} import { hydrateRoot } from "react-dom/client"; hydrateRoot(document.getElementById("app")!, <V1 {...data} />);`, resolveDir: root, loader: "tsx" }, outfile: path.join(dist, "app.js"), minify: true, format: "iife", target: "es2022" });
await build({ ...common, stdin: { contents: `${app} import { renderToString } from "react-dom/server"; export const html = renderToString(<V1 {...data} />);`, resolveDir: root, loader: "tsx" }, outfile: path.join(tmp, "ssr.cjs"), minify: true, platform: "node", format: "cjs" });
const { html } = createRequire(import.meta.url)(path.join(tmp, "ssr.cjs"));
execFileSync("npx", ["tailwindcss", "-i", "src/styles/globals.css", "-o", path.join(dist, "base.css"), "--minify"], { cwd: root, stdio: "ignore" });
fs.writeFileSync(path.join(dist, "index.html"), `<!DOCTYPE html>
<html lang="hr"><head><meta charset="utf-8"><title>Aeroklub Nova Rača: prototip</title>
<meta name="claude:search" content="Prototip nove stranice Aerokluba Nova Rača. Skrol pokreće 3D film o avionu N670ML: propeler se odvoji, kamera prolazi kroz motor i kabinu, avion se sklopi i poleti. Slijede pista, povijest, novosti, članovi i kontakt. Tople boje zalaska, velika slova.">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="base.css"><link rel="stylesheet" href="app.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&family=Saira+Extra+Condensed:wght@700;800&display=swap">
<style>.f-display{--f-display:"Saira Extra Condensed"}.f-body{--f-body:"Instrument Sans"}</style></head>
<body><div id="app">${html}</div><script src="app.js"></script></body></html>`);
const used = fs.readdirSync(path.join(root, "public/photos")).map((p) => `photos/${p}`);
const film = ["w", "p"].flatMap((d) => fs.existsSync(path.join(root, "public/film", d)) ? fs.readdirSync(path.join(root, "public/film", d)).map((f) => `film/${d}/${f}`) : []);
for (const f of [...used, ...film]) { fs.mkdirSync(path.dirname(path.join(dist, f)), { recursive: true }); fs.copyFileSync(path.join(root, "public", f), path.join(dist, f)); }
