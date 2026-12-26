// 中央展品：放大 20 倍、照真實切片路徑運作的 CoreXY 熔融沉積印表機
import { THREE, C, Batch, part, Screen, S, sign, clamp, damp, lerp, heat, canvasTex, rng } from '../kit.js';
import { slice, PrintJob, SHAPES, TYPES, beadMaterial } from '../slicer.js';

const NZ = 5.6, GY = 6.95, LH = 0.07, SHOW = ['vase', 'gear', 'arch', 'rocket', 'plum'];
export const FIL = { jade: ['#1d8d74', '玉綠'], orange: ['#ec6f22', '橘色'], plum: ['#b23c70', '梅紅'], blue: ['#2a6fc0', '寶藍'], white: ['#e9ecec', '白色'] };

export default function printer(ctx) {
  const { G, stage, audio } = ctx, b = new Batch(), al = C.alu, sat = { m: 'satin' }, met = { m: 'metal' };
  // 台座與階梯
  b.box(12.4, 0.35, 11, 0, 0.175, 0, '#6d7d86', { rd: 0.12 }); b.box(12, 0.06, 10.6, 0, 0.37, 0, '#39474f'); b.box(3, 0.18, 0.7, 0, 0.09, 5.8, '#8b989f'); b.box(12.2, 0.05, 0.12, 0, 0.4, 5.3, C.kapton, { m: 'gloss' });
  // 鋁擠框架
  const W = 4.2, D = 3.8, col = (x, z) => { b.box(0.36, 7.8, 0.36, x, 4.3, z, al, sat); for (const s of [-1, 1]) { b.box(0.05, 7.7, 0.02, x, 4.3, z + s * 0.182, '#7e8b92'); b.box(0.02, 7.7, 0.05, x + s * 0.182, 4.3, z, '#7e8b92'); } };
  for (const x of [-W, W]) for (const z of [-D, D]) { col(x, z); b.box(0.5, 0.14, 0.5, x, 0.47, z, C.ink); }
  for (const y of [1.55, 8.1]) { for (const z of [-D, D]) { b.box(W * 2 - 0.36, 0.32, 0.36, 0, y, z, al, sat); b.box(W * 2 - 0.4, 0.05, 0.02, 0, y, z + 0.182, '#7e8b92'); } for (const x of [-W, W]) b.box(0.36, 0.32, D * 2 - 0.36, x, y, 0, al, sat); }
  for (const x of [-W, W]) for (const z of [-D, D]) for (const y of [1.55, 8.1]) for (const s of [-1, 1]) b.box(0.3, 0.3, 0.06, x - Math.sign(x) * 0.34, y - 0.3 * Math.sign(y - 4), z + s * 0.12, '#59666d', { r: [0, 0, 0.78] });
  // 電控底艙
  b.box(8, 0.9, 7.2, 0, 0.92, 0, '#1f2d35'); b.box(7.9, 0.1, 7.1, 0, 1.4, 0, '#2c3c45'); b.box(2.2, 0.62, 0.05, -2.4, 0.95, 3.63, '#8c9aa1', met); for (let i = 0; i < 12; i++) b.box(0.08, 0.44, 0.03, -3.3 + i * 0.165, 0.95, 3.67, C.ink);
  b.box(1.5, 0.5, 0.05, 2.7, 0.95, 3.63, C.tape, { rd: 0.06, m: 'gloss' }); b.cz(0.11, 0.08, 3.25, 0.95, 3.68, '#d7332a', { m: 'gloss' });
  b.box(0.1, 6.1, 7, W + 0.02, 4.8, 0, '#bcd3dc', { m: 'glass' }); b.box(0.1, 6.1, 7, -W - 0.02, 4.8, 0, '#bcd3dc', { m: 'glass' }); b.box(7.8, 6.1, 0.08, 0, 4.8, -D - 0.02, '#4a5a63');
  // Y 軸線軌、三支導螺桿的導柱
  for (const x of [-3.72, 3.72]) { b.box(0.16, 0.14, 7.1, x, GY - 0.24, 0, '#dfe6e9', met); b.box(0.3, 0.2, 7.3, x, GY - 0.42, 0, al, sat); }
  const LS = [[-3.45, 1.1], [3.45, 1.1], [0, -3.25]]; for (const [x, z] of LS) { b.cyl(0.24, 0.24, 0.3, x, 1.58, z, C.ink); b.box(0.52, 0.4, 0.52, x, 1.7, z, '#2a3338', { rd: 0.08 }); b.cyl(0.065, 0.065, 4.4, x + 0.34, 4.05, z, '#e8eef0', { ...met, seg: 12 }); b.box(0.7, 0.12, 0.4, x + 0.15, 6.28, z, '#59666d'); }
  // 馬達（後方兩角）與前方惰輪座
  for (const s of [-1, 1]) { b.box(0.84, 0.9, 0.84, s * 3.55, 6.62, -3.3, '#242c31', { rd: 0.12 }); b.box(0.86, 0.14, 0.86, s * 3.55, 7.08, -3.3, '#aab6bc', { ...met, rd: 0.12 }); b.cyl(0.05, 0.05, 0.7, s * 3.55, 7.4, -3.3, '#e8eef0', met); b.cyl(0.04, 0.04, 0.8, s * 3.72, 7.5, 3.3, '#e8eef0', met); b.box(0.5, 0.1, 0.6, s * 3.74, 7.84, 3.3, '#59666d'); }
  // 照明燈條
  b.box(7.4, 0.06, 0.12, 0, 7.92, 3.55, '#fff7e6', { m: 'glow' }); b.box(7.4, 0.06, 0.12, 0, 7.92, -3.55, '#fff7e6', { m: 'glow' });
  // 線盤架
  b.box(0.2, 0.2, 1.2, -4.6, 6.0, 0.3, al, sat); b.cx(0.09, 1.1, -5.0, 6.0, 0.3, '#dfe6e9', met);
  // 防護欄杆
  for (const s of [-1, 1]) { for (const z of [-4.9, -1.6, 1.7, 5]) b.cyl(0.035, 0.035, 0.95, s * 6, 0.87, z, C.kapton, { seg: 8, m: 'gloss' }); for (const y of [0.86, 1.34]) b.cz(0.03, 9.9, s * 6, y, 0.05, C.kapton, { seg: 8, m: 'gloss' }); }
  // 控制台
  b.box(2.1, 0.12, 0.9, 5, 1.35, 4.45, '#e4eaec', { rd: 0.05 }); b.box(0.14, 0.95, 0.6, 4.15, 0.87, 4.45, '#8b989f'); b.box(0.14, 0.95, 0.6, 5.85, 0.87, 4.45, '#8b989f'); b.box(0.12, 0.7, 0.1, 5, 1.7, 4.3, C.ink); b.box(0.9, 0.03, 0.32, 4.9, 1.425, 4.7, '#2a363d', { rd: 0.02 }); b.box(0.14, 0.03, 0.2, 5.6, 1.425, 4.72, '#2a363d', { rd: 0.02 });
  b.build(G);
  sign(G, '放大二十倍的 3D 印表機', 0, 8.1, D + 0.2, 4.4, 0.34, { fg: '#17303c', fs: 0.86 });

  // ── 會動的部分 ──
  const screws = LS.map(([x, z]) => part(G, x, 4.05, z, (q) => { q.cyl(0.075, 0.075, 4.4, 0, 0, 0, '#d8c28a', { ...met, seg: 12 }); for (let i = 0; i < 24; i++) q.tor(0.085, 0.018, 0, -2.15 + i * 0.187, 0, '#b89a52', { ...met, r: [Math.PI / 2 + 0.12, 0, 0], seg: 12 }); }));
  const bed = part(G, 0, 2.6, 0, (q) => {
    q.box(5.7, 0.14, 5.3, 0, -0.3, 0, '#c7d0d4', { ...sat, rd: 0.2 }); q.box(5.5, 0.05, 5.1, 0, -0.2, 0, '#b5452f', { rd: 0.1 }); q.box(6.2, 0.22, 0.4, 0, -0.52, 1.1, al, sat); q.box(0.4, 0.22, 5.6, 0, -0.52, -0.6, al, sat);
    for (const [x, z] of LS) { q.cyl(0.2, 0.2, 0.34, x, -0.5, z, C.brass, met); q.box(0.75, 0.14, 0.42, x + 0.12, -0.52, z, '#3a474e'); } for (const x of [-2.5, 2.5]) for (const z of [-2.3, 2.3]) q.cyl(0.07, 0.07, 0.2, x, -0.4, z, C.kapton, { seg: 10 });
    q.tube([[2.6, -0.3, -2.6], [3.1, -0.9, -3.0], [3.2, -1.4, -3.2]], 0.05, '#1c1c1e');
  });
  // 彈簧鋼板：可彎曲
  const plateG = new THREE.BoxGeometry(5.3, 0.05, 4.9, 24, 1, 1), plateT = canvasTex(512, 480, (g, w, h) => {
    const r = rng(4); g.fillStyle = '#b98a35'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,225,150,.16)' : 'rgba(80,50,10,.16)'; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = 'rgba(60,38,8,.5)'; g.lineWidth = 1.5; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo((i * w) / 10, 0); g.lineTo((i * w) / 10, h); g.moveTo(0, (i * h) / 10); g.lineTo(w, (i * h) / 10); g.stroke(); }
    g.fillStyle = 'rgba(50,30,5,.75)'; g.font = '700 17px sans-serif'; g.fillText('PEI 彈簧鋼板　250 × 230 mm', 14, h - 14);
  });
  const plate = new THREE.Mesh(plateG, new THREE.MeshStandardMaterial({ map: plateT, roughness: 0.5, metalness: 0.35 })); plate.receiveShadow = plate.castShadow = true; plate.position.y = -0.14; bed.add(plate); const plate0 = plateG.attributes.position.array.slice();
  const holder = new THREE.Group(); holder.position.y = -0.115; bed.add(holder);
  // 熱床溫度圖
  const thermT = canvasTex(128, 120, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 5, w / 2, h / 2, 82); r.addColorStop(0, '#ee3b1c'); r.addColorStop(0.55, '#ee8a25'); r.addColorStop(0.85, '#f0d23a'); r.addColorStop(1, '#4fb38a'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const therm = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 4.9), new THREE.MeshBasicMaterial({ map: thermT, transparent: true, opacity: 0, depthWrite: false })); therm.rotation.x = -Math.PI / 2; therm.position.y = -0.108; bed.add(therm);
  // 床面網格（自動調平）
  const MN = 7, meshH = (u, v) => 0.17 * Math.sin(u * 2.6 + 0.5) * Math.cos(v * 2.2) + 0.12 * u * v - 0.06 * v;
  const mg = new THREE.PlaneGeometry(4.8, 4.4, MN - 1, MN - 1); mg.rotateX(-Math.PI / 2); mg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MN * MN * 3).fill(0.3), 3));
  const meshOv = new THREE.Group(); meshOv.add(new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })), new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: '#fff', wireframe: true, transparent: true, opacity: 0.6 }))); meshOv.position.y = 0.12; meshOv.visible = false; bed.add(meshOv);

  const beam = part(G, 0, GY, 0, (q) => { q.box(7.3, 0.3, 0.3, 0, -0.08, -0.2, '#2b343a', { m: 'satin', rd: 0.05 }); q.box(7.1, 0.1, 0.07, 0, -0.08, -0.02, '#e6ecee', met); for (const s of [-1, 1]) { q.box(0.62, 0.2, 0.8, s * 3.72, -0.12, -0.1, '#39464d', { rd: 0.05 }); q.cyl(0.05, 0.05, 0.75, s * 3.4, 0.45, -0.1, '#e8eef0', met); q.box(0.5, 0.08, 0.5, s * 3.45, 0.85, -0.1, '#59666d'); } });
  const head = part(G, 0, 0, 0, (q) => {
    q.box(1.25, 1.35, 0.72, 0, 7.0, 0.42, '#20292f', { rd: 0.14, m: 'gloss' }); q.box(1.1, 0.5, 0.5, 0, 7.9, 0.4, '#2d3940', { rd: 0.1 }); q.box(0.5, 0.42, 0.42, 0.35, 8.05, 0.2, '#14191c', { rd: 0.06 }); q.box(0.9, 0.5, 0.2, 0, 6.88, 0.0, '#7c8a91', met);
    q.box(0.9, 0.14, 0.02, 0, 7.5, 0.79, C.kapton, { m: 'gloss' }); q.cyl(0.09, 0.09, 0.2, 0, 8.22, 0.4, C.tape, { m: 'gloss' });
    q.cyl(0.05, 0.05, 0.3, 0, 6.28, 0.4, '#d6dde0', met); q.box(0.46, 0.26, 0.4, 0, 6.08, 0.4, '#b8763f', met); q.box(0.5, 0.08, 0.44, 0, 6.02, 0.4, '#274a63'); q.cx(0.06, 0.52, 0.02, 6.13, 0.5, '#e9edef', met); q.tube([[0.28, 6.13, 0.5], [0.5, 6.3, 0.62], [0.48, 6.6, 0.55]], 0.022, '#d23b31'); q.tube([[-0.24, 6.1, 0.35], [-0.48, 6.3, 0.5], [-0.46, 6.6, 0.5]], 0.014, '#f1f1ee');
    q.cyl(0.13, 0.13, 0.1, 0, 5.9, 0.4, C.brass, { ...met, seg: 6 }); q.cyl(0.13, 0.035, 0.24, 0, 5.73, 0.4, C.brass, met);
    for (const s of [-1, 1]) { q.box(0.2, 0.5, 0.42, s * 0.55, 6.2, 0.42, '#14191c', { rd: 0.05, r: [0, 0, s * 0.35] }); q.box(0.1, 0.05, 0.34, s * 0.36, 5.93, 0.42, '#6f7f88'); }
    q.cyl(0.06, 0.06, 0.3, -0.42, 6.02, 0.02, C.jade, { m: 'gloss' }); q.sph(0.045, -0.42, 5.86, 0.02, '#f4f4f4'); q.sph(0.04, 0.42, 6.35, 0.72, '#fff', { m: 'glow' });
  });
  const HZ = 0.4; // 噴嘴在滑座前方的偏移
  const fan = part(head, 0, 6.98, 0.79, (q) => { q.cz(0.12, 0.06, 0, 0, 0, '#4a5a63'); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; q.box(0.28, 0.13, 0.02, Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0, '#7f919b', { r: [0.5, 0, a] }); } }); part(head, 0, 6.98, 0.8, (q) => { q.tor(0.42, 0.03, 0, 0, 0, '#11171a'); });
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff8a3a', toneMapped: false })); tip.position.set(0, 5.62, 0.4); head.add(tip);
  const pulleys = []; const pul = (x, y, z, r, own) => { const g = part(own || G, x, y, z, (q) => { q.cyl(r, r, 0.12, 0, 0, 0, '#c9d2d6', { ...met, seg: 20 }); q.box(r * 1.5, 0.03, 0.05, 0, 0.065, 0, C.hot); }); pulleys.push(g); return g; };
  const PA = pul(-3.55, 7.38, -3.3, 0.17), PB = pul(3.55, 7.56, -3.3, 0.17); pul(-3.72, 7.38, 3.3, 0.14); pul(3.72, 7.38, 3.3, 0.14); pul(-3.72, 7.56, 3.3, 0.14); pul(3.72, 7.56, 3.3, 0.14); pul(-3.4, 0.43, -0.1, 0.14, beam); pul(3.4, 0.43, -0.1, 0.14, beam); pul(-3.4, 0.61, -0.1, 0.14, beam); pul(3.4, 0.61, -0.1, 0.14, beam);
  const belts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.1, 0.025), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 14); belts.castShadow = true; belts.frustumCulled = false; G.add(belts); for (let i = 0; i < 14; i++) belts.setColorAt(i, new THREE.Color(i < 7 ? '#d8472f' : '#2467b4'));
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _s = new THREE.Vector3(); const seg = (i, y, x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); _q.setFromAxisAngle(up, Math.atan2(-dz, dx)); belts.setMatrixAt(i, _m.compose(_p.set((x0 + x1) / 2, y, (z0 + z1) / 2), _q, _s.set(l, 1, 1))); };
  function setBelts(x, z) { for (const [k, y, s] of [[0, 7.38, 1], [7, 7.56, -1]]) { const o = 0.14; seg(k, y, -s * 3.72, -3.3, -s * 3.86, 3.3); seg(k + 1, y, -s * 3.72, 3.44, s * 3.72, 3.44); seg(k + 2, y, s * 3.86, 3.3, s * 3.54, z - 0.1); seg(k + 3, y, s * 3.4, z - 0.1 - o, x + s * 0.4, z - 0.1 - o); seg(k + 4, y, x - s * 0.4, z - 0.1 - o, -s * 3.4, z - 0.1 - o); seg(k + 5, y, -s * 3.54, z - 0.1, -s * 3.4, -3.3); seg(k + 6, y, x - 0.4, z - 0.1 - o, x + 0.4, z - 0.1 - o); } belts.instanceMatrix.needsUpdate = true; }

  // 線盤與進料管
  const spool = part(G, -5.05, 6.0, 0.3, (q) => { for (const s of [-1, 1]) { q.cx(1.05, 0.05, s * 0.36, 0, 0, '#2a3338', { seg: 36 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; q.cx(0.16, 0.06, s * 0.363, Math.cos(a) * 0.62, Math.sin(a) * 0.62, '#55656e', { seg: 14 }); } } q.cx(0.3, 0.72, 0, 0, 0, '#2a3338'); });
  const coilM = new THREE.MeshStandardMaterial({ color: FIL.jade[0], roughness: 0.35 }), coil = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.27, 12, 40), coilM); coil.scale.set(1, 1, 1.15); coil.rotation.y = Math.PI / 2; coil.castShadow = true; spool.add(coil);
  const tubeN = 26, tubeC = new THREE.CatmullRomCurve3([0, 1, 2, 3].map(() => new THREE.Vector3())), tubeM = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(1, 0, 0)), tubeN, 0.05, 7), new THREE.MeshStandardMaterial({ color: '#dfeaf0', transparent: true, opacity: 0.75, roughness: 0.25 })); tubeM.frustumCulled = false; G.add(tubeM);
  function setTube(x, z) { const c = tubeC.points; c[0].set(-5.05, 6.95, 0.35); c[1].set(-4.6, 8.7, 0.3); c[2].set((x - 3) / 2, 9.35, (z + 0.8) / 2); c[3].set(x, 8.3, z); const pa = tubeM.geometry.attributes.position, na = tubeM.geometry.attributes.normal, P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), Bn = new THREE.Vector3(); for (let i = 0; i <= tubeN; i++) { tubeC.getPoint(i / tubeN, P); tubeC.getTangent(i / tubeN, T); N.crossVectors(T, Bn.set(0, 0, 1)).normalize(); Bn.crossVectors(T, N); for (let k = 0; k <= 7; k++) { const a = (k / 7) * 6.283, s = Math.sin(a), co = Math.cos(a), j = i * 8 + k; na.setXYZ(j, N.x * co + Bn.x * s, N.y * co + Bn.y * s, N.z * co + Bn.z * s); pa.setXYZ(j, P.x + na.getX(j) * 0.05, P.y + na.getY(j) * 0.05, P.z + na.getZ(j) * 0.05); } } pa.needsUpdate = na.needsUpdate = true; }

  // ── 狀態 ──
  const st = { shape: 'vase', col: 'jade', speed: 4, run: true, mode: 0, job: null, L: 0, hold: 0, nozT: 215, bedT: 60, setN: 215, x: 0, z: 0, vx: 0, vz: 0, bend: 0, heatView: 0, probe: -1, zoff: 0, first: false, auto: true, scrub: null, fan: true, kp: 1, ring: true };
  const mat = beadMaterial(); mat.userData.u.uCol.value.set(FIL.jade[0]);
  function load(name, frac = 0, o = {}) {
    st.job?.dispose(); st.shape = name; st.first = !!o.first; const off = st.zoff, sl = slice(name, { lh: LH, ...(o.first ? { layers: 1, bottom: 1, skirt: true } : {}), ...o.sl });
    st.job = new PrintJob(sl, { mat, warp: o.first ? (s) => { const h = clamp(1 + off * 5, 0.42, 1.9); s.h *= h; s.w *= clamp(1 / h, 0.62, 1.55); if (h > 1.45) { s.y += (h - 1.45) * 0.05; } } : o.warp });
    holder.add(st.job.mesh); st.L = st.job.total * frac; st.hold = 0; st.scrub = null; st.job.set(st.L);
  }
  load('vase', 0.55);

  // ── 顯示器 ──
  const hist = []; const main = new Screen(G, 5, 2.55, 4.34, 2.1, 1.3, (g, w, h) => {
    S.bg(g, w, h, SHAPES[st.shape].n + (st.first ? '（第一層）' : '')); const p = st.L / st.job.total; S.txt(g, Math.round(p * 100) + '%', w - 16, 22, 22, C.kapton, 'right');
    S.gauge(g, 72, 112, 46, st.nozT / 300, C.hot, Math.round(st.nozT) + '°', '噴嘴'); S.gauge(g, 190, 112, 46, st.bedT / 120, C.kapton, Math.round(st.bedT) + '°', '熱床');
    S.txt(g, `第 ${st.job.layer()} / ${st.job.layerEnd.length} 層`, 262, 78, 24); S.txt(g, `線型：${TYPES[st.job.pos.type].n}`, 262, 112, 19, TYPES[st.job.pos.type].c); S.txt(g, `X ${(st.x * 50 + 125).toFixed(1)}　Y ${(125 - st.z * 50).toFixed(1)}`, 262, 144, 18, '#a9c0ca'); S.bar(g, 16, 186, w - 32, 12, p, C.kapton);
    const T0 = hist.length; g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(16, 212, w - 32, h - 226); S.line(g, hist.map((q, i) => [16 + (i / 119) * (w - 32), h - 18 - (q[0] / 300) * (h - 236)]), C.hot, 3); S.line(g, hist.map((q, i) => [16 + (i / 119) * (w - 32), h - 18 - (q[1] / 300) * (h - 236)]), C.kapton, 3); if (!T0) return;
  }, { hz: 6 });
  const pathS = new Screen(G, 6.6, 3.0, 3.2, 1.9, 1.5, (g, w, h) => {
    S.bg(g, w, h, '本層路徑'); const j = st.job, li = j.layer() - 1, k = 100, cx = w / 2, cy = h / 2 + 20; g.lineWidth = 5; const L = j.sl.layers[li] || []; let t0 = li ? j.layerEnd[li - 1] : 0; void t0;
    for (const p of L) { g.strokeStyle = TYPES[p.type].c; g.globalAlpha = 0.85; g.beginPath(); p.pts.forEach((q, i) => (i ? g.lineTo(cx + q[0] * k, cy + q[1] * k) : g.moveTo(cx + q[0] * k, cy + q[1] * k))); if (p.closed) g.closePath(); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + st.x * k, cy + st.z * k, 9, 0, 7); g.fill();
  }, { hz: 5 });
  // 感測監控牆
  const pid = { T: 25, i: 0, e: 0, h: [], set: 215 }; const ctl = new Screen(G, -6.75, 2.9, 4.4, 2.3, 1.5, (g, w, h) => {
    S.bg(g, w, h, '噴嘴溫度控制'); const y = (T) => h - 24 - (T / 300) * (h - 80); g.setLineDash([8, 7]); S.line(g, [[16, y(pid.set)], [w - 16, y(pid.set)]], '#fff', 2); g.setLineDash([]); S.line(g, pid.h.map((T, i) => [16 + (i / 200) * (w - 32), y(T)]), C.hot, 4); S.txt(g, `目標 ${pid.set}°`, w - 20, y(pid.set) - 16, 18, '#fff', 'right'); S.txt(g, `${pid.T.toFixed(1)}°`, 20, 70, 34, C.kapton);
  }, { hz: 12 });
  const acc = new Screen(G, -9.2, 2.9, 4.4, 2.3, 1.5, (g, w, h, t) => {
    S.bg(g, w, h, st.ring ? '加速度計：未補償' : '加速度計：已開啟輸入整形'); const cy = h * 0.42; S.line(g, Array.from({ length: 160 }, (_, i) => { const u = ((i / 159) * 3 + t * 0.7) % 1.5, amp = st.ring ? 62 : 7; return [16 + (i / 159) * (w - 32), cy - Math.exp(-u * 3.2) * Math.sin(u * 42) * amp]; }), st.ring ? C.hot : '#5fd0b4', 3);
    for (let i = 0; i < 40; i++) { const f = i * 3, a = Math.exp(-((f - 48) ** 2) / 60) * (st.ring ? 1 : 0.1) + 0.05 + 0.03 * Math.sin(i * 7 + t * 9); g.fillStyle = f > 38 && f < 58 ? C.kapton : '#4b87a3'; g.fillRect(18 + i * ((w - 36) / 40), h - 16 - a * 90, (w - 36) / 40 - 2, a * 90); } S.txt(g, '共振約 48 Hz', w - 18, h - 118, 17, C.kapton, 'right');
  }, { hz: 12 });
  part(G, -8, 0, 4.1, (q) => { q.box(4.9, 0.1, 0.9, 0, 1.0, 0.25, '#dfe6e9', { rd: 0.04 }); for (const x of [-2.2, 2.2]) q.box(0.12, 1, 0.7, x, 0.5, 0.25, '#7d8b93'); for (const x of [-1.2, 1.25]) q.box(0.1, 1.2, 0.08, x, 1.6, 0.12, C.ink); q.box(0.9, 0.03, 0.3, -0.9, 1.07, 0.45, C.dark, { rd: 0.02 }); q.box(0.9, 0.03, 0.3, 1.1, 1.07, 0.45, C.dark, { rd: 0.02 }); q.cyl(0.05, 0.045, 0.12, 0.2, 1.11, 0.45, C.kapton, { m: 'gloss' }); });
  part(G, 6.6, 0, 3.1, (q) => { q.cyl(0.05, 0.05, 2.2, 0, 1.1, -0.05, C.ink); q.cyl(0.3, 0.34, 0.06, 0, 0.42, 0, C.ink); });

  let probeT = 0, bendT = 0, thermV = 0; const uni = mat.userData.u;
  function warpPlate(k) { const p = plateG.attributes.position; for (let i = 0; i < p.count; i++) { const x = plate0[i * 3]; p.setXYZ(i, x * (1 - 0.06 * k), plate0[i * 3 + 1] + k * (0.14 * x * x - 0.0), plate0[i * 3 + 2]); } p.needsUpdate = true; plateG.computeVertexNormals(); }
  const api = {
    st, load, head, bed,
    anchor: { nozzle: () => head.localToWorld(new THREE.Vector3(0, 5.65, 0.4)), heater: () => head.localToWorld(new THREE.Vector3(0.23, 6.1, 0.55)), hfan: () => head.localToWorld(new THREE.Vector3(0.2, 7.1, 0.82)), probe: () => head.localToWorld(new THREE.Vector3(-0.42, 5.95, 0.05)), duct: () => head.localToWorld(new THREE.Vector3(0.62, 6.2, 0.6)), ext: () => head.localToWorld(new THREE.Vector3(0.3, 8.0, 0.6)), beam: () => beam.localToWorld(new THREE.Vector3(2, 0.05, 0)), plate: () => bed.localToWorld(new THREE.Vector3(-1.9, -0.1, 2.2)), bedheat: () => bed.localToWorld(new THREE.Vector3(2.2, -0.24, 2.62)), screw: () => bed.localToWorld(new THREE.Vector3(-3.45, 0.7, 1.1)), part: () => bed.localToWorld(new THREE.Vector3(0.8, Math.min(st.job.pos.y * 0.6, 1.2), 0.9)), spool: () => spool.getWorldPosition(new THREE.Vector3()), motorA: () => PA.getWorldPosition(new THREE.Vector3()), motorB: () => PB.getWorldPosition(new THREE.Vector3()) },
    do: {
      idle() { st.run = true; st.auto = true; st.speed = 4; st.mode = 0; st.fan = true; meshOv.visible = false; st.probe = -1; st.heatView = 0; bendT = 0; if (st.first || st.scrub != null) load('vase', 0.45); },
      vase() { api.do.idle(); load('vase', 0.4); }, slow() { api.do.idle(); load('gear', 0.42); st.speed = 1; },
      heat() { api.do.idle(); st.heatView = 1; load('plum', 0, { first: true }); }, probe() { api.do.idle(); load('plum', 0, { first: true }); st.run = false; st.probe = 0; probeT = 0; meshOv.visible = true; const c = mg.attributes.color; c.array.fill(0.35); c.needsUpdate = true; const p = mg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0); p.needsUpdate = true; },
      first() { api.do.idle(); st.zoff = 0; load('plum', 0.35, { first: true }); st.auto = false; st.speed = 5; }, bend() { api.do.idle(); load('gear', 1); st.run = false; bendT = 1; },
      arch() { api.do.idle(); load('arch', 0.35); st.mode = 1; }, bridge() { api.do.idle(); load('arch', 0.58, { sl: { support: false } }); st.speed = 2; }, types() { api.do.idle(); load('vase', 0.5); st.mode = 1; }, infill() { api.do.idle(); load('gear', 0.55); st.mode = 1; st.speed = 2; }, rocket() { api.do.idle(); load('rocket', 0.6); },
      pid() { pid.T = 25; pid.h = []; pid.i = 0; }, tune() { st.kp = 1; api.do.pid(); }, ring() { st.ring = true; }, shape() { st.ring = false; audio.play('ok'); },
    },
    read() { const p = st.job; return st.first ? [['噴嘴到床面', (0.2 + st.zoff).toFixed(2) + ' mm'], ['判斷', st.zoff > 0.07 ? '太高：線材圓圓地躺著，黏不住' : st.zoff < -0.06 ? '太低：線材被壓扁外溢，可能刮床' : '適中：線材微微壓扁、彼此相連']] : [['層', `${p.layer()} / ${p.layerEnd.length}`], ['線型', TYPES[p.pos.type].n], ['噴嘴', Math.round(st.nozT) + '°C'], ['熱床', Math.round(st.bedT) + '°C']]; },
    update(dt, t, on, near) {
      dt = Math.min(dt, 0.1); const j = st.job; let tx = st.x, tz = st.z, ty;
      if (st.probe >= 0) {
        probeT += dt * 3.2; const k = Math.floor(probeT), f = probeT - k, n = MN * MN; if (k < n) { const r = (k / MN) | 0, c = r % 2 ? MN - 1 - (k % MN) : k % MN; tx = damp(st.x, -2.4 + (c * 4.8) / (MN - 1) + 0.42, 14, dt); tz = damp(st.z, -2.2 + (r * 4.4) / (MN - 1) + 0.38, 14, dt); if (k !== st.probe && k > 0) { const q = k - 1, rr = (q / MN) | 0, cc = rr % 2 ? MN - 1 - (q % MN) : q % MN, i = rr * MN + cc, H = meshH((cc / (MN - 1)) * 2 - 1, (rr / (MN - 1)) * 2 - 1); mg.attributes.position.setY(i, H); mg.attributes.position.needsUpdate = true; const h = heat(0.5 + H * 2.2); mg.attributes.color.setXYZ(i, h.r, h.g, h.b); mg.attributes.color.needsUpdate = true; if (near > 0.3) audio.play('click', 'C6'); } st.probe = k; } else st.probe = n;
        ty = NZ - 0.55 + Math.sin(Math.min(1, f) * Math.PI) * 0.22;
      } else {
        if (st.scrub != null) st.L = j.layerEnd[st.scrub - 1]; else if (st.run) { if (st.L < j.total) st.L = Math.min(j.total, st.L + dt * 1.9 * st.speed); else if ((st.hold += dt) > 5) { if (st.first) { st.L = 0; st.hold = 0; } else if (st.auto && !on) load(SHOW[(SHOW.indexOf(st.shape) + 1) % SHOW.length]); else { st.L = 0; st.hold = 0; } } }
        const p = j.set(st.L); if (bendT || st.L >= j.total) { tx = damp(st.x, -2.6, 3, dt); tz = damp(st.z, -2.4, 3, dt); ty = NZ - Math.max(p.y + LH, 1.1) - 0.6; } else { const m = Math.min(1, dt * 30); tx = lerp(st.x, p.x, m); tz = lerp(st.z, p.z, m); ty = NZ - p.y - LH - (st.first ? st.zoff * 0.25 : 0); }
      }
      st.vx = Math.abs(tx - st.x) / Math.max(dt, 1e-3); st.vz = Math.abs(tz - st.z) / Math.max(dt, 1e-3); const y0 = bed.position.y; bed.position.y = damp(y0, ty + 0.115, st.probe >= 0 ? 20 : 8, dt); screws.forEach((s) => (s.rotation.y += (bed.position.y - y0) * 14));
      st.x = tx; st.z = tz; head.position.set(tx, 0, tz - HZ); beam.position.z = tz - HZ + 0.02; setBelts(tx, tz - HZ + 0.02); setTube(tx, tz); PA.rotation.y = (tx + tz) / 0.17; PB.rotation.y = (-tx + tz) / 0.17; pulleys.forEach((p, i) => { if (i > 1) p.rotation.y = (i % 2 ? tx + tz : tz - tx) / 0.14; });
      const ex = st.run && st.probe < 0 && j.pos.e && st.L < j.total; if (ex) spool.rotation.x += dt * 0.12 * st.speed; if (st.fan) fan.rotation.z -= dt * 22; tip.scale.setScalar(ex ? 1.1 + Math.sin(t * 20) * 0.1 : 0.6);
      uni.uMode.value = damp(uni.uMode.value, st.mode, 6, dt); uni.uHot.value = 0.8 * Math.max(1, st.speed * 0.6);
      thermV = damp(thermV, st.heatView, 3, dt); therm.material.opacity = thermV * (0.75 + 0.08 * Math.sin(t * 3)); therm.visible = thermV > 0.02;
      const bk = bendT ? Math.min(1, (st.bk = (st.bk || 0) + dt * 0.45)) : (st.bk = Math.max(0, (st.bk || 0) - dt)); const e = bk * bk * (3 - 2 * bk); if (e !== st.be) { st.be = e; warpPlate(e * 0.9); plate.position.y = -0.14 + e * 0.5; holder.position.y = -0.115 + e * 1.25; holder.rotation.z = e * 0.18; }
      st.nozT = 215 + Math.sin(t * 0.9) * 0.8 + Math.sin(t * 2.3) * 0.3; st.bedT = 60 + Math.sin(t * 0.4) * 0.4; if (stage.frame % 12 === 0) { hist.push([st.nozT, st.bedT]); if (hist.length > 120) hist.shift(); }
      const er = pid.set - pid.T; pid.i = clamp(pid.i + er * dt * 0.02 * st.kp, 0, 1); const pw = clamp(er * 0.03 * st.kp + pid.i - (st.kp < 2 ? (pid.T - (pid.pT ?? pid.T)) * 0.12 : 0), 0, 1); pid.pT = pid.T; pid.lag = damp(pid.lag || 0, pw, st.kp > 2 ? 1.1 : 3, dt); pid.T += (pid.lag * 95 - (pid.T - 25) * 0.22) * dt; if (stage.frame % 3 === 0) { pid.h.push(pid.T); if (pid.h.length > 200) pid.h.shift(); }
      const vis = near > 0; main.update(dt, vis); pathS.update(dt, vis); ctl.update(dt, vis); acc.update(dt, vis);
      audio.motors(st.run ? st.vx * 0.5 : 0, st.run ? st.vz * 0.5 : 0, on ? near : 0);
    },
  };
  const colr = { type: 'seg', label: '線材', options: Object.entries(FIL).map(([k, v]) => [k, v[1]]), get: () => st.col, set: (k) => { st.col = k; uni.uCol.value.set(FIL[k][0]); coilM.color.set(FIL[k][0]); st.mode = 0; } };
  const spd = { type: 'range', label: '播放速度', min: 1, max: 24, step: 1, unit: ' 倍', get: () => st.speed, set: (v) => (st.speed = v) };
  const shp = { type: 'seg', label: '列印模型', options: SHOW.map((k) => [k, SHAPES[k].n]), get: () => st.shape, set: (k) => { load(k, 0); st.run = true; st.speed = Math.max(st.speed, 8); } };
  api.controls = {
    bed: [{ type: 'range', label: '噴嘴高度微調', min: -0.12, max: 0.16, step: 0.01, unit: ' mm', get: () => st.zoff, set: (v) => { st.zoff = v; if (!st.first) api.do.first(); st.zoff = v; load('plum', 1, { first: true }); st.run = true; } }, { type: 'btn', label: '重印第一層', fn: () => { const z = st.zoff; api.do.first(); st.zoff = z; load('plum', 0, { first: true }); } }, { type: 'btn', label: '自動調平探測', fn: () => api.do.probe() }, { type: 'btn', label: '彎曲鋼板取件', fn: () => api.do.bend() }],
    layers: [shp, colr, spd, { type: 'range', label: '檢視層數', min: 1, max: 40, step: 1, unit: ' 層', get: () => st.job.layer(), set: (v) => { st.scrub = Math.min(v, st.job.layerEnd.length); }, end: () => { st.scrub = null; } }, { type: 'seg', label: '上色方式', options: [[0, '實際線材'], [1, '依線型']], get: () => st.mode, set: (v) => (st.mode = v) }],
    sensor: [{ type: 'seg', label: '溫控參數', options: [[0.35, '太鈍'], [1, '調校良好'], [4, '太猛']], get: () => st.kp, set: (v) => { st.kp = v; api.do.pid(); } }, { type: 'btn', label: '從室溫重新加熱', fn: () => api.do.pid() }, { type: 'seg', label: '輸入整形', options: [[true, '關閉'], [false, '開啟']], get: () => st.ring, set: (v) => (st.ring = v) }],
  };
  stage.tap(head, () => ctx.info('列印頭', '內含擠出齒輪、散熱片、加熱塊與噴嘴。它在 X、Y 平面移動，是印表機最忙碌的零件。')); stage.tap(bed, () => ctx.info('熱床', '保持塑膠底部溫熱，減少收縮翹曲。這台機器每印完一層，熱床就下降一個層高。')); stage.tap(spool, () => ctx.info('線盤', '一公斤 1.75 公釐 PLA 線材，拉直約有三百三十公尺長。'));
  return api;
}
