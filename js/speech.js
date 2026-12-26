// 語音導覽：只使用臺灣華語（zh-TW）語音；沒有時改以字幕計時
let voice = null, ready = false, token = 0, timer = 0, keep = 0;
const st = { on: localStorage.getItem('p3d-voice') !== '0', rate: Number(localStorage.getItem('p3d-rate')) || 1, name: localStorage.getItem('p3d-vname') || '' };
const synth = window.speechSynthesis;
const isTW = (v) => { const l = v.lang.replace('_', '-').toLowerCase(); if (/yue|hk|mo\b|cantonese|粵|廣東|香港/i.test(l + ' ' + v.name)) return false; return l === 'zh-tw' || l === 'cmn-tw' || l.endsWith('-tw') || /臺灣|台灣|taiwan/i.test(v.name); };
function scan() {
  if (!synth) return; const L = synth.getVoices().filter(isTW); if (!L.length) return; ready = true;
  const score = (v) => (v.name === st.name ? 100 : 0) + (/natural|online|neural|google/i.test(v.name) ? 10 : 0) + (/hsiaochen|曉臻/i.test(v.name) ? 3 : 0); voice = L.sort((a, b) => score(b) - score(a))[0];
}
if (synth) { scan(); synth.addEventListener?.('voiceschanged', scan); }
// 唸法修正
const FIX = [[/3D/g, '三D'], [/CoreXY/g, 'Core X Y'], [/G-code/g, 'G code'], [/℃|°C/g, '度'], [/(\d+)°/g, '$1度'], [/µm|μm/g, '微米'], [/mm\/s/g, '毫米每秒'], [/MPa/g, '百萬帕'], [/mm/g, '公釐'], [/～|~/g, '到'], [/×/g, '乘'], [/≈/g, '大約'], [/STL/g, 'S T L'], [/PID/g, 'P I D'], [/重新/g, '重新']];
const say = (s) => FIX.reduce((a, [r, t]) => a.replace(r, t), s);
export const split = (s) => s.match(/[^。！？；]+[。！？；]?/g) || [s];

export const speech = {
  st, get hasVoice() { return ready; }, get voices() { return synth ? synth.getVoices().filter(isTW) : []; },
  pick(n) { st.name = n; localStorage.setItem('p3d-vname', n); scan(); },
  set(v) { st.on = v; localStorage.setItem('p3d-voice', v ? '1' : '0'); }, rate(r) { st.rate = r; localStorage.setItem('p3d-rate', r); },
  stop() { token++; clearTimeout(timer); clearInterval(keep); try { synth?.cancel(); } catch { /* 無語音引擎 */ } },
  // 逐句朗讀；onS(句序) 用來標示目前句子
  speak(text, onS, done, lead = 0.25) {
    this.stop(); const my = token, L = split(text); let i = 0, any = false; if (!ready) scan();
    const next = () => {
      if (my !== token) return; if (i >= L.length) { clearInterval(keep); onS?.(-1); done?.(); return; }
      const k = i++, s = L[k]; onS?.(k); const est = (s.length * 0.235) / st.rate + 0.5;
      if (!st.on || !voice || !synth) { timer = setTimeout(next, est * 1000); return; }
      const u = new SpeechSynthesisUtterance(say(s)); u.voice = voice; u.lang = 'zh-TW'; u.rate = st.rate; let end = false;
      const fin = () => { if (end) return; end = true; clearTimeout(timer); next(); };
      u.onstart = () => { any = true; }; u.onend = fin; u.onerror = () => { if (my === token) { clearTimeout(timer); timer = setTimeout(fin, any ? 60 : est * 1000); } };
      synth.speak(u); clearTimeout(timer); timer = setTimeout(fin, (est * 2.4 + 4) * 1000);
    };
    keep = setInterval(() => { if (synth?.speaking && !synth.paused) synth.resume(); }, 9000);
    timer = setTimeout(next, lead * 1000);
  },
};
