// 3d/out/n670ml_raw.glb → public/models/n670ml.json (cijeli brojevi: položaj ×10000, normala ×127, uv ×16384)
import fs from "node:fs";
const b = fs.readFileSync("3d/out/n670ml_raw.glb"), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl);
const T = { 5121: ["readUInt8", 1], 5123: ["readUInt16LE", 2], 5125: ["readUInt32LE", 4], 5126: ["readFloatLE", 4] }, N = { SCALAR: 1, VEC2: 2, VEC3: 3 };
const read = (i, k) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], [f, s] = T[a.componentType], n = N[a.type], st = v.byteStride ?? s * n, o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), r = []; for (let e = 0; e < a.count; e++) for (let c = 0; c < n; c++) r.push(Math.round(bin[f](o + e * st + c * s) * k)); return r; };
const rows = [];
for (const n of j.nodes) { if (n.mesh == null) continue; if (n.translation || n.rotation || n.scale || n.matrix) throw new Error("transformacija na " + n.name);
  for (const p of j.meshes[n.mesh].primitives) { const m = j.materials[p.material], q = m.pbrMetallicRoughness ?? {}, uv = p.attributes.TEXCOORD_0;
    rows.push(JSON.stringify({ name: n.name, material: m.name, color: (q.baseColorFactor ?? [1, 1, 1]).slice(0, 3), rough: q.roughnessFactor ?? 1, metal: q.metallicFactor ?? 1, double: !!m.doubleSided, pos: read(p.attributes.POSITION, 1e4), nor: read(p.attributes.NORMAL, 127), uv: uv != null && /^skin_(cowl|fuselage|fin|rudder|dorsal)$/.test(n.name) ? read(uv, 16384) : null, idx: read(p.indices, 1) })); } }
fs.writeFileSync("public/models/n670ml.json", "[\n" + rows.join(",\n") + "\n]\n"); console.log(rows.length, fs.statSync("public/models/n670ml.json").size);
