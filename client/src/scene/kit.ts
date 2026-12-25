/** Kit: çok parçalı modeli tek ağda birleştirir (köşe renkleriyle). Çizim çağrısını düşük tutar. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type V3 = [number, number, number];
const vc = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
export const MATS = {
  soft: vc({ roughness: 0.85 }), shiny: vc({ roughness: 0.28, metalness: 0.25 }), metal: vc({ roughness: 0.38, metalness: 0.75 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }),
};
export class Kit {
  private geos: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 | number = 1, boost = 1): this {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), sc));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r * boost; a[i * 3 + 1] = c.g * boost; a[i * 3 + 2] = c.b * boost; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.geos.push(g); return this;
  }
  get empty() { return !this.geos.length; }
  geometry() { return mergeGeometries(this.geos)!; }
  build(m: THREE.Material = MATS.soft, shadow = true) {
    const o = new THREE.Mesh(this.geos.length ? this.geometry() : new THREE.BufferGeometry(), m); o.castShadow = shadow; o.receiveShadow = shadow; return o;
  }
}
