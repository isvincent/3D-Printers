import { THREE, clamp } from './kit.js';
import { Stage } from './stage.js';
import { people, Person } from './people.js';
import { audio } from './audio.js';
import { speech, split } from './speech.js';
import { UNITS } from './data/units.js';
import { POS } from './world.js';

const $ = (q, r = document) => r.querySelector(q), body = document.body, Q = new URLSearchParams(location.search);
const LS = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* 無痕模式 */ } } };
const errs = []; addEventListener('error', (e) => errs.push(e.message)); addEventListener('unhandledrejection', (e) => errs.push(String(e.reason)));
const vaseW = (i, n) => 40 + 34 * Math.sin((i / (n - 1)) * 4.1 + 0.35) + 12;

// ── 載入畫面 ──
const vb = $('.vase'); for (let i = 0; i < 20; i++) { const e = document.createElement('i'); e.style.setProperty('--w', vaseW(i, 20) * 1.25 + 'px'); vb.append(e); }
const progress = (p) => [...vb.children].forEach((e, i) => { e.classList.toggle('on', i < p * 20); e.classList.toggle('now', i === Math.ceil(p * 20) - 1); });
const breath = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; requestAnimationFrame(() => c.port2.postMessage(0)); setTimeout(r, 120); });

let stage; try { stage = new Stage($('#stage')); } catch (e) { $('#load p').textContent = '這台裝置無法啟動 WebGL。請更新瀏覽器，或在設定中開啟硬體加速。'; throw e; }
const S = { u: 0, s: 0, view: 'home', auto: false, done: new Set(JSON.parse(LS.get('p3d-done', '[]'))), tour: LS.get('p3d-tour', 'full'), st: {}, speaking: false };

// ── 資訊卡 ──
const card = $('#card'); let cardT = 0;
function info(title, text, sec = 9, voice = false) { $('h3', card).textContent = title; $('p', card).textContent = text; card.classList.add('on'); clearTimeout(cardT); cardT = setTimeout(() => card.classList.remove('on'), sec * 1000); if (voice && !S.auto) speech.speak(text, null, null, 0.05); }
$('button', card).onclick = () => { card.classList.remove('on'); if (!S.auto) speech.stop(); };
function talk(p) { const l = p.o.lines[p.line++ % p.o.lines.length], sec = l.length * 0.24 + 2; people.forEach((q) => (q.say = 0)); p.talk(sec); info(`${p.o.name}　${p.o.role}`, l, sec + 2, true); audio.play('click', 'A5'); }

const ctxBase = { stage, audio, info, talk, get auto() { return S.auto; } };
const loadStations = async () => {
  await document.fonts.load('700 40px Kuan', '列印').catch(() => 0);
  const L = [['hall', 'hall'], ['printer', 'printer'], ['cad', 'digital', 'cad'], ['slice', 'digital', 'slicer'], ['board', 'digital', 'board'], ['extruder', 'extrude', 'extruder'], ['hotend', 'extrude', 'hotend'], ['motion', 'motion'], ['material', 'lab', 'material'], ['strength', 'lab', 'strength'], ['sla', 'resin'], ['sls', 'powder', 'sls'], ['metal', 'powder', 'metal'], ['jet', 'jet'], ['post', 'post'], ['fault', 'fault'], ['safety', 'safety'], ['app', 'app']];
  for (let i = 0; i < L.length; i++) {
    const [id, file, fn] = L[i]; progress((i + 1) / L.length); await breath();
    try { const m = await import(`./stations/${file}.js`).catch(() => new Promise((ok) => setTimeout(ok, 700)).then(() => import(`./stations/${file}.js?r=1`))), p = id === 'printer' || id === 'hall' ? [0, 0, 0] : POS[id], G = new THREE.Group(); G.position.set(...p); stage.scene.add(G); S.st[id] = { ...{ do: {}, anchor: {} }, G, pos: new THREE.Vector3(...p) }; const r = (fn ? m[fn] : m.default)({ ...ctxBase, G, id }); Object.assign(S.st[id], r); if (id === 'printer') S.printer = r; if (id === 'hall') G.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.material.transparent) o.renderOrder = 1; }); if (id === 'app') { const H = S.st.hall.G; m.personQ.forEach((o) => { const q = new Person(H, o); stage.tap(q.mesh, () => talk(q)); }); } } catch (e) { errs.push(id + ': ' + e.stack); console.error(id, e); }
  }
};
const stOf = (u) => S.st[u.st || u.id] || S.st[u.id];

// ── 畫面配置 ──
function layout() {
  const w = innerWidth, h = innerHeight; if (S.view === 'intro') { w > 820 || h < 520 ? stage.inset(Math.min(w * 0.36, 480), 0, 0, 0) : stage.inset(0, 0, 40, h * 0.42); return; }
  const p = $('#panel').getBoundingClientRect(); if (w > 820 || (h < 520 && w > h)) stage.inset(p.right + 10, w > 820 ? 118 : 60, 56, h < 520 ? 0 : 20); else stage.inset(0, 48, 56, h - p.top); // 右側留給層滑桿
}
stage.on.resize = () => requestAnimationFrame(layout); new ResizeObserver(() => { if (S.view !== 'intro') layout(); }).observe($('#panel'));

// ── 導覽 ──
const pins = () => UNITS.filter((u) => u.id !== 'welcome').map((u) => { const b = u.id === 'bed' || u.id === 'layers' || u.id === 'sensor'; if (u.id === 'layers' || u.id === 'sensor') return null; const p = POS[u.id]; return { text: b ? '放大版印表機' : u.n, cls: 'pin', at: new THREE.Vector3(p[0], b ? 9 : u.id === 'app' ? 8.6 : p[2] < -10 ? 7.4 : 4.4, p[2] - (p[2] < -10 ? 3.6 : 0)), min: 20, fn: () => go(UNITS.indexOf(u), 0) }; }).filter(Boolean);
function home(first) {
  S.view = 'home'; stopAuto(); speech.stop(); stage.setTags([]); stage.setTags(pins(), 'pin'); const pt = innerWidth < innerHeight; stage.fly(pt ? [31, 33, 27] : [25, 29, 39], pt ? [1, 0, 0] : [4, 0, -1], first ? 0 : 2.2); S.st.printer?.do.idle();
  $('.un').textContent = '全景'; $('#panel h2').textContent = '挑一個展區走進去'; $('.tx').textContent = '點場景中的標籤、右側的層滑桿，或打開目錄。按下自動導覽，會從上次停下的地方繼續。'; for (const q of ['.facts', '.read', '.ctl', '.quiz']) $(q).replaceChildren(); $('#steps').replaceChildren(); S.cur = null; marks(); history.replaceState(null, '', location.pathname + location.search); requestAnimationFrame(layout);
}
function go(ui, si = 0, o = {}) {
  ui = clamp(ui, 0, UNITS.length - 1); const u = UNITS[ui]; si = clamp(si, 0, u.steps.length - 1); const st = u.steps[si], X = stOf(u), chg = S.u !== ui || S.view !== 'unit'; body.classList.remove('intro'); S.view = 'unit'; S.u = ui; S.s = si; S.cur = X; stage.setTags([], 'pin');
  if (chg) $('.quiz').replaceChildren();
  $('.un').textContent = `第 ${ui + 1} 層　${u.n}`; $('#panel h2').textContent = st.t; const tx = $('.tx'); tx.replaceChildren(...split(st.s).map((t) => { const e = document.createElement('span'); e.textContent = t; return e; })); $('.pb').scrollTop = 0;
  $('.facts').replaceChildren(...(st.f || []).flatMap(([a, b]) => { const d = document.createElement('dt'), e = document.createElement('dd'); d.textContent = a; e.textContent = b; return [d, e]; }));
  const act = X?.do?.[st.do] || (u.id === 'welcome' && S.printer?.do[st.do]); try { act?.(); } catch (e) { errs.push(e.stack); console.error(e); } controls(u, X); steps(u, si); marks();
  const org = X?.pos || new THREE.Vector3(), c = st.c, w = (a) => [a[0] + org.x, a[1] + org.y, a[2] + org.z]; layout(); stage.fly(w(c), w(c.slice(3)), o.dur ?? 2.1);
  stage.setTags((st.g || []).map((g) => (typeof g[1] === 'string' ? { text: g[0], at: (X?.anchor?.[g[1].slice(1)] || S.printer?.anchor[g[1].slice(1)]) } : { text: g[0], at: new THREE.Vector3(g[1], g[2], g[3]).add(org) })).filter((t) => t.at));
  if (si === u.steps.length - 1) quiz(u); else $('.quiz').replaceChildren();
  history.replaceState(null, '', `#${u.id}/${si + 1}`); read(true); card.classList.remove('on');
  if (S.auto || o.voice) narrate(); else speech.stop();
}
function narrate() {
  const u = UNITS[S.u], st = u.steps[S.s], spans = [...$('.tx').children]; S.speaking = true; audio.duck(true); const total = st.s.length; let acc = 0; const bar = $('#steps').children[S.s]?.firstChild;
  speech.speak(st.s, (k) => { spans.forEach((e, i) => e.classList.toggle('cur', i === k)); if (k >= 0) { spans[k]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); bar?.style.setProperty('--p', (acc / total) * 100 + '%'); acc += spans[k].textContent.length; } }, () => { bar?.style.setProperty('--p', '100%'); S.speaking = false; audio.duck(false); if (S.auto) S.nt = setTimeout(() => { if (S.auto) step(1, true); }, 1100); }, 1.0);
}
function step(d, keep) {
  if (S.view !== 'unit') return go(S.u, S.s, {}); let u = S.u, s = S.s + d; const n = UNITS[u].steps.length; if (d > 0 && (s >= n || (S.auto && S.tour === 'short'))) { S.done.add(UNITS[u].id); LS.set('p3d-done', JSON.stringify([...S.done])); u++; s = 0; if (u >= UNITS.length) { if (keep) { stopAuto(); info('導覽完成', '二十層都印好了。可以點任何一層重看，或回到全景自己探索。', 12); audio.play('ok'); marks(); return; } u = 0; } } else if (s < 0) { u = (u + UNITS.length - 1) % UNITS.length; s = UNITS[u].steps.length - 1; }
  clearTimeout(S.nt); go(u, s);
}
function startAuto() { S.auto = true; $('#play').setAttribute('aria-pressed', 'true'); $('#play span').textContent = '暫停導覽'; audio.start(); clearTimeout(S.nt); if (S.view === 'unit') narrate(); else go(S.u, S.s); if (!speech.hasVoice && speech.st.on) setTimeout(() => { if (!speech.hasVoice) info('找不到臺灣華語語音', '導覽會改用字幕自動前進。在系統設定加入「中文（台灣）」語音後，重新整理就能聽到朗讀。', 10); }, 1800); }
function stopAuto() { if (S.auto) speech.stop(); S.auto = false; clearTimeout(S.nt); audio.duck(false); $('#play').setAttribute('aria-pressed', 'false'); $('#play span').textContent = '自動導覽'; document.querySelectorAll('.tx .cur').forEach((e) => e.classList.remove('cur')); }

function steps(u, si) { $('#steps').replaceChildren(...u.steps.map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.title = s.t; b.setAttribute('aria-label', `步驟 ${i + 1}：${s.t}`); if (i === si) { b.className = 'cur'; b.setAttribute('aria-current', 'step'); } const e = document.createElement('i'); e.style.setProperty('--p', i < si ? '100%' : i === si ? '6%' : '0%'); b.append(e); b.onclick = () => go(S.u, i); return b; })); }
function controls(u, X) {
  const list = Array.isArray(X?.controls) ? X.controls : X?.controls?.[u.id] || [], box = $('.ctl'); box.replaceChildren(); S.sync = [];
  for (const c of list) {
    if (c.type === 'btn') { const b = document.createElement('button'); b.type = 'button'; b.textContent = c.label; b.onclick = () => { audio.start(); audio.play('click'); c.fn(b); refresh(); }; box.append(b); }
    else if (c.type === 'range') { const l = document.createElement('label'), o = document.createElement('output'), i = document.createElement('input'); Object.assign(i, { type: 'range', min: c.min, max: c.max, step: c.step }); const f = (v) => (c.fmt ? c.fmt(v) : (c.step < 1 ? Number(v).toFixed(c.step < 0.1 ? 2 : 1) : Math.round(v)) + (c.unit || '')); const syn = () => { if (document.activeElement !== i || !i.dataset.d) i.value = c.get(); o.textContent = f(c.get()); }; i.oninput = () => { i.dataset.d = 1; c.set(Number(i.value)); o.textContent = f(c.get()); refresh(i); }; i.onchange = () => { delete i.dataset.d; c.end?.(); }; l.append(c.label, o, i); box.append(l); syn(); S.sync.push(syn); }
    else if (c.type === 'seg') { const g = document.createElement('div'); g.className = 'grp'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', c.label); const s = document.createElement('div'); s.className = 'seg'; g.append(c.label, s); const bs = c.options.map(([v, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { audio.start(); audio.play('click'); c.set(v); refresh(); }; s.append(b); return [b, v]; }); const syn = () => bs.forEach(([b, v]) => b.setAttribute('aria-pressed', String(c.get() === v))); syn(); S.sync.push(syn); box.append(g); }
  }
}
const refresh = () => { S.sync?.forEach((f) => f()); read(true); };
let readT = 0; function read(force) { const X = S.cur; if (S.view !== 'unit' || (!force && performance.now() - readT < 350)) return; readT = performance.now(); const r = X?.read && UNITS[S.u].id !== 'sensor' && UNITS[S.u].id !== 'welcome' ? X.read() : null, box = $('.read'); if (!r) { if (box.firstChild) box.replaceChildren(); return; } while (box.children.length > r.length) box.lastChild.remove(); r.forEach(([a, b], i) => { let d = box.children[i]; if (!d) { d = document.createElement('div'); d.append(document.createTextNode(''), document.createElement('b')); box.append(d); } if (d.firstChild.data !== a) d.firstChild.data = a; if (d.lastChild.textContent !== String(b)) d.lastChild.textContent = b; }); }
function quiz(u) { const box = $('.quiz'); if (box.dataset.u === u.id && box.firstChild) return; box.dataset.u = u.id; const [q, opt, a, why] = u.q, p = document.createElement('p'), d = document.createElement('div'); p.textContent = q; box.replaceChildren(p, d); opt.map((o, i) => ({ o, i })).sort((x, y) => ((x.i * 7 + u.n.length) % 3) - ((y.i * 7 + u.n.length) % 3)).forEach(({ o, i }) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o; b.onclick = () => { audio.start(); const ok = i === a; b.className = ok ? 'ok' : 'no'; audio.play(ok ? 'ok' : 'no'); box.querySelector('small')?.remove(); const s = document.createElement('small'); s.textContent = (ok ? '答對了。' : '再想想。') + (ok ? why : ''); box.append(s); s.scrollIntoView({ block: 'nearest' }); }; d.append(b); }); }

// ── 層滑桿與目錄 ──
const nav = $('#layers'), tip = $('.tip'); const LB = UNITS.map((u, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `第 ${i + 1} 層：${u.n}`); const e = document.createElement('i'); e.style.setProperty('--w', vaseW(i, UNITS.length) + 'px'); b.append(e); nav.append(b); return b; });
const showTip = (i) => { if (i == null) return tip.classList.remove('on'); const r = LB[i].getBoundingClientRect(), n = nav.getBoundingClientRect(); tip.textContent = `${i + 1}　${UNITS[i].n}`; tip.style.top = r.top + r.height / 2 - n.top + 'px'; tip.classList.add('on'); };
let drag = null; const at = (e) => { const i = LB.findIndex((b) => { const r = b.getBoundingClientRect(); return e.clientY >= r.top && e.clientY < r.bottom; }); return i < 0 ? null : i; };
nav.addEventListener('pointerdown', (e) => { drag = at(e); nav.setPointerCapture(e.pointerId); showTip(drag); }); nav.addEventListener('pointermove', (e) => { const i = at(e); if (i == null) return; if (drag != null) drag = i; showTip(i); }); nav.addEventListener('pointerup', () => { if (drag != null) go(drag, 0); drag = null; setTimeout(() => showTip(null), 900); }); nav.addEventListener('pointercancel', () => { drag = null; showTip(null); }); nav.addEventListener('pointerleave', () => drag == null && showTip(null));
LB.forEach((b, i) => { b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(i, 0); } }; b.onfocus = () => b.matches(':focus-visible') && showTip(i); b.onblur = () => showTip(null); });
const ol = $('#dlgList ol'); UNITS.forEach((u, i) => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); n.textContent = i + 1; s.textContent = `${u.steps.length} 步`; b.append(n, u.n, s); b.onclick = () => { $('#dlgList').close(); go(i, 0); }; li.append(b); ol.append(li); });
function marks() { LB.forEach((b, i) => { b.classList.toggle('done', S.done.has(UNITS[i].id)); b.classList.toggle('cur', S.view === 'unit' && i === S.u); ol.children[i].classList.toggle('done', S.done.has(UNITS[i].id)); }); }

// ── 按鈕 ──
$('#start').onclick = () => { audio.start(); S.u = 0; S.s = 0; S.view = 'home'; body.classList.remove('intro'); startAuto(); }; $('#free').onclick = () => { audio.start(); body.classList.remove('intro'); home(); };
$('#home').onclick = () => home(); $('#play').onclick = () => (S.auto ? stopAuto() : startAuto()); $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
$('#fold').onclick = () => { const f = $('#panel').classList.toggle('fold'); $('#fold').setAttribute('aria-expanded', String(!f)); $('#fold').setAttribute('aria-label', f ? '展開說明' : '收合說明'); };
const tog = (b, v) => $(b).setAttribute('aria-pressed', String(v)); tog('#bVoice', speech.st.on); tog('#bSfx', audio.enabled);
$('#bVoice').onclick = () => { speech.set(!speech.st.on); tog('#bVoice', speech.st.on); if (S.auto) { clearTimeout(S.nt); narrate(); } else speech.stop(); }; $('#bSfx').onclick = () => { audio.set(!audio.enabled); tog('#bSfx', audio.enabled); };
$('#bList').onclick = () => $('#dlgList').showModal();
$('#bSet').onclick = () => { const v = $('#sVoice'), L = speech.voices; v.replaceChildren(...(L.length ? L : [{ name: '找不到臺灣華語語音' }]).map((x) => new Option(x.name, x.name))); v.disabled = !L.length; if (speech.st.name) v.value = speech.st.name; $('.note').textContent = L.length ? '只列出臺灣華語（zh-TW）語音。' : '在系統設定加入「中文（台灣）」語音後重新整理，就能聽到朗讀。目前會以字幕自動前進。'; $('#sTour').value = S.tour; $('#sRate').value = speech.st.rate; $('#dlgSet output').textContent = speech.st.rate.toFixed(2) + ' 倍'; $('#sSky').value = S.sky || 'day'; $('#sQ').value = stage.quality; $('#dlgSet').showModal(); };
$('#sTour').onchange = (e) => { S.tour = e.target.value; LS.set('p3d-tour', S.tour); }; $('#sVoice').onchange = (e) => speech.pick(e.target.value); $('#sRate').oninput = (e) => { speech.rate(Number(e.target.value)); $('#dlgSet output').textContent = speech.st.rate.toFixed(2) + ' 倍'; }; $('#sSky').onchange = (e) => sky(e.target.value); $('#sQ').onchange = (e) => stage.setQuality(Number(e.target.value));
$('#sFull').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => 0); };
let inst; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); inst = e; $('#sInst').hidden = false; }); $('#sInst').onclick = async () => { await inst?.prompt(); inst = null; $('#sInst').hidden = true; };
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
addEventListener('keydown', (e) => { if (e.target.closest?.('input,select,dialog') || e.ctrlKey || e.metaKey || e.altKey || body.classList.contains('intro')) return; const k = e.key; if (k === 'ArrowRight') step(1); else if (k === 'ArrowLeft') step(-1); else if (k === 'Home') home(); else if (k === ' ' && !e.target.closest('button')) { e.preventDefault(); S.auto ? stopAuto() : startAuto(); } else return; });
document.addEventListener('visibilitychange', () => { if (document.hidden && S.auto) { stopAuto(); } });

// ── 光線 ──
const SKY = { day: { bg: '#cfe2ec', sun: '#fff3df', si: 2.35, hs: '#eaf4fb', hg: '#8c8a80', hi: 0.72, env: 0.48, dir: [0.42, 0.78, 0.5] }, dusk: { bg: '#e8b48c', sun: '#ffb070', si: 2.5, hs: '#f2c8b0', hg: '#5e5a6a', hi: 0.8, env: 0.4, dir: [0.75, 0.42, 0.42] }, night: { bg: '#16263a', sun: '#9fc0ff', si: 0.7, hs: '#7f9fc8', hg: '#3a3a44', hi: 0.75, env: 0.32, dir: [-0.3, 0.85, 0.4] } };
function sky(k) { S.sky = k; const s = SKY[k], c = stage; c.scene.background.set(s.bg); c.scene.fog.color.set(s.bg); c.sun.color.set(s.sun); c.sun.intensity = s.si; c.hemi.color.set(s.hs); c.hemi.groundColor.set(s.hg); c.hemi.intensity = s.hi; c.scene.environmentIntensity = s.env; c.sunDir.set(...s.dir).normalize(); c.shS = 0; }

// ── 啟動 ──
stage.on.grab = () => {}; S.view = 'intro'; layout();
await loadStations(); sky(Q.get('t') || 'day');
const last = { t: performance.now() };
function frame() {
  const now = performance.now(), dt = Math.min(0.12, (now - last.t) / 1000); last.t = now; const cam = stage.cam;
  for (const id in S.st) { const X = S.st[id]; if (!X.update) continue; const on = S.cur === X, d = cam.position.distanceTo(X.pos), near = clamp(1 - (d - 12) / 22); if (id === 'hall' || id === 'printer' || on || near > 0) X.update(dt, stage.time, on, near); }
  hideFront();
  for (const p of people) { const d = cam.position.distanceTo(p.mesh.getWorldPosition(tmp)); p.mesh.visible = !(S.view === 'unit' && p.say <= 0 && blocks(d)); if (d < 26 || p.o.path || p.say > 0 || (stage.frame + p.o.lines.length) % 3 === 0) p.update(d < 26 || p.o.path ? dt : dt * 3, cam); }
  stage.tick(dt); read(); if (S.view === 'intro') { S.ia = (S.ia ?? 0) + dt * 0.05; if (!stage.tw) { const a = 0.62 + Math.sin(S.ia) * 0.35, k = stage.fitK(); cam.position.set(Math.sin(a) * 27 * k, 13 * k, Math.cos(a) * 27 * k); stage.ctl.target.set(0, 3.4, 0); } }
}
const tmp = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
// 近看展品時，站在鏡頭正前方的人先隱藏，免得擋住
function blocks(d) { const c = stage.cam.position, T = stage.ctl.target, D = c.distanceTo(T); if (d > D * 0.88 || D > 14) return false; t1.subVectors(T, c).divideScalar(D); t2.copy(tmp).setY(tmp.y + 1.3).sub(c); const a = t2.dot(t1); return a < 0.3 || Math.sqrt(Math.max(0, t2.lengthSq() - a * a)) < 0.32 * a + 0.35; }
// 手機鏡頭退得較遠：夾在鏡頭與目前展區之間的其他展區先隱藏
function hideFront() { const c = stage.cam.position, T = stage.ctl.target, D = Math.hypot(T.x - c.x, T.z - c.z), on = S.view === 'unit' && S.cur && S.cur !== S.st.hall && D < 34, ux = (T.x - c.x) / (D || 1), uz = (T.z - c.z) / (D || 1); for (const id in S.st) { const X = S.st[id]; if (id === 'hall' || id === 'app') continue; let v = true; if (on && X !== S.cur) { const x = X.pos.x - c.x, z = X.pos.z - c.z, a = x * ux + z * uz, r = id === 'printer' ? 5.2 : 3.6; v = !(a > -r && a < D - r - 1.5 && Math.abs(x * uz - z * ux) < r + 0.5 + Math.max(0, a) * 0.12); } X.G.visible = v; } }
progress(1);
for (const id in S.st) { try { S.st[id].update?.(0.016, 0, false, 1); } catch (e) { errs.push(id + ' update: ' + e.stack); console.error(id, e); } }
try { sessionStorage.removeItem('p3d-retry'); } catch { /* 無痕模式 */ }
frame(); stage.r.setAnimationLoop(frame); $('#load').classList.add('end'); setTimeout(() => $('#load').remove(), 800);
const fromHash = () => { const m = location.hash.match(/^#([a-z]+)(?:\/(\d+))?/), i = m ? UNITS.findIndex((u) => u.id === m[1]) : -1; if (i >= 0) { go(i, (Number(m[2]) || 1) - 1, { dur: Q.has('fix') ? 0 : 2 }); return true; } return false; };
addEventListener('hashchange', fromHash); if (!fromHash()) { S.u = Math.max(0, UNITS.findIndex((u) => !S.done.has(u.id))); }
if ('serviceWorker' in navigator && !Q.has('nosw')) navigator.serviceWorker.register('sw.js').catch(() => 0);
window.__p3d = { go, home, S, stage, errs, UNITS, sky, step, startAuto, stopAuto, people, audio, speech, frame };
