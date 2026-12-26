// 人物：單一骨架網格，一人只需一次繪製
import { THREE, C, Batch, M, damp } from './kit.js';

const B = { root: 0, spine: 1, head: 2, aL: 3, fL: 4, aR: 5, fR: 6, lL: 7, sL: 8, lR: 9, sR: 10 };
const J = [['root', null, 0, 0.92, 0], ['spine', 0, 0, 0.06, 0], ['head', 1, 0, 0.53, 0], ['aL', 1, 0.2, 0.44, 0], ['fL', 3, 0, -0.27, 0], ['aR', 1, -0.2, 0.44, 0], ['fR', 5, 0, -0.27, 0], ['lL', 0, 0.09, -0.02, 0], ['sL', 7, 0, -0.42, 0], ['lR', 0, -0.09, -0.02, 0], ['sR', 9, 0, -0.42, 0]];
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });

function body(o) {
  const parts = [], add = (bone, fn) => { const b = new Batch(); fn(b); const g = new THREE.Group(); b.build(g); g.children.forEach((m) => parts.push([bone, m.geometry])); };
  const { skin = C.skin1, hair = C.hair, top = C.tape, coat = null, pants = C.navy, shoe = '#2b2b2e', hat = null, glasses = false, long = false, skirt = false, vest = null, apron = null, beard = false } = o, sl = coat || top;
  add(B.root, (b) => { b.add(new THREE.SphereGeometry(0.165, 14, 10), 0, 0, 0, pants, { s: [1, 0.72, 0.78] }); if (skirt) b.lathe([[0.15, 0.06], [0.19, -0.1], [0.24, -0.4], [0.22, -0.4]], 0, 0, 0, pants, { seg: 16 }); if (coat) b.lathe([[0.172, 0.1], [0.185, -0.08], [0.21, -0.36], [0.19, -0.36]], 0, 0, 0, coat, { seg: 18, s: [1, 1, 0.8] }); });
  add(B.spine, (b) => {
    b.lathe([[0.02, -0.06], [0.15, -0.05], [0.158, 0.1], [0.185, 0.3], [0.185, 0.4], [0.13, 0.47], [0.055, 0.5], [0.05, 0.53]], 0, 0, 0, sl, { seg: 18, s: [1, 1, 0.68] });
    b.cyl(0.05, 0.055, 0.12, 0, 0.51, 0, skin, { seg: 12 });
    if (coat) { b.ext([[-0.05, 0.47], [0.05, 0.47], [0, 0.22]], 0.012, 0, 0, 0.118, top); [0.05, 0.13].forEach((y) => b.sph(0.009, 0.0, y, 0.115, C.dark, { seg: 6 })); b.box(0.07, 0.07, 0.01, 0.09, 0.27, 0.124, C.white); b.box(0.012, 0.05, 0.012, 0.08, 0.31, 0.128, C.tape); }
    if (vest) { b.lathe([[0.162, -0.03], [0.168, 0.1], [0.194, 0.3], [0.192, 0.4], [0.15, 0.455]], 0, 0, 0, vest, { seg: 18, s: [1, 1, 0.71] }); b.box(0.31, 0.03, 0.01, 0, 0.13, 0.121, '#eef3d0'); b.box(0.31, 0.03, 0.01, 0, 0.13, -0.121, '#eef3d0'); }
    if (apron) { b.box(0.22, 0.44, 0.012, 0, 0.13, 0.128, apron, { rd: 0.03 }); b.box(0.14, 0.09, 0.014, 0, 0.02, 0.134, C.dark, { rd: 0.02 }); }
    if (!coat && !apron) { b.box(0.055, 0.08, 0.008, 0.075, 0.24, 0.128, C.white, { rd: 0.01 }); }
  });
  add(B.head, (b) => {
    b.add(new THREE.SphereGeometry(0.118, 20, 16), 0, 0.12, 0, skin, { s: [0.92, 1.12, 0.98] });
    [-1, 1].forEach((s) => { b.sph(0.024, s * 0.108, 0.115, 0, skin, { seg: 8 }); b.add(new THREE.SphereGeometry(0.017, 8, 6), s * 0.043, 0.132, 0.1, '#fff', { s: [1, 0.85, 0.5] }); b.sph(0.0095, s * 0.043, 0.131, 0.1085, '#1c1512', { seg: 8 }); b.box(0.034, 0.007, 0.01, s * 0.043, 0.162, 0.104, hair, { r: [0, 0, -s * 0.1] }); if (glasses) { b.tor(0.026, 0.0035, s * 0.043, 0.13, 0.113, C.ink, { seg: 14 }); b.box(0.004, 0.004, 0.11, s * 0.073, 0.135, 0.06, C.ink); } });
    if (glasses) b.box(0.03, 0.005, 0.005, 0, 0.133, 0.115, C.ink);
    b.add(new THREE.SphereGeometry(0.015, 8, 6), 0, 0.105, 0.115, skin, { s: [0.9, 1.1, 1] }); b.add(new THREE.SphereGeometry(0.022, 10, 6), 0, 0.068, 0.103, '#a8493f', { s: [1, 0.28, 0.4] });
    if (beard) b.add(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI, Math.PI * 0.6, Math.PI * 0.4), 0, 0.1, 0.012, hair, { s: [0.95, 1.12, 1.05] });
    b.add(new THREE.SphereGeometry(0.127, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), 0, 0.128, -0.012, hair, { s: [0.95, 1.12, 1], r: [-0.3, 0, 0] });
    if (long) { b.add(new THREE.SphereGeometry(0.115, 14, 10), 0, 0.05, -0.045, hair, { s: [1, 1.45, 0.62] }); }
    if (hat) { b.add(new THREE.SphereGeometry(0.142, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.165, -0.005, hat, { s: [1, 1, 1.1], m: 'std' }); b.cyl(0.155, 0.16, 0.014, 0, 0.167, 0.012, hat, { s: [1, 1, 1.12] }); b.box(0.03, 0.02, 0.27, 0, 0.3, 0, hat, { rd: 0.009 }); }
  });
  for (const [a, f] of [[B.aL, B.fL], [B.aR, B.fR]]) { add(a, (b) => b.cap(0.047, 0.2, 0, -0.12, 0, sl)); add(f, (b) => { b.cap(0.039, 0.15, 0, -0.1, 0, coat || o.sleeve ? sl : skin); b.add(new THREE.SphereGeometry(0.042, 10, 8), 0, -0.245, 0.005, o.glove || skin, { s: [0.75, 1.2, 0.95] }); }); }
  for (const [l, s] of [[B.lL, B.sL], [B.lR, B.sR]]) { add(l, (b) => b.cap(0.072, 0.28, 0, -0.2, 0, skirt ? skin : pants)); add(s, (b) => { b.cap(0.055, 0.28, 0, -0.17, 0, skirt ? skin : pants); b.box(0.095, 0.075, 0.23, 0, -0.41, 0.045, shoe, { rd: 0.035 }); }); }
  // 合併為單一 SkinnedMesh
  const rest = J.map(([, p, x, y, z]) => [p, x, y, z]), wp = []; rest.forEach(([p, x, y, z], i) => (wp[i] = p == null ? [x, y, z] : [wp[p][0] + x, wp[p][1] + y, wp[p][2] + z]));
  let nv = 0, ni = 0; parts.forEach(([, g]) => { nv += g.attributes.position.count; ni += g.index.count; });
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), K = new Uint8Array(nv * 3), SI = new Uint16Array(nv * 4), SW = new Float32Array(nv * 4), I = new Uint16Array(ni); let v = 0, i = 0;
  for (const [bn, g] of parts) {
    const p = g.attributes.position.array, c = g.attributes.position.count, w = wp[bn]; for (let k = 0; k < c; k++) { P[(v + k) * 3] = p[k * 3] + w[0]; P[(v + k) * 3 + 1] = p[k * 3 + 1] + w[1]; P[(v + k) * 3 + 2] = p[k * 3 + 2] + w[2]; SI[(v + k) * 4] = bn; SW[(v + k) * 4] = 1; }
    N.set(g.attributes.normal.array, v * 3); K.set(g.attributes.color.array, v * 3); for (let k = 0; k < g.index.count; k++) I[i++] = g.index.array[k] + v; v += c;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); G.setAttribute('color', new THREE.BufferAttribute(K, 3, true)); G.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); G.setIndex(new THREE.BufferAttribute(I, 1));
  return G;
}

const all = [];
export class Person {
  constructor(parent, o) {
    this.o = o; const bones = J.map(([n, p, x, y, z]) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); return b; }); J.forEach(([, p], i) => p != null && bones[p].add(bones[i]));
    const m = (this.mesh = new THREE.SkinnedMesh(body(o.look || {}), mat)); m.add(bones[0]); m.bind(new THREE.Skeleton(bones)); m.castShadow = true; m.frustumCulled = true; m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius = 1.4;
    m.scale.setScalar(o.s || 1); m.position.set(...o.at); m.rotation.y = o.ry || 0; parent.add(m); this.b = bones; this.ph = Math.random() * 9; this.pose = o.pose || 'idle'; this.say = 0; this.line = 0; this.wp = 0; this.ry = o.ry || 0; this.wait = 0; all.push(this);
  }
  head(v) { return this.b[B.head].getWorldPosition(v).add(new THREE.Vector3(0, 0.38 * (this.o.s || 1), 0)); }
  talk(sec) { this.say = sec; }
  update(dt, cam) {
    const m = this.mesh, b = this.b, t = (this.ph += dt), o = this.o; const R = (i, x, y = 0, z = 0, k = 9) => { b[i].rotation.x = damp(b[i].rotation.x, x, k, dt); b[i].rotation.y = damp(b[i].rotation.y, y, k, dt); b[i].rotation.z = damp(b[i].rotation.z, z, k, dt); };
    let pose = this.pose, ry = this.ry;
    if (this.say > 0) { this.say -= dt; pose = 'talk'; const w = m.parent.worldToLocal(cam.position.clone()); ry = Math.atan2(w.x - m.position.x, w.z - m.position.z); }
    else if (o.path) {
      if (this.wait > 0) { this.wait -= dt; pose = o.stop || 'idle'; } else {
        const q = o.path[this.wp], dx = q[0] - m.position.x, dz = q[1] - m.position.z, d = Math.hypot(dx, dz); pose = 'walk'; ry = Math.atan2(dx, dz);
        if (d < 0.12) { this.wp = (this.wp + 1) % o.path.length; this.wait = q[2] || 0; if (q[3] != null) this.ry = q[3]; else this.ry = ry; } else { const v = Math.min(d, dt * (o.v || 1.05)); m.position.x += (dx / d) * v; m.position.z += (dz / d) * v; this.ry = ry; }
      }
    }
    let dy = ry - m.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); m.rotation.y += dy * Math.min(1, dt * 6);
    const br = Math.sin(t * 1.7) * 0.015; b[0].position.y = 0.92;
    if (pose === 'walk') { const s = Math.sin(t * 6.4), c = Math.cos(t * 6.4); R(B.lL, -s * 0.5, 0, 0, 20); R(B.lR, s * 0.5, 0, 0, 20); R(B.sL, Math.max(0, c) * 0.8, 0, 0, 20); R(B.sR, Math.max(0, -c) * 0.8, 0, 0, 20); R(B.aL, s * 0.42, 0, 0.08, 20); R(B.aR, -s * 0.42, 0, -0.08, 20); R(B.fL, -0.35); R(B.fR, -0.35); R(B.spine, 0.04); R(B.head, 0); b[0].position.y += Math.abs(c) * 0.02; return; }
    if (pose !== 'sit') { R(B.lL, 0, 0, 0.03); R(B.lR, 0, 0, -0.03); R(B.sL, 0); R(B.sR, 0); }
    if (pose === 'talk') { R(B.aR, -0.5 + Math.sin(t * 2.6) * 0.25, 0, -0.25); R(B.fR, -1.2 + Math.sin(t * 3.4) * 0.35, 0.3); R(B.aL, -0.15, 0, 0.12); R(B.fL, -0.5 + Math.sin(t * 2.1) * 0.15); R(B.head, Math.sin(t * 5) * 0.05, Math.sin(t * 1.3) * 0.1); R(B.spine, br); }
    else if (pose === 'wave') { R(B.aR, -0.3, 0, -2.5); R(B.fR, -0.3, 0, Math.sin(t * 8) * 0.5); R(B.aL, 0, 0, 0.1); R(B.fL, -0.2); R(B.head, 0); R(B.spine, br); }
    else if (pose === 'work') { R(B.aL, -0.75 + Math.sin(t * 2.2) * 0.12, 0, 0.12); R(B.aR, -0.75 + Math.cos(t * 2.7) * 0.12, 0, -0.12); R(B.fL, -0.85 + Math.sin(t * 3) * 0.1); R(B.fR, -0.85 + Math.cos(t * 3.3) * 0.1); R(B.head, 0.3, Math.sin(t * 0.6) * 0.12); R(B.spine, 0.1 + br); }
    else if (pose === 'point') { R(B.aR, -1.75, 0, -0.35); R(B.fR, -0.12); R(B.aL, 0, 0, 0.12); R(B.fL, -0.5); R(B.head, -0.18, -0.25); R(B.spine, br); }
    else if (pose === 'look') { R(B.aL, -0.45, 0, 0.35); R(B.aR, -0.45, 0, -0.35); R(B.fL, -1.7, -0.7); R(B.fR, -1.7, 0.7); R(B.head, -0.32 + Math.sin(t * 0.5) * 0.06, Math.sin(t * 0.4) * 0.3); R(B.spine, br); }
    else if (pose === 'tablet') { R(B.aL, -0.6, 0, 0.1); R(B.fL, -1.25, -0.35); R(B.aR, -0.55, 0, -0.1); R(B.fR, -1.2 + Math.sin(t * 4) * 0.06, 0.35); R(B.head, 0.32); R(B.spine, br); }
    else if (pose === 'sit') { b[0].position.y = 0.56; R(B.lL, -1.5, 0, 0.06); R(B.lR, -1.5, 0, -0.06); R(B.sL, 1.45); R(B.sR, 1.45); R(B.aL, -0.7, 0, 0.1); R(B.aR, -0.7, 0, -0.1); R(B.fL, -0.85 + Math.sin(t * 9) * 0.04, -0.15); R(B.fR, -0.85 + Math.cos(t * 11) * 0.04, 0.15); R(B.head, 0.08, Math.sin(t * 0.5) * 0.12); R(B.spine, 0.06 + br); }
    else { R(B.aL, 0, 0, 0.09); R(B.aR, 0, 0, -0.09); R(B.fL, -0.22); R(B.fR, -0.22); R(B.head, 0, Math.sin(t * 0.45) * 0.35); R(B.spine, br); }
  }
}
export const people = all;
