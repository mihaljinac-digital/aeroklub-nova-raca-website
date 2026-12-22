import { Vector3 } from "three";
import { seg } from "./time";
export { FILM_END, FINALE, seg } from "./time";

type Key = [t: number, pos: [number, number, number], target: [number, number, number], fit?: number];
/** Kamera na tračnicama. fit = koliko se na uskim ekranima smije odmaknuti (0 = nimalo). */
const KEYS: Key[] = [
  [0, [-7.6, 1.35, 9.8], [0.7, 1.62, 0], 1],
  [0.55, [-7.2, 1.35, 8.2], [0.2, 1.5, 0], 1],
  [1.05, [-7.0, 1.55, 3.4], [-3.6, 1.32, 0], 0.6],
  [1.6, [-8.6, 1.3, 0.5], [-5.4, 1.29, 0], 0.4],
  [2.15, [-5.1, 1.42, 0.45], [-1.9, 1.3, 0], 0.2],
  [2.65, [-5.6, 2.1, 3.6], [-2.0, 1.35, 0], 0.7],
  [3.15, [-4.0, 1.95, 5.0], [-2.05, 1.22, 0], 0.8],
  [3.6, [-6.6, 2.3, 0.9], [-2.05, 1.22, 0], 0.8],
  // kroz propeler, između cilindara, preko ploče u kabinu i niz kostur trupa
  [3.92, [-4.2, 1.78, 0.32], [-1.4, 1.42, 0], 0.2],
  [4.12, [-2.5, 1.66, 0.08], [0, 1.52, 0], 0],
  [4.3, [-1.15, 1.98, 0], [0.7, 1.5, 0], 0],
  [4.42, [-0.78, 1.92, 0], [0.8, 1.45, 0], 0],
  [4.6, [-0.66, 1.88, 0], [0.9, 1.42, 0], 0],
  [4.72, [-0.42, 2.07, 0], [1.6, 1.62, 0], 0],
  [4.85, [0.2, 2.1, 0], [3, 1.7, 0], 0],
  [4.98, [0.95, 2.05, 0], [4, 1.6, 0], 0],
  [5.1, [1.6, 1.75, 0], [4.4, 1.5, 0], 0],
  [5.3, [1.4, 5.2, 7.2], [1.4, 1.2, 0], 0.6],
  [5.55, [-1.6, 7.0, 12.6], [0.2, 0.95, 0.2], 1],
  [6.05, [-5.6, 6.6, 12.6], [0, 1.0, 0.2], 1],
  [6.6, [-9.5, 3.0, 7.6], [0.5, 1.35, 0], 1],
  [7.1, [-9.6, 1.35, -1.6], [-1.5, 1.35, 0], 0.7],
  [7.8, [-8.4, 1.0, 4.4], [-0.6, 1.5, 0], 0.9],
];
const a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3();
const cr = (p0: Vector3, p1: Vector3, p2: Vector3, p3: Vector3, h0: number, h1: number, h2: number, u: number, out: Vector3) => {
  const u2 = u * u, u3 = u2 * u;
  for (const k of ["x", "y", "z"] as const) {
    const m1 = ((p2[k] - p0[k]) / (h0 + h1)) * h1 * 0.8, m2 = ((p3[k] - p1[k]) / (h1 + h2)) * h1 * 0.8;
    out[k] = (2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * p2[k] + (u3 - u2) * m2;
  }
};
/** Vidni kut: širi se dok je kamera u motoru i trupu. */
export const fovAt = (t: number) => 32 + 32 * seg(t, 3.88, 4.2) * (1 - seg(t, 5.08, 5.42));
export function cameraAt(t: number, aspect: number, pos: Vector3, target: Vector3) {
  let i = KEYS.findIndex((k, n) => n < KEYS.length - 1 && t <= KEYS[n + 1][0]);
  if (i < 0) i = KEYS.length - 2;
  const K = (n: number) => KEYS[Math.max(0, Math.min(KEYS.length - 1, n))];
  const h1 = K(i + 1)[0] - K(i)[0], h0 = K(i)[0] - K(i - 1)[0], h2 = K(i + 2)[0] - K(i + 1)[0], u = Math.max(0, Math.min(1, (t - K(i)[0]) / h1));
  for (const [w, out] of [[1, pos], [2, target]] as const) {
    a.fromArray(K(i - 1)[w]); b.fromArray(K(i)[w]); c.fromArray(K(i + 1)[w]); d.fromArray(K(i + 2)[w]);
    cr(a, b, c, d, h0, h1, h2, u, out);
  }
  const fit = (K(i)[3] ?? 1) * (1 - u) + (K(i + 1)[3] ?? 1) * u;
  const k = 1 + fit * Math.max(0, Math.min(1.5, 1.55 / aspect - 1));
  pos.sub(target).multiplyScalar(k).add(target);
  if (pos.y < 0.55) pos.y = 0.55;
}
