// 舞台：渲染器、鏡頭、光源、標註、點選
import { OrbitControls } from '../vendor/three/OrbitControls.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { THREE, clamp, damp } from './kit.js';

const Q = new URLSearchParams(location.search);
const gsap = window.gsap;

export class Stage {
  constructor(el) {
    this.el = el; this.taps = []; this.ups = []; this.tags = []; this.idle = 0; this.time = 0; this.frame = 0; this.on = {};
    const r = (this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.96; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.localClippingEnabled = true;
    // 不透明物件由近到遠畫（預設先依材質分組），被大印表機遮住的部分就不必重複計算
    r.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.material.id - b.material.id || a.id - b.id);
    el.append(r.domElement); r.domElement.setAttribute('aria-label', '3D 印表機原理館場景，可拖曳旋轉'); r.domElement.tabIndex = 0;
    const s = (this.scene = new THREE.Scene()); s.fog = new THREE.Fog('#cfe2ec', 150, 330);
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.55; pm.dispose();
    s.background = new THREE.Color('#cfe2ec');
    this.cam = new THREE.PerspectiveCamera(40, 1, 0.1, 500); this.cam.position.set(40, 34, 58);
    const c = (this.ctl = new OrbitControls(this.cam, r.domElement)); c.enableDamping = true; c.dampingFactor = 0.09; c.minDistance = 0.7; c.maxDistance = 170; c.maxPolarAngle = Math.PI * 0.495; c.rotateSpeed = 0.62; c.zoomSpeed = 0.9; c.panSpeed = 0.8; c.zoomToCursor = false;
    c.addEventListener('start', () => { this.idle = 0; this.tw?.kill(); this.tw = null; c.enabled = true; this.on.grab?.(); });
    this.hemi = new THREE.HemisphereLight('#eaf4fb', '#8c8a80', 1.0); s.add(this.hemi);
    const sun = (this.sun = new THREE.DirectionalLight('#fff3df', 2.7)); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; s.add(sun, sun.target);
    this.sunDir = new THREE.Vector3(0.42, 0.78, 0.5).normalize();
    this.off = { x: 0, y: 0, tx: 0, ty: 0 }; this.quality = Number(Q.get('q')) || 0; this.fix = Q.has('fix'); this.pr = Math.min(devicePixelRatio, 1.75); this.scale = 1;
    this.fpsAcc = 0; this.fpsN = 0; this.fps = 60;
    this.ray = new THREE.Raycaster(); this.tagBox = document.getElementById('tags'); this.#pick();
    new ResizeObserver(() => this.resize()).observe(el); this.resize();
  }
  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.w = w; this.h = h; this.r.setPixelRatio(this.pr * this.scale); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.on.resize?.();
  }
  // 介面遮住的區域（px）：把畫面中心移到露出的部分
  inset(l, r, t, b) { this.off.tx = -(l - r) / 2; this.off.ty = -(t - b) / 2; this.free = { w: this.w - l - r, h: this.h - t - b, l, t }; }
  // 依露出區域的長寬，決定鏡頭該退後多少
  fitK() { const f = this.free || { w: this.w, h: this.h }; const a = f.w / Math.max(1, this.h), b = f.h / Math.max(1, this.h); return Math.max(1, 1.34 / Math.max(0.3, a), 0.82 / Math.max(0.35, b)); }
  fly(p, t, dur = 2, done) {
    this.tw?.kill(); const cam = this.cam, tg = this.ctl.target, k = this.fitK(), T = new THREE.Vector3(...t), P = new THREE.Vector3(...p).sub(T).multiplyScalar(k).add(T); if (P.y < 0.35) P.y = 0.35;
    const p0 = cam.position.clone(), t0 = tg.clone(), d = p0.distanceTo(P), hop = Math.min(9, Math.max(0, d - 10) * 0.22), o = { u: 0 };
    if (dur <= 0) { cam.position.copy(P); tg.copy(T); done?.(); return; }
    this.ctl.enabled = true;
    this.tw = gsap.to(o, { u: 1, duration: clamp(dur * (0.6 + d * 0.022), 0.9, 3.6), ease: 'power2.inOut', onUpdate: () => { cam.position.lerpVectors(p0, P, o.u); cam.position.y += Math.sin(o.u * Math.PI) * hop; tg.lerpVectors(t0, T, o.u); }, onComplete: () => { this.tw = null; done?.(); } });
  }
  tap(obj, fn, name) { obj.userData.tap = fn; obj.userData.tapName = name; this.taps.push(obj); return obj; }
  #hit(x, y) {
    const b = this.r.domElement.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1), this.cam);
    const h = this.ray.intersectObjects(this.taps.filter((o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }), true)[0]; if (!h) return null;
    let o = h.object; while (o && !o.userData.tap) o = o.parent; return o ? { o, h } : null;
  }
  #pick() {
    const d = this.r.domElement; let sx = 0, sy = 0, st = 0, n = 0;
    d.addEventListener('pointerdown', (e) => { n++; sx = e.clientX; sy = e.clientY; st = performance.now(); if (this.on.down?.(e, this)) { this.ctl.enabled = false; } }, true);
    d.addEventListener('pointermove', (e) => { this.on.move?.(e, this); if (e.pointerType === 'mouse' && !e.buttons && this.frame % 4 === 0) { const q = this.#hit(e.clientX, e.clientY) || this.#tagAt(e.clientX, e.clientY); d.style.cursor = q ? 'pointer' : 'grab'; } });
    const up = (e) => {
      n = Math.max(0, n - 1); this.on.up?.(e, this); this.ctl.enabled = true;
      if (e.type === 'pointerup' && Math.hypot(e.clientX - sx, e.clientY - sy) < 7 && performance.now() - st < 500) { const t = this.#tagAt(e.clientX, e.clientY); if (t) return t.fn(); const q = this.#hit(e.clientX, e.clientY); if (q) q.o.userData.tap(q.h); }
    };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
  }
  #tagAt(x, y) { for (const t of this.tags) if (t.fn && t.vis) { const b = t.el.getBoundingClientRect(); if (x >= b.left - 4 && x <= b.right + 4 && y >= b.top - 6 && y <= b.bottom + 6) return t; } return null; }
  // 標註：文字＋引線，不攔截拖曳手勢
  setTags(list, group = 'step') {
    this.tags.filter((t) => t.group === group).forEach((t) => { t.el.remove(); t.ln.remove(); }); this.tags = this.tags.filter((t) => t.group !== group);
    const svg = this.tagBox.querySelector('svg');
    for (const a of list) {
      const el = document.createElement('div'); el.className = 'tag ' + (a.cls || ''); el.textContent = a.text; this.tagBox.append(el);
      const ln = document.createElementNS('http://www.w3.org/2000/svg', 'path'); svg.append(ln);
      this.tags.push({ ...a, el, ln, group, vis: false, y: null });
    }
    this.tags.forEach((t) => { t.bw = t.el.offsetWidth; t.bh = t.el.offsetHeight; });
  }
  #layoutTags(dt) {
    const v = new THREE.Vector3(), box = [], f = this.free || { l: 0, t: 0, w: this.w, h: this.h }, L = f.l + 4, R = f.l + f.w - 4, T = f.t + 4, B = f.t + f.h - 4;
    const act = []; for (const t of this.tags) {
      const p = typeof t.at === 'function' ? t.at() : t.at; if (!p) { this.#hide(t); continue; } v.copy(p); if (t.obj) t.obj.localToWorld(v); const d = v.distanceTo(this.cam.position); v.project(this.cam);
      if (v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02 || (t.max && d > t.max) || (t.min && d < t.min)) { this.#hide(t); continue; }
      t.px = ((v.x + 1) / 2) * this.w; t.py = ((1 - v.y) / 2) * this.h; t.d = d; if (t.px < L || t.px > R || t.py < T || t.py > B) { this.#hide(t); continue; } act.push(t);
    }
    act.sort((a, b) => (a.group === b.group ? a.py - b.py : a.group === 'step' ? -1 : 1));
    for (const t of act) {
      const pin = t.group !== 'step', side = t.px < (L + R) / 2 ? -1 : 1; let x = pin ? t.px - t.bw / 2 : side < 0 ? t.px - t.bw - 26 : t.px + 26, y = pin ? t.py - t.bh - 8 : t.py - t.bh / 2 - 14;
      if (!pin && (x < L || x + t.bw > R)) x = side < 0 ? t.px + 26 : t.px - t.bw - 26; x = clamp(x, L, Math.max(L, R - t.bw));
      let tries = 0; const hit = () => box.find((q) => x < q[2] + 4 && x + t.bw > q[0] - 4 && y < q[3] + 3 && y + t.bh > q[1] - 3); let h; while ((h = hit()) && tries++ < 14) y = pin ? h[1] - t.bh - 4 : h[3] + 4;
      if (pin ? tries > 2 || y < f.t : y + t.bh > B + 30) { this.#hide(t); continue; }
      box.push([x, y, x + t.bw, y + t.bh]); if (t.y == null || !t.vis) { t.x = x; t.y = y; } t.x = damp(t.x, x, 14, dt); t.y = damp(t.y, y, 14, dt);
      t.el.style.transform = `translate(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px)`; if (!t.vis) { t.vis = true; t.el.classList.add('on'); t.ln.style.display = ''; }
      const ex = t.x + t.bw / 2 < t.px ? t.x + t.bw : t.x, ey = t.y + t.bh / 2; t.ln.setAttribute('d', pin ? `M${t.px} ${t.y + t.bh}L${t.px} ${t.py}` : `M${ex.toFixed(1)} ${ey.toFixed(1)}L${t.px.toFixed(1)} ${t.py.toFixed(1)}m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`);
    }
  }
  #hide(t) { if (t.vis || t.vis === undefined || t.ln.style.display !== 'none') { t.vis = false; t.el.classList.remove('on'); t.ln.style.display = 'none'; } }
  dist(v) { return this.cam.position.distanceTo(v); }
  tick(dt) {
    this.frame++; this.time += dt; this.idle += dt;
    this.ctl.update();
    if (this.cam.position.y < 0.3) this.cam.position.y = 0.3;
    this.off.x = damp(this.off.x, this.off.tx, 5, dt); this.off.y = damp(this.off.y, this.off.ty, 5, dt);
    this.cam.setViewOffset(this.w, this.h, this.off.x, this.off.y, this.w, this.h);
    const dz = this.cam.position.distanceTo(this.ctl.target), near = clamp(dz * 0.02, 0.05, 0.6); if (Math.abs(near - this.cam.near) > 0.02) this.cam.near = near;
    this.cam.updateProjectionMatrix();
    for (const u of this.ups) u(dt, this.time);
    // 陰影範圍跟著觀看目標走，近看時更銳利
    const size = clamp(dz * 0.85, 7, 62); const every = size > 40 ? 12 : this.low ? 4 : 2;
    if (this.frame % every === 0 || !this.shS || Math.abs(this.shS - size) > size * 0.25) {
      if (!this.shS || Math.abs(this.shS - size) > size * 0.12 || this.sun.target.position.distanceTo(this.ctl.target) > size * 0.12) { this.shS = size; const S = this.sun.shadow.camera; S.left = S.bottom = -size; S.right = S.top = size; S.near = 1; S.far = 190; S.updateProjectionMatrix(); this.sun.target.position.copy(this.ctl.target); this.sun.position.copy(this.ctl.target).addScaledVector(this.sunDir, 90); }
      this.r.shadowMap.needsUpdate = true;
    }
    this.r.render(this.scene, this.cam); this.#layoutTags(dt); this.#adapt(dt);
  }
  // 依實際幀率調整解析度
  #adapt(dt) {
    if (dt > 0.4) return; this.fpsAcc += dt; this.fpsN++; if (this.fpsAcc < 2) return; this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = this.fpsN = 0;
    if (this.fix || this.quality || document.hidden) return;
    if (this.fps < 27 && this.scale > 0.55) { this.scale = Math.max(0.55, this.scale - 0.12); this.low = this.scale < 0.75; this.resize(); } else if (this.fps > 56 && this.scale < 1) { this.up = (this.up || 0) + 1; if (this.up > 4) { this.up = 0; this.scale = Math.min(1, this.scale + 0.08); this.resize(); } } else this.up = 0;
  }
  setQuality(q) { this.quality = q; this.scale = q === 1 ? 0.65 : 1; this.low = q === 1; this.pr = Math.min(devicePixelRatio, q === 3 ? 2 : 1.75); this.resize(); }
}
