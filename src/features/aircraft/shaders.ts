import * as THREE from "three";
export type Uniforms = Record<"uLens" | "uR" | "uCut" | "uTime" | "uDraw", THREE.IUniform>;
export const makeUniforms = (): Uniforms => ({ uLens: { value: new THREE.Vector2(-999, -999) }, uR: { value: 0 }, uCut: { value: -9 }, uTime: { value: 0 }, uDraw: { value: 9 } });

const HEAD = `uniform vec2 uLens; uniform float uR; uniform float uCut; varying vec3 vP;`;
/** Leća (krug na ekranu) i rez oplate po duljini (sve ispred uCut je uklonjeno). */
const CUT = `if (distance(gl_FragCoord.xy, uLens) < uR) discard; float edge = vP.x - uCut; if (edge < 0.0) discard;`;

/** Oplata: standardni materijal s lećom, rezom i svijetlim rubom. pane: 1 = samo stakla, 0 = sve osim stakala, -1 = bez maske. */
export function skinMaterial(u: Uniforms, params: THREE.MeshPhysicalMaterialParameters, glass?: THREE.Texture, pane: -1 | 0 | 1 = -1, edgeColor = "#ffb25e") {
  const m = new THREE.MeshPhysicalMaterial(params);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uGlass: { value: glass ?? null }, uEdge: { value: new THREE.Color(edgeColor) } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}\nuniform sampler2D uGlass; uniform vec3 uEdge;`)
      .replace("void main() {", `void main() { ${CUT} ${pane >= 0 ? `float gl = texture2D(uGlass, vMapUv).r; if (gl ${pane ? "<" : ">"} 0.5) discard;` : ""}`)
      .replace("#include <opaque_fragment>", `outgoingLight += uEdge * 3.0 * smoothstep(0.09, 0.0, edge) * step(-8.0, uCut);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `skin${pane}`;
  return m;
}

/** Tehnički crtež: tamna ispuna, konture po presjecima, siluete i boje s oplate. */
export function blueprintMaterial(u: Uniforms, map?: THREE.Texture, glass?: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...u, uMap: { value: map ?? null }, uGlass: { value: glass ?? null }, uHas: { value: map ? 1 : 0 } },
    vertexShader: `varying vec3 vP, vN, vV; varying vec2 vU; void main(){ vP = position; vU = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `${HEAD} varying vec3 vN, vV; varying vec2 vU; uniform sampler2D uMap, uGlass; uniform float uHas, uDraw;
      float iso(float v, float s, float w){ float f = v / s; float d = fwidth(f); return (1.0 - smoothstep(0.0, d * w, abs(fract(f - 0.5) - 0.5))) * smoothstep(0.55, 0.12, d); }
      void main(){ ${CUT} if (vP.x > uDraw) discard;
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        vec3 base = mix(vec3(0.016, 0.055, 0.13), vec3(0.03, 0.10, 0.21), 1.0 - f);
        float l = max(iso(vP.x, 0.24, 1.3), iso(vP.y, 0.24, 1.2) * 0.65); l = max(l, iso(vP.z, 0.36, 1.2) * 0.55);
        vec3 ink = vec3(0.62, 0.83, 1.0);
        vec3 c = base + ink * l * 0.42 + ink * smoothstep(0.72, 1.0, f) * 0.95;
        if (uHas > 0.5) { vec3 t = texture2D(uMap, vU).rgb; float red = smoothstep(0.25, 0.5, t.r - t.g); float dark = 1.0 - smoothstep(0.05, 0.25, t.r + t.g);
          c = mix(c, vec3(1.0, 0.27, 0.22), red * 0.85); c = mix(c, vec3(0.92, 0.97, 1.0), dark * (1.0 - red) * 0.95);
          float g = texture2D(uGlass, vU).r; c += ink * (1.0 - abs(g - 0.5) * 2.0) * 0.8; c = mix(c, base * 2.6, g * 0.5); }
        c += vec3(0.7, 0.95, 1.0) * smoothstep(0.14, 0.0, uDraw - vP.x) * 1.5;
        gl_FragColor = vec4(c, 1.0); 
        #include <colorspace_fragment>
      }`,
  });
}

/** Obris oplate unutar leće. */
export const ghostMaterial = (u: Uniforms, color: string) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { ...u, uC: { value: new THREE.Color(color) } },
  vertexShader: `varying vec3 vN, vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec2 uLens; uniform float uR; uniform vec3 uC; varying vec3 vN, vV; void main(){ if (distance(gl_FragCoord.xy, uLens) > uR) discard; float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC * pow(f, 3.0) * 0.55, 1.0); }`,
});

/** Pozadina leće: puni krug preko cijelog kadra, prije aviona. */
export const lensDisc = (u: Uniforms, bg: string, line: string) => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { ...u, uBg: { value: new THREE.Color(bg) }, uLn: { value: new THREE.Color(line) } },
  vertexShader: `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `uniform vec2 uLens; uniform float uR; uniform vec3 uBg, uLn; void main(){ float d = distance(gl_FragCoord.xy, uLens); if (d > uR) discard;
    vec2 g = abs(fract((gl_FragCoord.xy - uLens) / 44.0 - 0.5) - 0.5) * 44.0; float l = 1.0 - smoothstep(0.4, 1.4, min(g.x, g.y));
    gl_FragColor = vec4(mix(uBg, uLn, l * 0.16 + smoothstep(uR * 0.55, uR, d) * 0.10), 1.0);
    #include <colorspace_fragment>
  }`,
});
export const lensRing = (u: Uniforms, line: string) => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { ...u, uLn: { value: new THREE.Color(line) } },
  vertexShader: `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `uniform vec2 uLens; uniform float uR, uTime; uniform vec3 uLn; void main(){ vec2 q = gl_FragCoord.xy - uLens; float d = length(q); float a = 1.0 - smoothstep(1.0, 2.6, abs(d - uR));
    float an = atan(q.y, q.x) + uTime * 0.12; float tick = step(0.93, fract(an * 72.0 / 6.28318)) * step(uR + 6.0, d) * step(d, uR + 14.0); a = max(a, tick * 0.8) * step(4.0, uR); if (a < 0.01) discard; gl_FragColor = vec4(uLn, a);
    #include <colorspace_fragment>
  }`,
});

const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
 float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
 float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }`;
export const SUN = new THREE.Vector3(0.766, 0.085, -0.643).normalize();

/** Nebo u sutonu s oblacima i rubom šume; uFlat ga pretapa u boju poglavlja. */
export const skyMaterial = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false,
  uniforms: { uFlat: { value: 0 }, uColor: { value: new THREE.Color() }, uTime: { value: 0 }, uSun: { value: SUN }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: `varying vec3 vD; uniform float uFlat, uTime; uniform vec3 uColor, uSun; uniform vec2 uRes; ${NOISE}
   void main(){ vec3 d = normalize(vD); float s = max(dot(d, uSun), 0.0); float y = max(d.y, 0.0);
    vec3 c = mix(vec3(0.98, 0.47, 0.17), vec3(0.80, 0.42, 0.34), smoothstep(0.0, 0.10, y)); c = mix(c, vec3(0.27, 0.32, 0.47), smoothstep(0.06, 0.32, y)); c = mix(c, vec3(0.05, 0.10, 0.22), smoothstep(0.25, 0.85, y));
    c = mix(c, vec3(1.0, 0.62, 0.25), pow(s, 7.0) * 0.75);
    vec2 q = d.xz / (d.y + 0.11); float n = fbm(q * 0.62 + vec2(uTime * 0.006, 0.0)); float n2 = fbm(q * 0.62 + uSun.xz * 0.35 + vec2(uTime * 0.006, 0.0));
    float cl = smoothstep(0.47, 0.72, n) * smoothstep(0.015, 0.12, d.y); float lit = clamp((n - n2) * 3.4 + 0.42, 0.0, 1.0);
    vec3 cc = mix(vec3(0.17, 0.16, 0.25), mix(vec3(1.0, 0.50, 0.24), vec3(1.0, 0.80, 0.58), smoothstep(0.1, 0.5, y)), lit); c = mix(c, cc, cl * 0.92);
    c += vec3(1.0, 0.72, 0.38) * (smoothstep(0.99925, 0.9996, s) * 2.0 + pow(s, 260.0) * 0.8 + pow(s, 28.0) * 0.22) * (1.0 - cl * 0.75);
    float az = atan(d.x, d.z); float tree = 0.018 + 0.016 * fbm(vec2(az * 9.0, 2.0)) + 0.010 * vn(vec2(az * 120.0, 1.0)) + 0.005 * vn(vec2(az * 420.0, 4.0));
    float tm = 1.0 - smoothstep(tree - 0.0012, tree + 0.0012, d.y); c = mix(c, mix(vec3(0.030, 0.035, 0.035), vec3(0.55, 0.26, 0.12), pow(s, 10.0) * 0.55), tm);
    c = pow(c, vec3(1.75)) * 1.08; vec2 v = gl_FragCoord.xy / uRes - 0.5; vec3 fl = uColor * (1.12 - dot(v, v) * 0.75);
    c = mix(c, fl, uFlat); c += (h21(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.012;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
   }`,
});

/** Pista i trava; boja i hrapavost iz položaja u svijetu. */
export function groundMaterial(uFlat: THREE.IUniform, uShift: THREE.IUniform) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, transparent: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uFlat, uShift, uSun: { value: SUN } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uFlat, uShift; uniform vec3 uSun; ${NOISE}`)
      .replace("#include <map_fragment>", `vec2 p = vW.xz + vec2(uShift, 0.0); float dist = length(vW.xz - cameraPosition.xz); float fine = exp(-dist * 0.06);
        float n = fbm(p * 0.35), g = vn(p * 38.0) * 0.6 + vn(p * 90.0) * 0.4; float e = 5.0 + (vn(p * 1.7) - 0.5) * 0.35;
        float road = 1.0 - smoothstep(e - 0.12, e + 0.12, abs(p.y));
        vec3 asp = vec3(0.105, 0.10, 0.10) * (0.72 + n * 0.62) * mix(1.0, 0.66 + g * 0.68, fine);
        float ck = abs(fbm(p * 0.8 + 7.0) - 0.5); asp *= mix(1.0, 0.45, (1.0 - smoothstep(0.0, 0.010, ck)) * fine);
        float dash = step(fract(p.x / 12.0), 0.5) * (1.0 - smoothstep(0.13, 0.16, abs(p.y))); float wear = smoothstep(0.22, 0.5, vn(p * 6.0) * 0.6 + g * 0.5); asp = mix(asp, vec3(0.62, 0.60, 0.55), dash * wear * 0.9);
        vec3 gr = mix(vec3(0.050, 0.062, 0.018), vec3(0.17, 0.125, 0.035), fbm(p * 0.16)) * (0.55 + 0.9 * mix(0.5, vn(p * vec2(22.0, 7.0)), fine));
        diffuseColor.rgb = mix(gr, asp, road);`)
      .replace("#include <opaque_fragment>", `vec3 vd = normalize(vW - cameraPosition); float haze = 1.0 - exp(-max(dist - 14.0, 0.0) * 0.011); float ss = pow(max(dot(normalize(vec3(vd.x, 0.05, vd.z)), uSun), 0.0), 9.0);
        outgoingLight = mix(outgoingLight, mix(vec3(0.060, 0.038, 0.034), vec3(0.50, 0.17, 0.045), ss), haze * 0.9);
        outgoingLight += vec3(1.0, 0.45, 0.16) * pow(max(dot(reflect(vd, vec3(0.0, 1.0, 0.0)), uSun), 0.0), 22.0) * 0.16 * road;
        diffuseColor.a = 1.0 - uFlat;\n#include <opaque_fragment>`);
  };
  return m;
}
