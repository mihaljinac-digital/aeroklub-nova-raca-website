import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { asset } from "@/shared/asset";
import { ModelLoader } from "./model";
import { PARTS, partOf } from "./parts";
import { cameraAt, FINALE, fovAt, seg } from "./timeline";
import { blueprintMaterial, ghostMaterial, groundMaterial, lensDisc, lensRing, makeUniforms, skinMaterial, skyMaterial, SUN } from "./shaders";

export type FilmTheme = {
  mode: "zlato" | "nacrt";
  /** Boje pozadine po vremenu filma. */
  bands: [t: number, color: string][];
  lensBg: string; lensLine: string; accent: string;
};
export type Callout = { part: string; from: number; to: number; /** samo na širokim ekranima */ wide?: boolean };
type Props = {
  theme: FilmTheme; time: RefObject<number>; selected: string | null; onHover: (id: string | null) => void; onReady: () => void;
  callouts: Callout[]; calloutEls: RefObject<Record<string, HTMLElement | null>>; reduced: boolean;
};
type Item = { mesh: THREE.Mesh; name: string; part?: string; skin: boolean; blast: THREE.Vector3; open: THREE.Vector3; center: THREE.Vector3; emissive?: THREE.MeshStandardMaterial };

const LIVERY = /^skin_(cowl|fuselage|fin|rudder|dorsal)$/;
const isSkin = (n: string) => /^(skin|ext)_/.test(n);

/** Pomak pri rastavljanju motora. */
function engineBlast(name: string): THREE.Vector3 {
  const v = new THREE.Vector3(...(partOf(name)?.explode ?? [0, 0, 0]));
  const c = name.match(/^eng_cylinder_(\d)/);
  if (c) v.set(0, 0.02, Number(c[1]) % 2 ? 0.5 : -0.5);
  if (name === "eng_starter_ring") v.set(-0.42, 0, 0);
  if (name === "eng_oil_filter") v.set(0.2, 0.05, 0);
  return name.startsWith("eng_") ? v : v.set(0, 0, 0);
}
/** Pomak kad se cijeli avion razleti. */
function airframeOpen(name: string): THREE.Vector3 {
  const v = new THREE.Vector3();
  if (/_L$/.test(name)) v.z = 1.7; if (/_R$/.test(name)) v.z = -1.7;
  if (/tank/.test(name)) v.y = 0.75; if (/spar/.test(name)) v.y = -0.35;
  if (name.startsWith("eng_")) v.x = -1.5; if (/battery|firewall/.test(name)) v.x = -0.75;
  if (/seats_front/.test(name)) v.set(-0.1, 1.5, 0); if (/seats_rear/.test(name)) v.set(0.35, 1.5, 0);
  if (/panel|yokes|pedals/.test(name)) v.set(-0.35, 1.0, 0);
  if (/cables|hydraulics|floor/.test(name)) v.y = -0.8; if (/avionics/.test(name)) v.set(0.5, 1.1, 0);
  if (/^gear_/.test(name)) v.y = -0.75; if (name === "gear_nose") v.x = -0.9;
  return v;
}

export function Scene({ theme, time, selected, onHover, onReady, callouts, calloutEls, reduced }: Props) {
  const { gl, scene, size, camera } = useThree();
  const model = useLoader(ModelLoader, asset("/models/n670ml.json"));
  const [livery, glass] = useLoader(THREE.TextureLoader, [asset("/models/livery.webp"), asset("/models/glass.png")]);
  const blue = theme.mode === "nacrt";
  const T = useRef(0), pointer = useRef({ x: 0, y: 0, on: false }), hovered = useRef<string | null>(null), rpm = useRef(0), angle = useRef(0);

  const kit = useMemo(() => {
    for (const t of [livery, glass]) { t.flipY = false; t.anisotropy = 8; }
    livery.colorSpace = THREE.SRGBColorSpace; livery.needsUpdate = true; glass.needsUpdate = true;
    const u = makeUniforms();
    const paintP = { roughness: 0.34, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide };
    const mats = {
      livery: skinMaterial(u, { ...paintP, map: livery }, glass, 0), glass: skinMaterial(u, { map: livery, color: "#1c5a5c", roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.62, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 1.7 }, glass, 1),
      paint: skinMaterial(u, { ...paintP, color: "#efeadd" }), red: skinMaterial(u, { ...paintP, color: "#c8202b" }),
      bpLivery: blueprintMaterial(u, livery, glass), bp: blueprintMaterial(u), ghost: ghostMaterial(u, theme.lensLine),
    };
    const root = new THREE.Group(), body = new THREE.Group(), prop = new THREE.Group(), propIn = new THREE.Group();
    prop.position.set(-2.5, 1.29, 0); propIn.position.set(2.5, -1.29, 0); prop.rotation.order = "ZYX"; prop.add(propIn);
    const pivots: Record<string, THREE.Group> = {};
    const mk = (id: string, x: number, y: number, z: number) => { const g = new THREE.Group(), i = new THREE.Group(); g.position.set(x, y, z); i.position.set(-x, -y, -z); g.add(i); g.userData.inner = i; g.userData.home = g.position.clone(); pivots[id] = g; body.add(g); };
    mk("gear_main_L", 0.067, 0.946, 1.78); mk("gear_main_R", 0.067, 0.946, -1.78); mk("gear_nose", -1.776, 0.88, 0);
    const items: Item[] = [], extra: THREE.Mesh[] = [];
    for (const m of model) {
      const { name, material: base } = m, skin = isSkin(name);
      const mat = skin ? (LIVERY.test(name) ? mats.livery : base.name === "paint" ? mats.paint : base.name === "red" ? mats.red : skinMaterial(u, { color: base.color, roughness: base.roughness, metalness: base.metalness, side: THREE.DoubleSide })) : base.clone();
      const mesh = new THREE.Mesh(m.geometry, mat); mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = !/^int_(cables|stringers)/.test(name);
      if (!skin && base.name === "paint") (mat as THREE.MeshStandardMaterial).color.set("#efeadd");
      m.geometry.computeBoundingBox(); const center = m.geometry.boundingBox!.getCenter(new THREE.Vector3());
      const it: Item = { mesh, name, part: partOf(name)?.id, skin, blast: engineBlast(name), open: airframeOpen(name), center, emissive: skin ? undefined : (mat as THREE.MeshStandardMaterial) };
      items.push(it);
      if (skin) mesh.raycast = () => {}; 
      if (name.startsWith("prop_")) propIn.add(mesh); else if (pivots[name]) (pivots[name].userData.inner as THREE.Group).add(mesh); else body.add(mesh);
      if (skin) {
        const g = new THREE.Mesh(m.geometry, mats.ghost); g.raycast = () => {}; g.renderOrder = 5; mesh.add(g);
        if (LIVERY.test(name)) { const w = new THREE.Mesh(m.geometry, mats.glass); w.raycast = () => {}; w.renderOrder = 4; mesh.add(w); extra.push(w); }
        mesh.userData.real = mat; mesh.userData.bp = LIVERY.test(name) ? mats.bpLivery : mats.bp;
      }
    }
    root.add(body, prop);
    const blur = new THREE.Mesh(new THREE.CircleGeometry(0.97, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 } }, vertexShader: `varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `varying vec2 v; uniform float uA; void main(){ float r = length(v) / 0.97; float a = (0.13 + 0.25 * smoothstep(0.93, 0.95, r) * step(r, 0.985)) * smoothstep(0.12, 0.25, r) * uA; float an = atan(v.y, v.x); a *= 0.75 + 0.5 * pow(abs(sin(an * 1.0 + 0.6)), 6.0); gl_FragColor = vec4(mix(vec3(0.10), vec3(0.9), smoothstep(0.92, 0.95, r)), a); }` }));
    blur.rotation.y = Math.PI / 2; blur.raycast = () => {}; prop.add(blur);
    const sky = skyMaterial(), uShift = { value: 0 }, ground = groundMaterial(sky.uniforms.uFlat, uShift);
    return { u, root, body, prop, pivots, items, extra, blur, sky, ground, uShift, disc: lensDisc(u, theme.lensBg, theme.lensLine), ring: lensRing(u, theme.lensLine) };
  }, [model, livery, glass, theme]);

  const bands = useMemo(() => theme.bands.map(([t, c]) => [t, new THREE.Color(c)] as const), [theme]);
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), v: new THREE.Vector3(), col: new THREE.Color(), accent: new THREE.Color(theme.accent), ray: new THREE.Raycaster(), box: new THREE.Box3(), boxes: [new THREE.Box3(new THREE.Vector3(-2.6, 0.6, -0.6), new THREE.Vector3(5.0, 2.4, 0.6)), new THREE.Box3(new THREE.Vector3(-0.6, 0.7, -5), new THREE.Vector3(0.8, 1.4, 5)), new THREE.Box3(new THREE.Vector3(4, 1.3, -1.7), new THREE.Vector3(5.2, 3, 1.7))] }), [theme]);

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl), env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env; onReady();
    const mv = (e: PointerEvent) => { pointer.current = { x: e.clientX, y: e.clientY, on: true }; };
    const out = () => { pointer.current.on = false; };
    addEventListener("pointermove", mv, { passive: true }); addEventListener("pointerdown", mv, { passive: true }); document.documentElement.addEventListener("pointerleave", out);
    return () => { env.dispose(); pm.dispose(); removeEventListener("pointermove", mv); removeEventListener("pointerdown", mv); document.documentElement.removeEventListener("pointerleave", out); };
  }, [gl, scene, onReady]);

  const sun = useRef<THREE.DirectionalLight>(null), fill = useRef<THREE.HemisphereLight>(null);
  const canHover = (t: number) => t < 0.7 || (t > 2.6 && t < 6.3) || (t > 7.35 && t < 7.9);
  const hover = (id: string | null) => { if (hovered.current !== id) { hovered.current = id; onHover(id); } };

  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), goal = time.current ?? 0;
    // Skok između filma i završnice je skriven iza sadržaja pa se ne animira.
    T.current = Math.abs(goal - T.current) > 1.6 || reduced ? goal : THREE.MathUtils.damp(T.current, goal, 5.5, dt);
    const t = T.current, k = kit, clock = st.clock.elapsedTime, fin = Math.max(0, (t - FINALE[0]) / (FINALE[1] - FINALE[0])), inFin = t >= FINALE[0] - 0.05;

    // boja poglavlja i prizor
    let i = bands.findIndex((_, n) => n < bands.length - 1 && t <= bands[n + 1][0]); if (i < 0) i = bands.length - 2;
    tmp.col.copy(bands[i][1]).lerp(bands[i + 1][1], seg(t, bands[i][0], bands[i + 1][0]));
    k.sky.uniforms.uColor.value.copy(tmp.col);
    const flat = blue && !inFin ? 1 - seg(t, 6.75, 7.35) : seg(t, 0.85, 1.25) * (1 - seg(t, 6.45, 7.0));
    k.sky.uniforms.uFlat.value = flat; k.sky.uniforms.uTime.value = clock; k.sky.uniforms.uRes.value.set(gl.domElement.width, gl.domElement.height);
    if (sun.current) { sun.current.intensity = THREE.MathUtils.lerp(4.6, 2.2, flat); sun.current.color.set("#ffb066").lerp(WHITE, flat); sun.current.position.set(THREE.MathUtils.lerp(-7, -7, flat), THREE.MathUtils.lerp(4.6, 10, flat), THREE.MathUtils.lerp(8.5, 7, flat)); }
    if (fill.current) fill.current.intensity = THREE.MathUtils.lerp(0.55, 0.9, flat);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.36, 0.66, flat);

    // u završnici je sunce desno, da ne stoji iza naslova
    const az = t > 6.4 ? 1.42 : 0.873; SUN.set(Math.sin(az), 0.085, -Math.cos(az)).normalize();

    // rezovi, nacrt
    const wipe = seg(t, 4.5, 4.98), back = seg(t, 6.35, 7.0);
    k.u.uCut.value = back > 0 ? (back >= 1 ? -9 : THREE.MathUtils.lerp(5.4, -3.2, back)) : wipe > 0 ? THREE.MathUtils.lerp(-1.1, 5.6, wipe) : t > 4.08 && t < 4.6 ? -1.1 : -9;
    k.u.uDraw.value = blue && !reduced ? -3 + clock * 3.4 : 99; k.u.uTime.value = clock;
    const drawn = blue && t < 5.5;
    for (const it of k.items) if (it.skin) { const m = drawn ? it.mesh.userData.bp : it.mesh.userData.real; if (it.mesh.material !== m) it.mesh.material = m; }
    for (const w of k.extra) w.visible = !drawn;
    if (blue) for (const it of k.items) if (!it.skin && !it.name.startsWith("prop_") && !it.name.startsWith("gear")) it.mesh.visible = k.u.uDraw.value > it.center.x || t > 0.2;

    // rastavljanje
    const eng = seg(t, 2.72, 3.2) * (1 - seg(t, 4.2, 4.4)), open = seg(t, 5.12, 5.6) * (1 - seg(t, 5.95, 6.5)), cowl = seg(t, 2.25, 2.85) * (1 - seg(t, 5.0, 5.08));
    for (const it of k.items) {
      if (it.name.startsWith("prop_") || it.name.startsWith("gear_")) continue;
      it.mesh.position.set(it.blast.x * eng + it.open.x * open, it.blast.y * eng + it.open.y * open, it.blast.z * eng + it.open.z * open);
      if (it.name === "int_firewall") it.mesh.visible = !(t > 4.1 && t < 5.12);
      if (it.name === "skin_cowl" || it.name === "ext_inlets") { it.mesh.position.y += cowl * 4.2; it.mesh.visible = cowl < 0.97; it.mesh.position.x -= cowl * 0.5; it.mesh.rotation.z = cowl * -0.12; }
    }

    // propeler: odvoji se, vodi kameru i vrati se
    const lead = seg(t, 0.8, 1.45), L = THREE.MathUtils.lerp;
    let off = lead * 2.4; off = L(off, 1.0, seg(t, 2.3, 2.75)); off = L(off, 1.5, seg(t, 4.2, 4.6)); off = L(off, 2.7, seg(t, 5.15, 5.55)); off = L(off, 0, seg(t, 6.6, 7.15));
    const lift = 2.6 * seg(t, 1.78, 2.12) * (1 - seg(t, 2.3, 2.72));
    k.prop.position.set(-2.5 - (inFin ? 0 : off), 1.29 + (inFin ? 0 : lift), 0);
    k.prop.rotation.set(0, inFin ? 0 : Math.sin(lead * Math.PI) * -0.75, inFin ? 0 : Math.sin(lead * Math.PI) * 0.18);
    const wantRpm = inFin ? 46 : t < 0.8 ? 0 : t < 6.7 ? 3.4 + 9 * seg(t, 1.5, 2.1) * (1 - seg(t, 2.2, 2.6)) : 3 + 42 * seg(t, 7.22, 7.6);
    rpm.current = THREE.MathUtils.damp(rpm.current, reduced ? 0 : wantRpm, 2.4, dt); angle.current += rpm.current * dt;
    k.prop.rotation.x = angle.current + t * 1.1;
    const blurA = seg(rpm.current, 12, 34); (k.blur.material as THREE.ShaderMaterial).uniforms.uA.value = blurA; k.blur.visible = blurA > 0.01;
    for (const it of k.items) if (it.name === "prop_blades") { const m = it.mesh.material as THREE.MeshStandardMaterial; m.transparent = blurA > 0.01; m.opacity = 1 - blurA * 0.8; }

    // stajni trap i let
    const up = inFin ? seg(fin, 0.62, 0.86) : 0;
    for (const [n, g] of Object.entries(k.pivots)) {
      const h = g.userData.home as THREE.Vector3, o = airframeOpen(n); g.position.set(h.x + o.x * open, h.y + o.y * open, h.z + o.z * open);
      if (n === "gear_nose") g.rotation.z = up * 1.5; else g.rotation.x = up * (n.endsWith("L") ? -1.45 : 1.45);
      g.visible = up < 0.995;
    }
    const roll = fin * fin; k.root.position.set(inFin ? 24 - 92 * roll : 0, inFin ? 15 * Math.pow(Math.max(0, fin - 0.42) / 0.58, 1.9) : 0, 0);
    k.root.rotation.z = inFin ? -0.17 * seg(fin, 0.36, 0.52) + 0.04 * seg(fin, 0.8, 1) : 0; k.root.rotation.x = inFin ? 0.22 * seg(fin, 0.72, 1) : 0;
    if (!inFin && t > 7.25) k.root.position.y = Math.sin(clock * 60) * 0.0012 * seg(t, 7.3, 7.6);

    // kamera
    const asp = size.width / size.height;
    if (inFin) { camera.position.set(-9.5, 1.15, 12.5 * Math.max(1, Math.min(1.7, 1.3 / asp))); tmp.tgt.set(THREE.MathUtils.clamp(k.root.position.x + 1, -30, 18), 1.7 + k.root.position.y * 0.85, 0); }
    else { cameraAt(t, asp, tmp.pos, tmp.tgt); const calm = t < 0.8 ? 1 : 0.35; if (!reduced && pointer.current.on) { tmp.pos.x += (pointer.current.x / size.width - 0.5) * 0.5 * calm; tmp.pos.y -= (pointer.current.y / size.height - 0.5) * 0.24 * calm; } camera.position.copy(tmp.pos); }
    camera.lookAt(tmp.tgt); camera.updateMatrixWorld();
    // naslov je lijevo gore: na širokim ekranima kadar pomičemo udesno
    const cam = camera as THREE.PerspectiveCamera, sh = asp > 1.05 && !inFin ? (blue ? 0.03 : 0.11) * (1 - seg(t, 1.3, 1.9)) + 0.17 * seg(t, 6.9, 7.25) + 0.13 * seg(t, 2.5, 2.9) * (1 - seg(t, 3.75, 4.05)) + 0.09 * seg(t, 5.2, 5.6) * (1 - seg(t, 6.7, 7.1)) : 0;
    const dy = asp <= 1.05 ? (inFin ? 0 : 0.13 * (1 - seg(t, 3.95, 4.2) * (1 - seg(t, 5.08, 5.35)))) : 0;
    cam.fov = inFin ? 32 : fovAt(t); cam.setViewOffset(size.width, size.height, -sh * size.width, -dy * size.height, size.width, size.height);

    // leća
    const dpr = gl.getPixelRatio(), lensOk = !inFin && (t < 0.72 || (t > 7.45 && t < 7.95)); let want = 0; const p = pointer.current; const big = Math.min(210, size.width * 0.2) * (asp < 1 ? 1.35 : 1);
    if (lensOk && selected) {
      tmp.box.makeEmpty(); for (const it of k.items) if (it.part === selected) tmp.box.expandByPoint(it.center); tmp.box.getCenter(tmp.v);
      if (/gorivo|krilo|trap/.test(selected)) tmp.v.z = selected === "krilo" ? 2.6 : 1.4; tmp.v.project(camera);
      p.x = THREE.MathUtils.damp(p.x, (tmp.v.x * 0.5 + 0.5) * size.width, 7, dt); p.y = THREE.MathUtils.damp(p.y, (0.5 - tmp.v.y * 0.5) * size.height, 7, dt); want = big;
    } else if (lensOk && p.on) {
      tmp.ray.setFromCamera(new THREE.Vector2((p.x / size.width) * 2 - 1, 1 - (p.y / size.height) * 2), camera);
      want = tmp.boxes.some((b) => tmp.ray.ray.intersectsBox(b)) ? big : 0;
    }
    k.u.uR.value = THREE.MathUtils.damp(k.u.uR.value, want * dpr, want ? 9 : 12, dt); (k.u.uLens.value as THREE.Vector2).set(p.x * dpr, (size.height - p.y) * dpr);
    if (k.u.uR.value < 1) k.u.uR.value = 0;

    // isticanje
    const hot = selected ?? hovered.current;
    for (const it of k.items) if (it.emissive) { const e = it.emissive; const on = hot !== null && it.part === hot; e.emissive.lerp(on ? tmp.accent : BLACK, 1 - Math.exp(-10 * dt)); e.emissiveIntensity = 0.55; }
    if (hovered.current && !canHover(t)) hover(null);

    // oznake na dijelovima
    const placed: number[][] = [];
    for (const c of callouts) {
      const el = calloutEls.current?.[c.part]; if (!el) continue; const a = c.wide && asp < 1 ? 0 : seg(t, c.from, c.from + 0.12) * (1 - seg(t, c.to - 0.12, c.to));
      el.style.opacity = String(a); el.style.visibility = a > 0.01 ? "visible" : "hidden"; if (a <= 0.01) continue;
      const cand = k.items.filter((it) => it.part === c.part); let best = cand[0], bs = -1e9;
      for (const it of cand) { tmp.v.copy(it.center).add(it.mesh.position).project(camera); const s = -tmp.v.z + tmp.v.y * 0.002; if (s > bs) { bs = s; best = it; } }
      tmp.v.copy(best.center); if (best.mesh.parent && best.mesh.parent !== k.body) best.mesh.localToWorld(tmp.v); else tmp.v.add(best.mesh.position); tmp.v.project(camera);
const px = (tmp.v.x * 0.5 + 0.5) * size.width, py = (0.5 - tmp.v.y * 0.5) * size.height;
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      const lw = (el.lastElementChild as HTMLElement).offsetWidth + 38, dirs = ["ur", "dr", "ul", "dl"], was = el.dataset.dir ?? "ur";
      const rect = (q: string) => { const x0 = q[1] === "r" ? px : px - lw, y0 = q[0] === "u" ? py - 54 : py + 4; return [x0, y0, x0 + lw, y0 + 50]; };
      const fits = (q: string) => { const r = rect(q); return r[0] > 6 && r[2] < size.width - 6 && r[1] > 76 && r[3] < size.height - 6 && !placed.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]); };
      const dir = [was, ...dirs].find(fits) ?? was; el.dataset.dir = dir; placed.push(rect(dir));
    }
  });

  const move = (e: ThreeEvent<PointerEvent>) => { const it = kit.items.find((x) => x.mesh === e.object); if (!it || it.skin || !canHover(T.current)) return; e.stopPropagation(); hover(it.part ?? null); };
  return (
    <>
      <hemisphereLight ref={fill} args={["#ffd9b0", "#3a2c26", 0.6]} />
      <directionalLight ref={sun} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={8} shadow-camera-bottom={-6} shadow-camera-far={40} />
      <directionalLight position={SUN.clone().multiplyScalar(20)} intensity={2.4} color={blue ? "#8fd0ff" : "#ff8a3c"} />
      <mesh material={kit.sky} renderOrder={-10} frustumCulled={false} raycast={() => {}}><sphereGeometry args={[1, 48, 32]} /></mesh>
      <mesh material={kit.ground} rotation-x={-Math.PI / 2} position-y={-0.012} receiveShadow renderOrder={-8} raycast={() => {}}><planeGeometry args={[700, 700]} /></mesh>
      <mesh material={kit.disc} renderOrder={-5} frustumCulled={false} raycast={() => {}}><planeGeometry args={[2, 2]} /></mesh>
      <mesh material={kit.ring} renderOrder={20} frustumCulled={false} raycast={() => {}}><planeGeometry args={[2, 2]} /></mesh>
      <primitive object={kit.root} onPointerMove={move} onPointerOut={() => hover(null)} />
    </>
  );
}
const BLACK = new THREE.Color(0, 0, 0), WHITE = new THREE.Color("#ffffff");
export const PART_IDS = PARTS.map((p) => p.id);
