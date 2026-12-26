// 幾何積木：把大量小零件合併成少數網格，減少繪製次數
import * as THREE from 'three';

export const C = {
  ink: '#1b2a33', dark: '#2a363d', steel: '#9aa7ae', alu: '#c3ccd1', white: '#f1f4f5', pale: '#dbe3e6',
  tape: '#1f63ad', kapton: '#eea21c', gold: '#c9962e', brass: '#d9a441', copper: '#c8743a', hot: '#e8502a',
  jade: '#1d8d74', plum: '#a83c6b', wood: '#c79a68', wood2: '#9c7046', green: '#3f7d4d', leaf: '#5b9a4b',
  floor: '#b9c3c7', concrete: '#c9c6bd', red: '#cf3b32', yellow: '#f2c230', uv: '#7a4dff', sky: '#a9d2ea',
  skin1: '#eebf98', skin2: '#d9a077', skin3: '#b67c55', hair: '#2a211e', navy: '#22395c', orange: '#ec7a26',
};

const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
export const M = {
  std: std({ roughness: 0.72, metalness: 0.02 }),
  gloss: std({ roughness: 0.28, metalness: 0.02 }),
  metal: std({ roughness: 0.34, metalness: 0.82 }),
  satin: std({ roughness: 0.5, metalness: 0.45 }),
  two: std({ roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  glass: std({ roughness: 0.08, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
  amber: std({ roughness: 0.12, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
};

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _n = new THREE.Matrix3(), _v = new THREE.Vector3();
const cache = new Map();
const cached = (key, make) => { let g = cache.get(key); if (!g) cache.set(key, (g = make())); return g; };

function roundedBox(w, h, d, r) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI);
  s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
  const b = Math.min(r * 0.45, d * 0.2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 3 });
  g.translate(0, 0, -(d - 2 * b) / 2);
  return g;
}

export class Batch {
  constructor() { this.l = new Map(); this.stack = [new THREE.Matrix4()]; }
  // 巢狀座標：在 fn 內加入的零件都套用這個位移與旋轉
  at(x, y, z, r, fn, s = 1) {
    if (typeof r === 'function') { fn = r; r = [0, 0, 0]; }
    const top = this.stack[this.stack.length - 1];
    _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.clone(), new THREE.Vector3(s, s, s)).premultiply(top);
    this.stack.push(m); fn(this); this.stack.pop(); return this;
  }
  add(g, x, y, z, color, o = {}) {
    const key = o.m || 'std';
    let L = this.l.get(key); if (!L) this.l.set(key, (L = []));
    const r = o.r || [0, 0, 0], s = o.s || 1;
    _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q, Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    m.premultiply(this.stack[this.stack.length - 1]);
    _c.set(color);
    L.push({ g, m, c: [_c.r, _c.g, _c.b] });
    return this;
  }
  box(w, h, d, x, y, z, color, o = {}) {
    if (o.rd) return this.add(cached(`rb${w},${h},${d},${o.rd}`, () => roundedBox(w, h, d, Math.min(o.rd, w / 2.01, h / 2.01))), x, y, z, color, o);
    return this.add(cached('box', () => new THREE.BoxGeometry(1, 1, 1)), x, y, z, color, { ...o, s: [w, h, d] });
  }
  cyl(rt, rb, h, x, y, z, color, o = {}) {
    const n = o.seg || 20;
    return this.add(cached(`c${rt},${rb},${h},${n},${o.open ? 1 : 0}`, () => new THREE.CylinderGeometry(rt, rb, h, n, 1, !!o.open)), x, y, z, color, o);
  }
  // 沿 X 或 Z 軸躺平的圓柱
  cx(r, h, x, y, z, color, o = {}) { return this.cyl(r, r, h, x, y, z, color, { ...o, r: [0, 0, Math.PI / 2] }); }
  cz(r, h, x, y, z, color, o = {}) { return this.cyl(r, r, h, x, y, z, color, { ...o, r: [Math.PI / 2, 0, 0] }); }
  sph(r, x, y, z, color, o = {}) { const n = o.seg || 16; return this.add(cached(`s${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7))), x, y, z, color, o); }
  tor(R, r, x, y, z, color, o = {}) { const n = o.seg || 28; return this.add(cached(`t${R},${r},${n},${o.arc || 0}`, () => new THREE.TorusGeometry(R, r, 8, n, o.arc || Math.PI * 2)), x, y, z, color, o); }
  cap(r, h, x, y, z, color, o = {}) { return this.add(cached(`cp${r},${h}`, () => new THREE.CapsuleGeometry(r, h, 5, 12)), x, y, z, color, o); }
  lathe(pts, x, y, z, color, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.seg || 32, o.from || 0, o.len || Math.PI * 2), x, y, z, color, o); }
  tube(pts, r, color, o = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', o.t ?? 0.4);
    return this.add(new THREE.TubeGeometry(c, o.n || pts.length * 6, r, o.seg || 7, false), 0, 0, 0, color, o);
  }
  // 平面多邊形往 z 方向擠出
  ext(pts, d, x, y, z, color, o = {}) {
    const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!o.bv, bevelThickness: o.bv || 0, bevelSize: o.bv || 0, bevelSegments: 1, curveSegments: o.cs || 10 });
    return this.add(g, x, y, z, color, o);
  }
  build(parent, o = {}) {
    const out = [];
    for (const [key, L] of this.l) {
      let nv = 0, ni = 0;
      for (const { g } of L) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), col = new Uint8Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let v = 0, i = 0;
      for (const { g, m, c } of L) {
        const p = g.attributes.position, n = g.attributes.normal; _n.getNormalMatrix(m);
        const flip = m.determinant() < 0, cr = c[0] * 255, cg = c[1] * 255, cb = c[2] * 255;
        for (let k = 0; k < p.count; k++) {
          const a = (v + k) * 3;
          _v.fromBufferAttribute(p, k).applyMatrix4(m); pos[a] = _v.x; pos[a + 1] = _v.y; pos[a + 2] = _v.z;
          _v.fromBufferAttribute(n, k).applyMatrix3(_n).normalize(); nor[a] = _v.x * 127; nor[a + 1] = _v.y * 127; nor[a + 2] = _v.z * 127;
          col[a] = cr; col[a + 1] = cg; col[a + 2] = cb;
        }
        const cnt = g.index ? g.index.count : p.count;
        for (let k = 0; k < cnt; k += 3) {
          const A = g.index ? g.index.getX(k) : k, B = g.index ? g.index.getX(k + 1) : k + 1, D = g.index ? g.index.getX(k + 2) : k + 2;
          idx[i++] = v + A; idx[i++] = v + (flip ? D : B); idx[i++] = v + (flip ? B : D);
        }
        v += p.count;
      }
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      G.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
      G.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
      G.setIndex(new THREE.BufferAttribute(idx, 1));
      G.computeBoundingSphere();
      const mesh = new THREE.Mesh(G, o.mat?.[key] || M[key]);
      const solid = key !== 'glass' && key !== 'amber' && key !== 'glow';
      mesh.castShadow = solid && o.cast !== false; mesh.receiveShadow = solid;
      if (!solid) mesh.renderOrder = 2;
      parent.add(mesh); out.push(mesh);
    }
    this.l.clear();
    return out;
  }
}

// 會動的零件：獨立群組，內部仍合併
export function part(parent, x, y, z, fn, o) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const b = new Batch(); fn(b, g); b.build(g, o); return g;
}

export const FONT = '"Kuan", "Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif';
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { g, w, h };
  return t;
}

// 立牌文字
export function sign(parent, text, x, y, z, w, h, o = {}) {
  const px = o.px || 128, W = Math.round(w * px), H = Math.round(h * px);
  const t = canvasTex(W, H, (g) => {
    if (o.bg) { g.fillStyle = o.bg; g.beginPath(); g.roundRect(0, 0, W, H, (o.round ?? 0.14) * H); g.fill(); }
    const lines = String(text).split('\n'); let fs = (H / lines.length) * (o.fs || 0.62);
    g.font = `700 ${fs}px ${FONT}`; const mw = Math.max(...lines.map((s) => g.measureText(s).width));
    if (mw > W * 0.9) fs *= (W * 0.9) / mw;
    g.font = `700 ${fs}px ${FONT}`; g.fillStyle = o.fg || '#fff'; g.textBaseline = 'middle'; g.textAlign = o.align || 'center';
    lines.forEach((s, i) => g.fillText(s, o.align === 'left' ? W * 0.05 : W / 2, (H * (i + 0.53)) / lines.length));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, side: o.two ? THREE.DoubleSide : THREE.FrontSide }));
  m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); parent.add(m); return m;
}

// 會更新的顯示器：draw(g, w, h, t)
export class Screen {
  constructor(parent, x, y, z, w, h, draw, o = {}) {
    this.W = o.W || 512; this.H = Math.round((this.W * h) / w); this.draw = draw; this.hz = o.hz || 8; this.acc = 9; this.t = 0;
    this.tex = canvasTex(this.W, this.H, (g) => { g.fillStyle = '#0e2029'; g.fillRect(0, 0, this.W, this.H); });
    this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }));
    this.mesh.position.set(x, y, z); if (o.r) this.mesh.rotation.set(...o.r); parent.add(this.mesh);
    if (o.frame !== false) {
      const f = part(this.mesh, 0, 0, -0.03, (b) => b.box(w + 0.12, h + 0.12, 0.05, 0, 0, 0, o.frame || C.ink, { rd: 0.05, m: 'gloss' }));
      f.children[0].castShadow = false;
    }
    if (o.tap) this.mesh.userData.tap = o.tap;
  }
  update(dt, on = true) {
    this.t += dt; this.acc += dt;
    if (this.acc < 1 / (on ? this.hz : 0.4)) return;
    this.acc = 0; const { g, w, h } = this.tex.userData; g.save(); this.draw(g, w, h, this.t); g.restore(); this.tex.needsUpdate = true;
  }
}

// 顯示器共用的繪圖小工具
export const S = {
  bg(g, w, h, title, col = '#0e2029') {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    if (title) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, 0, w, 42); this.txt(g, title, 16, 22, 22, '#eaf3f6'); }
  },
  txt(g, s, x, y, size, col = '#fff', align = 'left', w = 700) { g.font = `${w} ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); },
  bar(g, x, y, w, h, p, col) { g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(x, y, Math.max(h, w * Math.min(1, Math.max(0, p))), h, h / 2); g.fill(); },
  line(g, pts, col, lw = 3) { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); },
  gauge(g, x, y, r, p, col, val, lab) {
    g.lineWidth = r * 0.2; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(x, y, r, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.strokeStyle = col; g.beginPath(); g.arc(x, y, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.min(1, Math.max(0.01, p)))); g.stroke(); g.lineCap = 'butt';
    this.txt(g, val, x, y, r * 0.44, '#fff', 'center'); this.txt(g, lab, x, y + r * 0.78, r * 0.27, '#a9c0ca', 'center');
  },
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 溫度轉顏色（暗紅 → 橙 → 黃白）
const HOT = [[0, '#2b4fa8'], [0.25, '#2fa3a0'], [0.5, '#f0c13a'], [0.75, '#ee6a25'], [1, '#d42a1c']].map(([k, c]) => [k, new THREE.Color(c)]);
export function heat(p, out = new THREE.Color()) {
  p = clamp(p); for (let i = 1; i < HOT.length; i++) if (p <= HOT[i][0]) return out.lerpColors(HOT[i - 1][1], HOT[i][1], (p - HOT[i - 1][0]) / (HOT[i][0] - HOT[i - 1][0]));
  return out.copy(HOT[4][1]);
}
export { THREE };
