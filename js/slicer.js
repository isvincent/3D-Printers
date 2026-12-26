// 瀏覽器內的小型切片引擎：輪廓 → 內縮外牆 → 填充 → 支撐 → 線材網格
import { THREE } from './kit.js';

const TAU = Math.PI * 2;
export const TYPES = {
  outer: { n: '外牆', c: '#ec7a26' }, inner: { n: '內牆', c: '#f2c230' }, solid: { n: '實心面', c: '#8a56c2' },
  infill: { n: '填充', c: '#cf3b32' }, support: { n: '支撐', c: '#2f9d8f' }, skirt: { n: '裙邊', c: '#4c8fd6' },
};
const polar = (r, n = 96) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = r(a); return [Math.cos(a) * k, Math.sin(a) * k]; });
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const rrect = (w, d, r, n = 5) => { const o = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => { for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; o.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (d / 2 - r) + Math.sin(a) * r]); } }); return o; };
const gear = (N, ro, ri) => { const o = []; for (let i = 0; i < N; i++) for (const [f, r] of [[0, ri], [0.24, ri], [0.36, ro], [0.62, ro], [0.74, ri]]) { const a = ((i + f) / N) * TAU; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; };
const rev = (p) => p.slice().reverse();

// 每個模型：總高 h 與 at(z) → 多邊形（外圈逆時針、孔洞順時針）
export const SHAPES = {
  vase: { n: '扭轉花瓶', h: 2.7, at: (z) => { const u = z / 2.7, r = 1.06 + 0.42 * Math.sin(u * 4.1 + 0.35); return [polar((a) => r * (1 + 0.13 * Math.cos(5 * (a + u * 1.5))), 110)]; } },
  gear: { n: '傳動齒輪', h: 1.0, at: (z) => [gear(16, 1.75, 1.42), rev(polar(() => 0.5, 40)), ...(z > 0.5 ? [0, 1, 2, 3, 4, 5].map((i) => rev(polar(() => 0.2, 20).map(([x, y]) => [x + Math.cos(i * TAU / 6) * 0.95, y + Math.sin(i * TAU / 6) * 0.95]))) : [])] },
  plum: { n: '梅花盒', h: 1.35, at: (z) => { const p = (k) => polar((a) => k * (1.12 + 0.3 * Math.abs(Math.cos(2.5 * a))), 120); return z < 0.3 ? [p(1.15)] : [p(1.15), rev(p(0.86))]; } },
  arch: { n: '拱橋', h: 1.9, sup: true, at: (z) => { const R = 1.15; if (z >= R) return [rect(-1.75, -0.6, 1.75, 0.6)]; const x = Math.sqrt(R * R - z * z); return [rect(-1.75, -0.6, -x, 0.6), rect(x, -0.6, 1.75, 0.6)]; },
    support: (z) => { const R = 1.15; if (z > R - 0.02) return []; const x = Math.min(Math.sqrt(R * R - z * z) - 0.08, R * 0.72); return x > 0.12 ? [rect(-x, -0.5, x, 0.5)] : []; } },
  rocket: { n: '小火箭', h: 2.8, at: (z) => { const u = z / 2.8, r = u < 0.62 ? 0.52 + 0.1 * Math.sin(u * 4.5) : 0.6 * Math.sqrt(Math.max(0.015, 1 - Math.pow((u - 0.6) / 0.41, 2))); const f = Math.max(0, 0.85 * (1 - z / 1.15));
    return [polar((a) => { const k = Math.abs(((a / TAU) * 4 + 0.5) % 1 - 0.5); return r + (f > 0.02 && k < 0.055 ? f : 0); }, 144)]; } },
  cube: { n: '校正方塊', h: 1.5, at: () => [rrect(1.5, 1.5, 0.14)] },
};

const area = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
function offset(poly, d) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], b = poly[i], c = poly[(i + 1) % n];
    let e1x = b[0] - a[0], e1y = b[1] - a[1], e2x = c[0] - b[0], e2y = c[1] - b[1];
    const l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1; e1x /= l1; e1y /= l1; e2x /= l2; e2y /= l2;
    let nx = -(e1y + e2y), ny = e1x + e2x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const k = d / Math.max(0.5, nx * -e1y + ny * e1x); out.push([b[0] + nx * k, b[1] + ny * k]);
  }
  return Math.sign(area(out)) === Math.sign(area(poly)) ? out : null;
}
const inside = (polys, x, y) => { let c = false; for (const p of polys) for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

function scan(polys, ang, gap, out, type, phase = 0) {
  const ca = Math.cos(ang), sa = Math.sin(ang), rot = polys.map((p) => p.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]));
  let lo = 1e9, hi = -1e9; rot.forEach((p) => p.forEach(([, y]) => { lo = Math.min(lo, y); hi = Math.max(hi, y); }));
  let flip = false;
  for (let y = Math.ceil((lo - phase) / gap) * gap + phase; y < hi; y += gap) {
    const xs = []; for (const p of rot) for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y)) xs.push(((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]);
    xs.sort((a, b) => a - b); const seg = [];
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.06) seg.push([[xs[i], y], [xs[i + 1], y]]);
    if (flip) seg.reverse().forEach((s) => s.reverse()); flip = !flip;
    for (const s of seg) out.push({ type, pts: s.map(([x, yy]) => [x * ca - yy * sa, x * sa + yy * ca]) });
  }
}
// 螺旋二十四面體（gyroid）：sin x cos y + sin y cos z + sin z cos x = 0 的截線
function gyroid(polys, z, gap, out) {
  const k = TAU / (gap * 2), Z = z * k, cz = Math.cos(Z), sz = Math.sin(Z), sw = Math.abs(sz) > Math.abs(cz), R = 2.1;
  for (let row = -Math.ceil(R / (gap * 2)); row <= Math.ceil(R / (gap * 2)); row++) for (const br of [1, -1]) {
    let run = [], last = null; const end = () => { if (run.length > 2) out.push({ type: 'infill', pts: run }); run = []; };
    for (let u = -R; u <= R; u += gap / 5) {
      const U = u * k, a = sw ? sz : Math.sin(U), b = sw ? Math.cos(U) : cz, c = sw ? Math.sin(U) * cz : Math.cos(U) * sz, q = Math.hypot(a, b);
      if (Math.abs(c) > q) { end(); last = null; continue; }
      let V = Math.atan2(b, a) + br * Math.acos(-c / q); if (last != null) V += Math.round((last - V) / TAU) * TAU; last = V;
      const v = V / k + row * gap * 2, p = sw ? [v, u] : [u, v];
      if (inside(polys, p[0], p[1])) run.push(p); else end();
    } end();
  }
}

// 凸包：裙邊繞著外側走，凹角才不會自己交叉
function hull(p) {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const h = []; for (const q of L) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 1e-9) h.pop(); h.push(q); } h.pop(); return h; };
  const h = [...half(s), ...half(s.reverse())], area = (L) => L.reduce((a, q, i) => { const r = L[(i + 1) % L.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0); return Math.sign(area(h)) === Math.sign(area(p)) ? h : h.reverse();
}

export function slice(name, o = {}) {
  o = { lh: 0.07, lw: 0.11, walls: 2, infill: 0.15, pattern: 'grid', top: 3, bottom: 3, support: true, skirt: true, ...o };
  const S = typeof name === 'string' ? SHAPES[name] : name, H = o.h || S.h, n = Math.max(1, Math.min(o.layers || 1e9, Math.round(H / o.lh))), layers = [];
  for (let i = 0; i < n; i++) {
    const z = (i + 0.5) * o.lh, polys = S.at(z), out = []; let core = [];
    if (i === 0 && o.skirt) { const big = polys[0].length > 4 || polys.length === 1 ? offset(hull(polys[0]), -0.34) : null; if (big) for (let k = 0; k < 2; k++) out.push({ type: 'skirt', closed: true, pts: k ? offset(big, 0.1) : big }); }
    if (S.support && o.support) { const sp = S.support(z); if (sp.length) scan(sp, i % 2 ? 0 : Math.PI / 2, i > Math.round(1.05 / o.lh) ? 0.16 : 0.3, out, 'support'); }
    for (const p of polys) {
      const rings = []; for (let w = 0; w < o.walls; w++) { const q = offset(p, o.lw * (0.5 + w)); if (q) rings.unshift({ type: w ? 'inner' : 'outer', closed: true, pts: q }); }
      out.push(...rings); const c = offset(p, o.lw * (o.walls + 0.1)); if (c) core.push(c);
    }
    const solid = i < o.bottom || i >= n - o.top;
    if (core.length) {
      if (solid) scan(core, i % 2 ? Math.PI / 4 : -Math.PI / 4, o.lw, out, 'solid');
      else if (o.infill > 0.005) {
        const g = o.lw / o.infill;
        if (o.pattern === 'lines') scan(core, i % 2 ? Math.PI / 4 : -Math.PI / 4, g, out, 'infill');
        else if (o.pattern === 'tri') for (const a of [0, 1, 2]) scan(core, (a * Math.PI) / 3, g * 3, out, 'infill');
        else if (o.pattern === 'gyroid') gyroid(core, z, g * 1.22, out);
        else { scan(core, Math.PI / 4, g * 2, out, 'infill'); scan(core, -Math.PI / 4, g * 2, out, 'infill'); }
      }
    }
    layers.push(out);
  }
  return { layers, lh: o.lh, lw: o.lw, H: n * o.lh, o };
}

const PROF = [[-0.5, 0.5], [-0.3, 0], [0.3, 0], [0.5, 0.5], [0.32, 1], [-0.32, 1]].map(([a, b]) => { const nx = a * 1.6, ny = (b - 0.5) * 1.6, l = Math.hypot(nx, ny); return [a, b, nx / l, ny / l]; });
// 底面在 k=? 之間（兩個 b=0 的點），畫面看不到，略過以省面數
const QUADS = [0, 1, 2, 3, 4, 5].filter((k) => !(PROF[k][1] === 0 && PROF[(k + 1) % 6][1] === 0));

export function beadMaterial() {
  const u = { uNow: { value: 1e9 }, uHot: { value: 1.4 }, uMode: { value: 0 }, uCol: { value: new THREE.Color('#1d8d74') }, uGlow: { value: 1 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.02 });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float aT; varying float vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;');
    s.fragmentShader = 'varying float vT; uniform float uNow,uHot,uMode,uGlow; uniform vec3 uCol;\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vT>uNow) discard;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(uCol, vColor.rgb, uMode);')
      .replace('#include <emissivemap_fragment>', 'float hh=exp(-(uNow-vT)/uHot)*uGlow; totalEmissiveRadiance += vec3(1.0,.36,.07)*hh*1.3;');
  };
  return m;
}

// 把切片結果變成可逐步顯示的線材網格
export class PrintJob {
  constructor(sl, o = {}) {
    this.sl = sl; const maxSeg = o.seg || 0.32, P = [], T = [], N = [], Cc = [], I = [], col = new THREE.Color();
    const segT = [], segI = [], segX = [], segY = [], segZ = [], segE = [], segTy = []; let t = 0, v = 0; this.layerEnd = []; this.stat = { len: 0, travel: 0, retract: 0, by: {} };
    let px = null, pz = null; const mark = (x, y, z, e, ty) => { segT.push(t); segI.push(I.length); segX.push(x); segY.push(y); segZ.push(z); segE.push(e); segTy.push(ty); };
    sl.layers.forEach((L, li) => {
      const y0 = li * sl.lh;
      for (const path of L) {
        let pts = path.pts; if (path.closed) pts = [...pts, pts[0]];
        const q = []; for (let i = 0; i < pts.length; i++) { if (i) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / maxSeg); if (d < 1e-4) continue; for (let k = 1; k <= n; k++) q.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); } else q.push(pts[0]); }
        if (q.length < 2) continue;
        if (px != null) { const d = Math.hypot(q[0][0] - px, q[0][1] - pz); t += d * 0.35; this.stat.travel += d; if (d > 0.4) this.stat.retract++; }
        mark(q[0][0], y0, q[0][1], 0, path.type);
        col.set(TYPES[path.type].c); const n = q.length; let pv = -1;
        for (let i = 0; i < n; i++) {
          const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1];
          if (path.closed && (i === 0 || i === n - 1)) { tx = q[1][0] - q[n - 2][0]; tz = q[1][1] - q[n - 2][1]; }
          const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
          let s = { x: q[i][0], y: y0, z: q[i][1], w: sl.lw * 1.06, h: sl.lh * 1.04, skip: false };
          if (o.warp) o.warp(s, { li, i, n, type: path.type, nl: sl.layers.length });
          if (i) { const d = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); t += d; this.stat.len += d; this.stat.by[path.type] = (this.stat.by[path.type] || 0) + d; }
          if (s.skip) { pv = -1; mark(s.x, s.y, s.z, 1, path.type); continue; }
          for (const [pa, pb, na, nb] of PROF) { P.push(s.x + tz * pa * s.w, s.y + pb * s.h, s.z - tx * pa * s.w); N.push(tz * na * 127, nb * 127, -tx * na * 127); T.push(t); Cc.push(col.r * 255, col.g * 255, col.b * 255); }
          if (pv >= 0) for (const k of QUADS) { const k2 = (k + 1) % 6; I.push(pv + k, pv + k2, v + k, pv + k2, v + k2, v + k); }
          if (pv < 0 || i === n - 1) for (let k = 1; k < 5; k++) (i === n - 1 ? I.push(v, v + k, v + k + 1) : I.push(v, v + k + 1, v + k));
          pv = v; v += 6; mark(s.x, s.y, s.z, 1, path.type);
        }
        px = q[n - 1][0]; pz = q[n - 1][1];
      }
      this.layerEnd.push(t);
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 3, true));
    G.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(Cc), 3, true)); G.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(T), 1));
    G.setIndex(v > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); G.computeBoundingSphere();
    this.total = t; this.T = segT; this.I = segI; this.X = segX; this.Y = segY; this.Z = segZ; this.E = segE; this.Ty = segTy; this.count = I.length; this.now = t; this.k = 0;
    this.mat = o.mat || beadMaterial(); this.mesh = new THREE.Mesh(G, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.pos = { x: 0, y: 0, z: 0, e: 0, type: 'outer' };
  }
  // 將進度設為路徑長度 L，並回傳噴嘴位置
  set(L) {
    L = Math.max(0, Math.min(this.total, L)); this.now = L; const T = this.T; let a = 0, b = T.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (T[m] < L) a = m + 1; else b = m; }
    const j = a, i = Math.max(0, j - 1), f = T[j] > T[i] ? (L - T[i]) / (T[j] - T[i]) : 1, p = this.pos;
    p.x = this.X[i] + (this.X[j] - this.X[i]) * f; p.z = this.Z[i] + (this.Z[j] - this.Z[i]) * f; p.y = this.Y[j]; p.e = this.E[j]; p.type = this.Ty[j];
    this.mesh.geometry.setDrawRange(0, L >= this.total ? this.count : (this.I[j + 1] ?? this.count)); this.mat.userData.u.uNow.value = L >= this.total ? 1e9 : L; return p;
  }
  setLayer(n) { return this.set(n <= 0 ? 0 : this.layerEnd[Math.min(this.layerEnd.length, n) - 1]); }
  layer() { let i = 0; while (i < this.layerEnd.length - 1 && this.layerEnd[i] < this.now) i++; return i + 1; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); }
}
// 由切片結果估算真實用量。scale：場景 1 單位代表幾公釐
export function estimate(job, { mm = 25, speed = 80, dens = 1.24, flow = 1 } = {}) {
  const len = job.stat.len * mm * flow, w = job.sl.lw * mm, h = job.sl.lh * mm, vol = len * w * h;
  return { fil: vol / (Math.PI * 0.875 ** 2) / 1000, g: (vol / 1000) * dens, min: (len / speed + (job.stat.travel * mm) / 180 + job.stat.retract * 0.12) / 60, layers: job.layerEnd.length };
}
