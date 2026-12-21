// Turns a loaded model into scene objects: plain meshes, or skinned characters with a small skeleton.
// Bones are rebuilt axis-aligned (x right, y up, z forward) at the joint positions the exporter stored, so game code can
// rotate, move and squash them with the same simple numbers it always used.
import * as THREE from 'three';
import { model } from './assets.js';
import { pbr, solo } from './mat.js';

// a static object. opts go to pbr(); every part shares geometry and material with all its siblings
export function still(id, opts = {}, name) {
  const M = model(id); if (!M) return null;
  const mk = (p) => { const m = new THREE.Mesh(p.geo, pbr(p.mat, opts)); m.castShadow = opts.shadow !== false; m.receiveShadow = true; m.name = p.name || id; return m; };
  if (name) { const p = M.parts.find((q) => q.name === name); return p ? mk(p) : null; }
  if (M.parts.length === 1) return mk(M.parts[0]);
  const g = new THREE.Group(); for (const p of M.parts) if (!/^lod/.test(p.name || '')) g.add(mk(p)); return g;
}
export const part = (id, name, opts) => still(id, opts, name);

// a skinned character: { root, bones: {name: Bone}, mesh, rest: {name: Vector3} }
export function rigged(id, opts = {}) {
  const M = model(id); if (!M || !M.joints) return null;
  const root = new THREE.Group(), bones = {}, list = [], rest = {};
  for (const j of M.joints) { // [name, parent, x, y, z]
    const holder = new THREE.Object3D(), b = new THREE.Bone(); b.name = j[0]; const P = j[1] ? rest[j[1]] : null;
    holder.position.set(j[2] - (P ? P.x : 0), j[3] - (P ? P.y : 0), j[4] - (P ? P.z : 0)); holder.add(b); (j[1] ? bones[j[1]] : root).add(holder);
    bones[j[0]] = b; rest[j[0]] = new THREE.Vector3(j[2], j[3], j[4]); list.push(b);
  }
  const inv = M.inv || (M.inv = M.joints.map((j) => new THREE.Matrix4().makeTranslation(-j[2], -j[3], -j[4]))), sk = new THREE.Skeleton(list, inv);
  const meshes = [];
  for (const p of M.parts) {
    if (/^lod/.test(p.name || '')) continue;
    if (!p.geo.attributes.skinIndex) { const o = new THREE.Mesh(p.geo, pbr(p.mat, opts)); o.castShadow = o.receiveShadow = true; o.name = p.name; root.add(o); meshes.push(o); continue; }
    const m = new THREE.SkinnedMesh(p.geo, pbr(p.mat, Object.assign({ skin: 1 }, opts))); m.bind(sk, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.name = p.name;
    // the pose never strays far from the rest shape, so one generous sphere is enough for culling
    m.boundingSphere = p.geo.boundingSphere.clone(); m.boundingSphere.radius *= 1.35; root.add(m); meshes.push(m);
  }
  return { root, bones, rest, meshes, mesh: meshes[0], M };
}

// materials whose burn or heat is animated belong to one object only
export function own(obj) { const out = []; obj.traverse((o) => { if (o.isMesh && o.material && o.material.userData.u) { o.material = solo(o.material); out.push(o.material.userData.u); } }); return out; }

// burn / hot-metal hooks used by game.js: userData.burn(k) and userData.glowMat.emissive
export function burnable(g) { let u = null; g.userData.burn = (k) => { u = u || own(g); for (const q of u) q.uBurn.value = k; }; return g; }
export function heatable(g) {
  let u = null; const e = { setRGB(r) { u = u || own(g); for (const q of u) q.uHeat.value = r; } };
  g.userData.glowMat = { emissive: e }; return g;
}
