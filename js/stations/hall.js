// 工坊建築、園區與工作人員
import { THREE, C, Batch, part, sign, Screen, S, canvasTex, rng, clamp, FONT } from '../kit.js';
import { Person } from '../people.js';
import { POS, HALL } from '../world.js';

const LABEL = { cad: '建模', slice: '切片', board: '控制主機板', extruder: '線材與擠出', hotend: '熱端剖面', motion: '運動機構', material: '材料試驗', strength: '填充與強度', fault: '故障診斷', sla: '光固化', sls: '粉末燒結', metal: '金屬列印', jet: '七大製程', post: '後處理', safety: '安全與環保' };
const TONE = { cad: C.tape, slice: C.tape, board: C.tape, extruder: C.jade, hotend: '#c9472a', motion: C.jade, material: '#7b5aa6', strength: '#7b5aa6', fault: '#7b5aa6', sla: '#5b46c9', sls: '#b06a1e', metal: '#4e6470', jet: '#a83c6b', post: '#2c7f8c', safety: '#3f7d4d' };

export default function hall(ctx) {
  const { stage } = ctx, G = new THREE.Group(); stage.scene.add(G); const { x: X, z: Z } = HALL, r = rng(11);
  // 地坪：走道畫成噴嘴走過的路徑
  const FT = canvasTex(2112, 1312, (g, w, h) => {
    const k = 32, cx = w / 2, cy = h / 2; g.fillStyle = '#aeb9bd'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(40,60,70,.05)'; const s = 4 + r() * 46; g.fillRect(r() * w, r() * h, s, s * 0.5); }
    g.strokeStyle = 'rgba(60,80,90,.2)'; g.lineWidth = 2; for (let x = 0; x < w; x += 192) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 80; y < h; y += 192) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const P = (n) => [cx + POS[n][0] * k, cy + (POS[n][2] + 5) * k], route = [[cx, cy + 640], [cx, cy + 300], [cx - 250, cy + 270], [cx - 250, P('cad')[1]], P('cad'), P('material'), [P('material')[0] + 90, P('material')[1]], [P('material')[0] + 90, P('strength')[1]], [cx + 250, P('strength')[1]], [cx + 250, cy + 560], [P('jet')[0], cy + 560]], r2 = [[cx - 250, cy + 270], [cx - 250, P('post')[1]], [P('post')[0] - 60, P('post')[1]], [P('post')[0] - 60, cy + 560], [cx - 250, cy + 560], [cx - 250, cy + 270]];
    for (const [q, c] of [[route, C.kapton], [r2, C.tape]]) for (let i = 0; i < 3; i++) { g.strokeStyle = c; g.globalAlpha = 0.85; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); q.forEach((p, n) => (n ? g.lineTo(p[0] + i * 8, p[1] + i * 8) : g.moveTo(p[0] + i * 8, p[1] + i * 8))); g.stroke(); } g.globalAlpha = 1;
    for (const n in LABEL) { const [x, , z] = POS[n], px = cx + x * k, pz = cy + z * k; g.fillStyle = '#cdd6d8'; g.beginPath(); g.roundRect(px - 136, pz - 108, 272, 226, 26); g.fill(); g.strokeStyle = TONE[n]; g.lineWidth = 7; g.stroke(); }
  });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, Z * 2), new THREE.MeshStandardMaterial({ map: FT, roughness: 0.55, metalness: 0.02 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.0; fl.receiveShadow = true; G.add(fl);
  // 牆：只畫朝內的一面，從外側看會自動透開
  const wall = (w, h, x, y, z, ry, back) => { const t = canvasTex(1024, Math.round((1024 * h) / w), (g, W, H) => {
    g.fillStyle = '#a7b9c0'; g.fillRect(0, 0, W, H); const u = W / w; g.fillStyle = '#97abb3'; for (let i = 0; i < w; i += 0.8) g.fillRect(i * u, 0, 1.5, H); g.fillStyle = '#2f4754'; g.fillRect(0, H - 1.1 * u, W, 1.1 * u); g.fillStyle = C.kapton; g.fillRect(0, H - 1.22 * u, W, 0.12 * u);
    const y0 = H - 9.4 * u, hh = 2.2 * u; for (let i = 1.2; i < w - 3; i += 4.4) { const s = g.createLinearGradient(0, y0, 0, y0 + hh); s.addColorStop(0, '#8fc4e4'); s.addColorStop(1, '#e4f2f7'); g.fillStyle = s; g.fillRect(i * u, y0, 3.6 * u, hh); g.strokeStyle = '#f6f8f8'; g.lineWidth = 3; g.strokeRect(i * u, y0, 3.6 * u, hh); g.beginPath(); g.moveTo((i + 1.8) * u, y0); g.lineTo((i + 1.8) * u, y0 + hh); g.stroke(); } if (back) { /* 後牆留給數據牆 */ }
  }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; G.add(m); };
  wall(X * 2, 10, 0, 5, -Z, 0, true); wall(Z * 2, 10, -X, 5, 0, Math.PI / 2); wall(Z * 2, 10, X, 5, 0, -Math.PI / 2);
  const b = new Batch();
  b.box(X * 2 + 1.4, 0.3, Z * 2 + 1.4, 0, -0.17, 0, '#8f9a9d');
  for (const s of [-1, 1]) { b.box(X - 6, 0.5, 0.3, s * (X + 6) / 2, 0.25, Z, '#4a5c66'); b.box(X - 6, 0.06, 0.36, s * (X + 6) / 2, 0.53, Z, '#dfe6e8'); }
  // 桁架與吊燈（細桿，不擋視線）
  for (const x of [-X, -16.5, 0, 16.5, X]) { const e = Math.abs(x) === X ? Z : -7.2, len = e + Z, mz = (e - Z) / 2; b.box(0.22, 0.16, len, x, 10.4, mz, '#6e7f88', { m: 'satin' }); b.box(0.12, 0.12, len, x, 9.5, mz, '#6e7f88', { m: 'satin' }); for (let z = -Z; z < e - 1.5; z += 2.9) { b.box(0.06, 0.06, 1.72, x, 9.95, z + 0.72, '#8b9ba3', { r: [0.56, 0, 0] }); b.box(0.06, 0.06, 1.72, x, 9.95, z + 2.17, '#8b9ba3', { r: [-0.56, 0, 0] }); } b.box(0.4, 10.4, 0.4, x, 5.2, -Z, '#5f717a', { rd: 0.04, m: 'satin' }); if (e === Z) b.box(0.4, 10.4, 0.4, x, 5.2, Z, '#5f717a', { rd: 0.04, m: 'satin' }); }
  for (const x of [-22.5, -4.5, 4.5, 22.5]) { b.box(0.03, 1.0, 0.03, x, 9.0, -11, C.ink); b.box(3, 0.08, 0.3, x, 8.5, -11, '#f4f6f6'); b.box(2.9, 0.03, 0.22, x, 8.44, -11, '#fff6df', { m: 'glow' }); b.box(0.1, 0.1, 9, x, 9.52, -12, '#6e7f88'); }
  for (const s of [-1, 1]) b.box(0.3, 5.4, 0.3, s * 5.6, 2.7, Z, '#5f717a', { rd: 0.04, m: 'satin' }); b.box(11.5, 0.24, 0.24, 0, 4.15, Z, '#5f717a', { m: 'satin' });
  // 沿牆線材架、紙箱與植栽
  const cols = ['#1d8d74', '#ec6f22', '#b23c70', '#2a6fc0', '#e9ecec', '#f2c230', '#2a2f33', '#cf3b32', '#7b5aa6', '#8bb8d8'];
  for (const z of [-9, 5]) for (const s of [-1, 1]) b.at(s * (X - 0.7), 0, z, [0, -s * Math.PI / 2, 0], (q) => { for (const x of [-2, 0, 2]) q.box(0.08, 3, 0.7, x, 1.5, 0, '#5a6b74'); for (let y = 0; y < 4; y++) { q.box(4.1, 0.06, 0.74, 0, 0.35 + y * 0.8, 0, '#8d9ba2'); for (let i = 0; i < 8; i++) if (r() > 0.12) { const x = -1.75 + i * 0.5 + (i > 3 ? 0.02 : 0); q.cz(0.27, 0.16, x, 0.66 + y * 0.8, 0.06, cols[(r() * 10) | 0], { seg: 18 }); q.cz(0.31, 0.03, x, 0.66 + y * 0.8, 0.16, '#2a3338', { seg: 18 }); q.cz(0.1, 0.035, x, 0.66 + y * 0.8, 0.17, '#c3ccd1', { seg: 12 }); } } });
  const plant = (x, z) => b.at(x, 0, z, (q) => { q.cyl(0.34, 0.26, 0.55, 0, 0.28, 0, '#e7eaea'); for (let i = 0; i < 13; i++) { const a = i * 2.4, h = 0.75 + r() * 0.7; q.add(new THREE.SphereGeometry(0.3, 8, 6), Math.cos(a) * 0.26, h, Math.sin(a) * 0.26, i % 2 ? C.leaf : C.green, { s: [0.38, 1.1, 0.14], r: [Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6] }); } });
  for (const p of [[-7.6, 18.6], [7.6, 18.6], [-31.6, 18.6], [31.6, 18.6], [-31.6, -5.6], [31.6, -5.8], [-22, 18.8], [22, 18.8]]) plant(...p);
  // 展示矮座
  b.box(6, 0.12, 1.4, 0, 0.06, 17.6, '#d5dcde', { rd: 0.05 });
  b.build(G);
  for (const n in LABEL) { const [x, , z] = POS[n], back = z < -10; if (back) { sign(G, LABEL[n], x, 6.75, z - 3.6, 4.6, 0.86, { bg: TONE[n], fs: 0.7 }); part(G, x, 0, z - 3.7, (q) => { q.box(4.8, 1.06, 0.1, 0, 6.75, 0, '#f3f6f6', { rd: 0.08 }); for (const s of [-1, 1]) q.box(0.09, 6.3, 0.09, s * 2, 3.15, 0, '#6e7f88'); }); } else { sign(G, LABEL[n], x - 2.6, 0.62, z + 3.56, 2.3, 0.5, { bg: TONE[n], fs: 0.72, r: [-0.45, 0, 0] }); part(G, x - 2.6, 0, z + 3.45, (q) => { q.box(0.08, 0.5, 0.08, -0.8, 0.25, -0.05, '#6e7f88'); q.box(0.08, 0.5, 0.08, 0.8, 0.25, -0.05, '#6e7f88'); q.box(2.4, 0.58, 0.05, 0, 0.62, 0.05, '#f3f6f6', { r: [-0.45, 0, 0] }); }); } }
  // 門口大字：每個字都有列印層紋
  const tt = canvasTex(1536, 256, (g, w, h) => { g.font = `700 190px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#17303c'; g.fillText('3D 印表機原理館', w / 2, h / 2 + 8, w * 0.96); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.22)'; for (let y = 0; y < h; y += 13) g.fillRect(0, y, w, 4); });
  const ts = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.5), new THREE.MeshBasicMaterial({ map: tt, transparent: true, side: THREE.DoubleSide })); ts.position.set(0, 5.05, Z); G.add(ts);

  // ── 戶外 ──
  const o = new Batch(); o.cyl(150, 150, 0.3, 0, -0.5, 0, '#a9bf8d', { seg: 64 }); o.box(150, 0.06, 9, 10, -0.33, 31, '#767f84'); for (let i = 0; i < 26; i++) o.box(2.6, 0.02, 0.18, -60 + i * 5.4, -0.29, 31, '#f1f1ea'); o.box(150, 0.12, 2.4, 10, -0.3, 25.2, '#c9cdca'); o.box(9, 0.1, 5, 0, -0.27, 23, '#c9cdca'); o.box(32, 0.14, 38, 51, -0.3, 1, '#cfc8b6'); o.box(12, 0.1, 6, 38, -0.25, 0, '#c9cdca');
  const tree = (x, z, s) => o.at(x, -0.35, z, [0, r() * 6, 0], (q) => { q.cyl(0.14, 0.22, 2.2, 0, 1.1, 0, '#80634a', { seg: 8 }); const c = ['#5f9a4c', '#71a957', '#4d8646'][(r() * 3) | 0]; q.sph(1.35, 0, 3.0, 0, c, { seg: 10 }); q.sph(1.0, 0.75, 2.5, 0.3, c, { seg: 9 }); q.sph(0.95, -0.7, 2.6, -0.3, c, { seg: 9 }); }, s);
  for (let i = 0; i < 74; i++) { const a = r() * 6.283, d = 52 + r() * 66, x = 8 + Math.cos(a) * d * 1.15, z = -10 + Math.sin(a) * d; if (Math.abs(z - 31) < 8 || (Math.abs(x - 51) < 19 && Math.abs(z) < 23)) continue; tree(x, z, 0.9 + r() * 0.9); } for (let i = 0; i < 9; i++) if (i !== 4) tree(-32 + i * 8, 27.2, 0.75);
  for (let i = 0; i < 15; i++) { const a = -2.7 + i * 0.16 + r() * 0.05, d = 92 + r() * 16, h = 6 + r() * 14, w = 7 + r() * 6; const x = Math.cos(a) * d, z = Math.sin(a) * d - 18; o.box(w, h, w * 0.8, x, h / 2 - 0.4, z, ['#d7dcdc', '#c8d3d8', '#e3ddd0', '#bccbd2'][i % 4]); for (let y = 1.6; y < h - 1; y += 1.7) o.box(w * 0.88, 0.7, w * 0.82, x, y, z, '#7fa3b6', { m: 'gloss' }); }
  o.build(G, { cast: false });
  // 貨車
  const truck = part(G, -30, -0.3, 29, (q) => { q.box(5, 2.5, 2.2, -0.9, 1.95, 0, '#eef2f2', { rd: 0.1 }); q.box(5.02, 0.4, 2.22, -0.9, 1.2, 0, C.kapton); q.box(1.7, 1.9, 2.1, 2.7, 1.5, 0, C.tape, { rd: 0.22, m: 'gloss' }); q.box(0.1, 0.8, 1.8, 3.52, 1.9, 0, '#26343b', { m: 'gloss' }); q.box(1, 0.7, 2.13, 2.8, 1.95, 0, '#26343b', { m: 'gloss' }); for (const x of [-2.4, 2.5]) for (const z of [-1, 1]) { q.cz(0.45, 0.3, x, 0.45, z, '#222', { seg: 18 }); q.cz(0.2, 0.32, x, 0.45, z, '#b8c2c6', { seg: 12 }); } });
  // 無人搬運車
  const agv = part(G, 0, 0, 0, (q) => { q.box(1.3, 0.28, 0.9, 0, 0.25, 0, '#eef1f2', { rd: 0.12 }); q.box(1.32, 0.05, 0.92, 0, 0.2, 0, C.tape, { m: 'glow' }); q.cyl(0.12, 0.12, 0.12, 0.42, 0.46, 0, C.ink); for (const x of [-0.4, 0.4]) for (const z of [-0.42, 0.42]) q.cz(0.13, 0.07, x, 0.13, z, '#222', { seg: 12 }); q.box(0.8, 0.06, 0.74, -0.18, 0.42, 0, '#8d9ba2'); q.box(0.3, 0.3, 0.3, -0.35, 0.6, 0.12, C.plum, { rd: 0.05 }); q.cyl(0.13, 0.17, 0.32, 0.02, 0.61, -0.12, C.jade, { seg: 10, m: 'gloss' }); q.cyl(0.14, 0.14, 0.1, 0.05, 0.5, 0.2, C.orange, { seg: 8 }); });
  const loop = [[-10, 6.6], [-10, -8.2], [30.5, -8.2], [30.5, 5.3], [10, 5.3], [10, 6.6]]; let ai = 0, apause = 0; agv.position.set(-10, 0, 6.6);
  stage.tap(agv, () => { apause = 4; ctx.info('自走搬運車', '它沿地上的路線巡迴，把印好的零件送往後處理區。點一下就會停車四秒。'); ctx.audio.play('click', 'G5'); });
  // 數據牆
  const fleet = Array.from({ length: 12 }, (_, i) => ({ p: r(), v: 0.004 + r() * 0.01, n: ['FDM', 'FDM', 'FDM', '光固化', '燒結', '金屬'][i % 6] }));
  const wallS = new Screen(G, 0, 8.4, -Z + 0.4, 13, 2.3, (g, w, h) => { S.bg(g, w, h); S.txt(g, '工坊機台狀態', 20, 28, 26); S.txt(g, `今日完成 ${238 + Math.floor(fleet.reduce((a, f) => a + (f.c || 0), 0))} 件`, w - 20, 28, 24, C.kapton, 'right'); fleet.forEach((f, i) => { const x = 20 + (i % 6) * ((w - 40) / 6), y = 58 + ((i / 6) | 0) * 60; S.txt(g, `${f.n} ${i + 1}`, x, y + 10, 18, '#cfe0e6'); S.bar(g, x, y + 28, (w - 40) / 6 - 18, 11, f.p, ['#3fb193', C.kapton, '#6aa7e8'][i % 3]); }); }, { W: 1024, hz: 1 });

  // ── 人物 ──
  const P = (o2) => { const p = new Person(G, o2); stage.tap(p.mesh, () => ctx.talk(p)); return p; };
  const coat = (x) => ({ coat: '#f3f5f5', top: C.tape, glasses: true, ...x }), eng = (x) => ({ top: '#32556e', vest: C.orange, hat: C.kapton, pants: '#38434a', ...x });
  P({ name: '館長 阿層', role: '導覽員', at: [2.6, 0, 9.6], ry: 0.15, pose: 'wave', look: { top: C.kapton, pants: C.navy, apron: C.tape, skin: C.skin1 }, lines: ['歡迎來到 3D 印表機原理館！後面那台大機器，正照著真的切片路徑一層一層往上印。', '想聽完整導覽，按下方的播放鍵；想自己逛，就點右側的層滑桿，或直接點展區。', '我最喜歡看第一層。第一層黏得好，作品就成功一半了。'] });
  P({ name: '小葵', role: '國中生', at: [-3.4, 0, 7.6], ry: 2.7, pose: 'look', s: 0.88, look: { top: '#f1c6d2', pants: '#4c5a86', long: true, skirt: true, skin: C.skin1 }, lines: ['它的噴嘴怎麼知道要走去哪裡？原來是 G-code 一行一行告訴它的。', '我想印一個自己設計的吊飾，學校的機器大概要印四十分鐘。'] });
  P({ name: '阿哲', role: '國中生', at: [-2.4, 0, 8.0], ry: 3.3, pose: 'idle', s: 0.9, look: { top: '#6fb1d8', pants: '#3a4654', glasses: true, skin: C.skin2 }, lines: ['我算過，層高零點二公釐、十公分高的模型，要疊五百層耶！', '下一站我要去看雷射燒粉末，聽說那個不用支撐。'] });
  P({ name: '林工程師', role: '設備工程師', at: [6.0, 0, 5.9], ry: 3.5, pose: 'tablet', look: eng({ skin: C.skin2 }), lines: ['我在看噴嘴溫度曲線。穩定時上下只差一度左右，擠出量才會均勻。', '如果聽到喀喀喀的跳齒聲，多半是噴嘴塞住，或溫度太低推不動。', '每印幾百小時，我會檢查皮帶張力、清潔導軌、替導螺桿上潤滑脂。'] });
  P({ name: '小恩', role: '控制室操作員', at: [-8.2, 0, 5.6], ry: 3.14, pose: 'work', look: { top: '#46606c', pants: '#333c44', long: true, skin: C.skin1 }, lines: ['左邊螢幕是加速度計，右邊是溫度控制。機器會自己量、自己修正，這就是閉迴路。', '開啟輸入整形之後，速度可以加快，轉角的殘影卻變少了。'] });
  P({ name: '建模師 芷瑜', role: '產品設計師', at: [-28.6, 0, -11.6], ry: 2.7, pose: 'point', look: { top: '#8e6bb0', pants: '#2f3a46', long: true, skin: C.skin1 }, lines: ['設計時就要想到怎麼印：懸空超過四十五度，通常就得加支撐。', '孔洞印出來常會小一點，所以我會把孔徑多留零點二公釐左右。'] });
  P({ name: '柏翰', role: '韌體工程師', at: [-10.9, 0, -11.4], ry: 2.8, pose: 'tablet', look: { top: '#31596b', pants: '#2b333a', glasses: true, beard: true, skin: C.skin2 }, lines: ['主機板每秒要送出上萬個步進脈波，還得預先看好後面幾十段路徑，才能平順過彎。', '熱敏電阻一旦脫落，韌體會在幾秒內切斷加熱，這叫熱失控保護。'] });
  P({ name: '雅婷', role: '材料研究員', at: [24.4, 0, -11.8], ry: 2.6, pose: 'work', look: coat({ long: true, skin: C.skin1 }), lines: ['同一個零件，躺著印和站著印，強度可能差一倍。因為層和層之間黏得沒有那麼牢。', '尼龍很會吸水。線材受潮，噴嘴會劈啪作響、表面起泡，要先烘乾。'] });
  P({ name: '志明', role: '品管技術員', at: [13.4, 0, 2.6], ry: 2.7, pose: 'look', look: eng({ hat: '#e9eeee', vest: C.leaf, skin: C.skin3 }), lines: ['失敗品是最好的老師，看缺陷長相就能倒推原因。', '先檢查第一層、溫度、皮帶，再去動軟體參數，大部分問題都在這三項。'] });
  P({ name: '佩珊', role: '後處理技師', at: [-24.2, 0, 1.4], ry: 3.6, pose: 'work', look: { top: '#4a8791', apron: '#33454e', pants: '#37424a', glasses: true, glove: '#3a79c4', long: true, skin: C.skin2 }, lines: ['未固化的樹脂會刺激皮膚，所以一定要戴丁腈手套和護目鏡。', '打磨要從粗砂紙換到細砂紙，沾水磨比較不會揚塵，也不會把塑膠磨到發熱變軟。'] });
  P({ name: '承恩', role: '雷射製程工程師', at: [20.2, 0, 14.4], ry: 3.8, pose: 'tablet', look: coat({ skin: C.skin2 }), lines: ['金屬粉末比麵粉還細，要在氬氣裡熔，不然會氧化，活性金屬粉甚至可能燃燒。', '印完還要做熱處理消除應力，再用線切割把零件從底板上割下來。'] });
  P({ name: '志工 秀琴', role: '義肢志工', at: [29.4, 0, 14.6], ry: 3.6, pose: 'idle', look: { top: '#d58a53', pants: '#5b4a45', hair: '#8a8783', skin: C.skin1, glasses: true }, lines: ['社群裡有人分享義手的檔案，志工印好再組裝，孩子長大了就重印一隻。', '我六十五歲才學 3D 列印，現在家裡的洗衣機旋鈕都是我自己印的。'] });
  P({ name: '巡檢員 家豪', role: '安全管理', at: [-12, 0, 4.5], v: 1.0, stop: 'look', path: [[-12, 4.5, 3], [-12, -9, 4, 3.14], [12, -9, 4, 3.14], [12, 4.8, 3, 2.6], [12, -9, 1]], look: { top: '#e8edf0', vest: '#3f7d4d', pants: '#2f3a44', hat: '#f1f4f4', skin: C.skin3 }, lines: ['列印時會產生超細懸浮微粒，所以要通風，也不要整天守在機器旁邊。', '出口、滅火器、偵煙器，我每天巡三遍。無人看管的機器最需要這些。'] });
  P({ name: '訪客 Mia', role: '建築系學生', at: [8.5, 0, 16.5], v: 0.95, stop: 'look', path: [[8.5, 16.5, 4, 3.4], [-8, 16.8, 4, 2.6], [-8, 9.5, 3, 2.6], [8.5, 9.8, 4, 3.6]], look: { top: '#c4553f', pants: '#26303a', long: true, hair: '#6b4630', skin: C.skin1 }, lines: ['外面那間房子的牆，是用混凝土一層一層擠出來的，原理跟這台機器一模一樣！', '曲面牆用傳統模板很貴，用列印的反而不必多花錢。'] });
  ctx.person = P;

  return { update(dt) {
    truck.position.x += dt * 5; if (truck.position.x > 76) truck.position.x = -62;
    if (apause > 0) apause -= dt; else { const q = loop[ai], dx = q[0] - agv.position.x, dz = q[1] - agv.position.z, d = Math.hypot(dx, dz); if (d < 0.06) { ai = (ai + 1) % loop.length; if (ai % 2 === 0) apause = 1.5; } else { const v = Math.min(d, dt * 1.7); agv.position.x += (dx / d) * v; agv.position.z += (dz / d) * v; let a = Math.atan2(-dz, dx) - agv.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); agv.rotation.y += a * Math.min(1, dt * 5); } }
    fleet.forEach((f) => { f.p += f.v * dt; if (f.p > 1) { f.p = 0; f.c = (f.c || 0) + 1; } }); wallS.update(dt, true); void clamp;
  } };
}
