// 音效：Tone.js 合成，隨場景運作變化
import { clamp } from './kit.js';
let T = null, n = {}, on = false, want = localStorage.getItem('p3d-sfx') !== '0', loading = null;
const load = () => (loading ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/Tone.js'; s.onload = ok; s.onerror = no; document.head.append(s); }));

export const audio = {
  get enabled() { return want; },
  async start() {
    if (on || !want) return; try {
      await load(); T = window.Tone; await T.start(); if (on) return; on = true;
      const out = (n.out = new T.Volume(-8).toDestination()), rev = new T.Reverb({ decay: 1.8, wet: 0.2 }).connect(out);
      n.fan = new T.Noise('brown').connect(new T.Filter(420, 'lowpass').connect((n.fanV = new T.Volume(-34).connect(out)))); n.fan.start();
      n.mx = new T.Oscillator(200, 'triangle').connect((n.mxV = new T.Volume(-60).connect(out))); n.my = new T.Oscillator(260, 'triangle').connect((n.myV = new T.Volume(-60).connect(out))); n.mx.start(); n.my.start();
      n.hum = new T.Oscillator(96, 'sawtooth').connect(new T.Filter(300, 'lowpass').connect((n.humV = new T.Volume(-70).connect(out)))); n.hum.start();
      n.click = new T.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.002, decay: 0.07, sustain: 0, release: 0.05 }, volume: -16 }).connect(rev);
      n.chime = new T.PolySynth(T.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 0.4, sustain: 0.05, release: 0.9 }, volume: -15 }).connect(rev);
      n.thud = new T.MembraneSynth({ volume: -8, octaves: 3, pitchDecay: 0.04 }).connect(rev);
      n.crack = new T.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.13, sustain: 0 }, volume: -12 }).connect(rev);
      n.hiss = new T.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.08, decay: 0.5, sustain: 0.1, release: 0.4 }, volume: -20 }).connect(rev);
      n.step = new T.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.004, decay: 0.05, sustain: 0.55, release: 0.03 }, volume: -20 }).connect(rev);
    } catch (e) { console.warn('音效無法載入', e); loading = null; }
  },
  set(v) { want = v; localStorage.setItem('p3d-sfx', v ? '1' : '0'); if (v) { if (on) n.out.mute = false; else this.start(); } else if (on) n.out.mute = true; },
  duck(v) { if (on) n.out.volume.rampTo(v ? -17 : -8, 0.3); },
  // 步進馬達音高 = 每秒步數；vx、vz 為軸向速度，near 為靠近程度
  motors(vx, vz, near) {
    if (!on) return; const g = (v) => (v < 0.05 || near < 0.03 ? -80 : -46 + 14 * near + Math.min(5, v)); const f = (v) => clamp(80 + v * 95, 80, 900);
    n.mx.frequency.rampTo(f(vx), 0.06); n.my.frequency.rampTo(f(vz) * 1.02, 0.06); n.mxV.volume.rampTo(g(vx), 0.08); n.myV.volume.rampTo(g(vz), 0.08);
  },
  hum(db, f = 96) { if (on) { n.humV.volume.rampTo(db, 0.4); n.hum.frequency.rampTo(f, 0.3); } },
  play(k, a) {
    if (!on || !want) return; try {
      if (k === 'click') n.click.triggerAttackRelease(a || 'E5', 0.05); else if (k === 'ok') n.chime.triggerAttackRelease(['C5', 'E5', 'G5'], 0.5); else if (k === 'no') n.chime.triggerAttackRelease(['E4', 'Eb4'], 0.3);
      else if (k === 'thud') n.thud.triggerAttackRelease('G1', 0.2, undefined, a || 0.8); else if (k === 'crack') n.crack.triggerAttackRelease(0.12); else if (k === 'hiss') n.hiss.triggerAttackRelease(0.6); else if (k === 'step') n.step.triggerAttackRelease(a, 0.16);
    } catch { /* 音符重疊時略過 */ }
  },
};
