// Tlocrt piste 05/23 prema satelitskoj snimci i fotografijama kluba. a = metri od crte praga 05 u smjeru 05, l = metri udesno.
import sharp from "sharp"; import fs from "node:fs";
const U = [0.844, -0.536], R = [0.536, 0.844], O = [559, 350], K = 0.1013;
const g = (x, y) => { const p = [(x - O[0]) * K, (y - O[1]) * K]; return [p[0] * U[0] + p[1] * U[1], p[0] * R[0] + p[1] * R[1]]; }; // piksel snimke → (a,l)
const px = (l) => l.map(([x, y]) => g(x, y));
const apron = px([[457, 184], [535, 310], [586, 392], [662, 522], [497, 632], [378, 536], [302, 474], [205, 405], [180, 392], [95, 425], [70, 385], [150, 352], [250, 290]]);
const novo = [[0.3, -4.9], ...px([[420, 380], [345, 435], [302, 474], [378, 536], [395, 515], [430, 478], [480, 440]]), [0.3, 4.95]];
const road = px([[-900, -290], [0, 397], [165, 520], [400, 695], [610, 868], [1500, 1600]]), track = px([[690, 880], [850, 745], [1000, 650], [1316, 450], [3500, -940]]), hedge = px([[640, 810], [760, 710], [880, 600], [1000, 520], [1200, 390], [1316, 300], [3500, -1090]]);
const kukL = px([[-900, -420], [100, 318], [200, 240], [440, 108], [620, 0], [3500, -1830]]), kukJ = px([[-900, -210], [0, 505], [470, 905], [1300, 1610]]), polje = px([[760, 960], [860, 850], [960, 780], [1100, 690], [1316, 550], [3500, -840]]);
fs.writeFileSync("3d/out/tex/tlocrt.json", JSON.stringify({ apron, novo, road, track, hedge, kukL, kukJ, polje }));
// brojke: širina 2,07 m, visina 5,9 m; 2 i 3 očitane s fotografije bojenja, 0 i 5 u istom slogu
const W = 2.07, h = 5.9, ph = (l) => l.map(([x, y]) => [Math.min(1, Math.max(0, (2184 / (y - 68) - 4.5) / 5.8)) * h, ((x - 766.7) / (y - 68)) * 2 + 0.67]);
const D2 = ph([[372, 280], [586, 280], [540, 332], [255, 400], [146, 459], [416, 461], [345, 549], [-15, 546], [168, 393], [490, 322], [520, 300], [407, 300], [382, 313], [327, 312]]);
const D3 = ph([[808, 280], [1022, 282], [1080, 333], [1012, 355], [1150, 383], [1378, 565], [862, 557], [843, 464], [1152, 468], [1080, 392], [893, 352], [1003, 321], [965, 303], [812, 300]]);
const s = 0.45, q = 0.95, z0 = [[[0, 0], [h, 0], [h, W], [0, W]], [[q, s], [h - q, s], [h - q, W - s], [q, W - s]]].map((c) => c.map(([a, l]) => [a, l - 1.5 * W]));
const m = h * 0.56, D5 = [[h, 0], [h, W], [h - q, W], [h - q, s], [m, s], [m, W - 0.35], [m - 0.6, W], [0.5, W], [0, W - 0.35], [0, 0], [q, 0], [q, W - s], [m - q, W - s], [m - q, 0]].map(([a, l]) => [a, l + 0.5 * W]);
const S = (a0, l1, k) => { const X = (a) => ((a - a0) * k).toFixed(1), Y = (l) => ((l1 - l) * k).toFixed(1), P = (c) => "M" + c.map(([a, l]) => X(a) + " " + Y(l)).join("L") + "Z"; return { P, line: (c, w, col, ex = "") => `<path d="${P(c).slice(0, -1)}" fill="none" stroke="${col}" stroke-width="${w * k}" ${ex}/>` }; };
const out = (body, w, hh, f, blur = 0.6) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}"><rect width="100%" height="100%" fill="#000"/><g style="mix-blend-mode:screen">${body}</g></svg>`), { limitInputPixels: false }).blur(blur).removeAlpha().png({ compressionLevel: 3 }).toFile("3d/out/tex/" + f);
const dash = (a, L) => Array.from({ length: 12 }, (_, i) => 32.2 + i * 48.4).filter((d) => d < L).map((d) => [[d, -0.15], [d + 29.4, -0.15], [d + 29.4, 0.15], [d, 0.15]]);
// R = boja, G = stara podloga, B = novi asfalt
{ const k = 40, { P } = S(-60, 40, k), W2 = '#f00';
  const chev = (c) => [[-3.45, c - 1.05], [-1.25, c], [-3.45, c + 1.05], [-3.85, c + 1.05], [-1.8, c], [-3.85, c - 1.05]].map(([a, l]) => [a, l]);
  const strelica = [[-10.4, 0], [-13.1, 0.76], [-13.1, 0.13], [-21.2, 0.13], [-21.2, -0.13], [-13.1, -0.13], [-13.1, -0.76]];
  const paint = [[[-0.55, -4.75], [0.55, -4.75], [0.55, 4.75], [-0.55, 4.75]], chev(-2.45), chev(2.45), strelica, D5.map(([a, l]) => [a + 11, l]), ...dash(0, 125)];
  await Promise.all([out(paint.map((c) => `<path d="${P(c)}" fill="${W2}"/>`).join("") + `<path d="${P(z0[0].map(([a, l]) => [a + 11, l])) + P(z0[1].map(([a, l]) => [a + 11, l]))}" fill="${W2}" fill-rule="evenodd"/>`, 180 * k, 80 * k, "m_boja.png"),
    out(`<path d="${P(apron)}" fill="#0f0"/><path d="${P([[-1, -5], [125, -5], [125, 5], [-1, 5]])}" fill="#0f0"/>`, 180 * k, 80 * k, "m_staro.png", 1.5), out([novo, [[-6.7, -10.1], [-7.35, -10.35], [-8.5, -7.2], [-7.6, -7.0]]].map((c) => `<path d="${P(c)}" fill="#00f"/>`).join(""), 180 * k, 80 * k, "m_novo.png", 1)]); }
{ const k = 30, { P } = S(555, 30, k), T = 595, o = (c) => c.map(([a, l]) => [T - 11 - a, -l]); // prag 23, okret oko sredine
  let circ = []; for (let i = 0; i < 60; i++) circ.push([T - 10.4 + 14 * Math.cos((i / 60) * 6.283), -0.4 + 14 * Math.sin((i / 60) * 6.283)]);
  await out(`<path d="${P(circ)}" fill="#0f0"/><path d="${P([[550, -5], [585, -5], [585, 5], [550, 5]])}" fill="#0f0"/><path d="${P([[555, -5], [566, -5.6], [573, -10.5], [573, 10.5], [566, 5.6], [555, 5]])}" fill="#0f0"/>` + [o(D2), o(D3), [[T - 0.5, -4.6], [T + 0.5, -4.6], [T + 0.5, 4.6], [T - 0.5, 4.6]]].map((c) => `<path d="${P(c)}" fill="#ff0"/>`).join(""), 60 * k, 60 * k, "m_23.png"); }
{ const k = 10, { P, line } = S(-120, 90, k); // R = cesta, G = makadam, B = njiva; crta ceste zasebno
  const cl = `stroke-dasharray="${3 * k} ${6 * k}"`;
  await Promise.all([out(line(road, 5.8, "#f00") + line(track, 2.6, "#0f0") + `<path d="${P([...polje, [320, 200], [-60, 200]])}" fill="#00f"/>`, 420 * k, 180 * k, "m_okolo.png"), out(line(road, 0.15, "#f00", cl), 420 * k, 180 * k, "m_crta.png", 0.4)]); }
console.log("ok");
