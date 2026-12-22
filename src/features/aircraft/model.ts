import * as THREE from "three";
type Row = { name: string; material: string; color: [number, number, number]; rough: number; metal: number; double: boolean; pos: number[]; nor: number[]; uv: number[] | null; idx: number[] };
export type ModelPart = { name: string; geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial };

/** Učitava geometriju koju stvara 3d/model-json.mjs. */
export class ModelLoader extends THREE.Loader<ModelPart[]> {
  load(url: string, onLoad: (d: ModelPart[]) => void, onProgress?: (e: ProgressEvent) => void, onError?: (e: unknown) => void) {
    const f = new THREE.FileLoader(this.manager); f.setResponseType("json");
    f.load(url, (d) => onLoad((d as unknown as Row[]).map((r) => {
      const g = new THREE.BufferGeometry(), at = (a: number[], k: number, n: number) => new THREE.BufferAttribute(Float32Array.from(a, (v) => v / k), n);
      g.setAttribute("position", at(r.pos, 1e4, 3)); g.setAttribute("normal", at(r.nor, 127, 3)); if (r.uv) g.setAttribute("uv", at(r.uv, 16384, 2)); g.setIndex(r.idx);
      return { name: r.name, geometry: g, material: new THREE.MeshStandardMaterial({ name: r.material, color: new THREE.Color(...r.color), roughness: r.rough, metalness: r.metal, side: r.double ? THREE.DoubleSide : THREE.FrontSide }) };
    })), onProgress, onError);
  }
}
