import type { OpcionesRuido, OpcionesTono } from "../tipos";
import { E } from "../estado";

/* sonido (sintetizado, sin archivos) */
export let audioCtx: AudioContext = null;
export let gananciaGeneral: GainNode = null;
export function salidaAudio(a: AudioContext) {
  if (!gananciaGeneral) {
    gananciaGeneral = a.createGain();
    gananciaGeneral.connect(a.destination);
  }
  gananciaGeneral.gain.value = E.muted ? 0 : E.volumen * E.volumen;
  return gananciaGeneral;
}
export const contadores = { rj: 0, sg: 0 };
export function contextoAudio() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {}
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}
addEventListener("pointerdown", contextoAudio, { once: true });
addEventListener("keydown", contextoAudio, { once: true });
export function tone(f: number, d: number, o: OpcionesTono = {}) {
  if (E.muted || !E.volumen) return;
  const a = contextoAudio();
  if (!a) return;
  const t = a.currentTime + (o.at || 0),
    g = a.createGain(),
    os = a.createOscillator();
  os.type = o.type || "sine";
  os.frequency.setValueAtTime(f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.g || 0.18, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  os.connect(g).connect(salidaAudio(a));
  os.start(t);
  os.stop(t + d + 0.05);
}
export function noise(d: number, o: OpcionesRuido = {}) {
  if (E.muted || !E.volumen) return;
  const a = contextoAudio();
  if (!a) return;
  const t = a.currentTime + (o.at || 0),
    b = a.createBuffer(1, Math.max(1, (a.sampleRate * d) | 0), a.sampleRate),
    c = b.getChannelData(0);
  for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / c.length);
  const n = a.createBufferSource();
  n.buffer = b;
  const f = a.createBiquadFilter();
  f.type = o.type || "lowpass";
  f.frequency.setValueAtTime(o.f || 1200, t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d);
  const g = a.createGain();
  g.gain.value = o.g || 0.35;
  n.connect(f).connect(g).connect(salidaAudio(a));
  n.start(t);
}
export const pluck = (f: number, at: number, g = 0.13) => {
  tone(f, 0.55, { type: "triangle", g, at });
  tone(f * 2, 0.22, { g: g * 0.35, at });
  tone(f * 3, 0.1, { g: g * 0.15, at });
};
export const horn = (at: number, d: number, lo?: boolean) => {
  const k = lo ? 0.75 : 1;
  tone(370 * k, d, { type: "sawtooth", g: 0.045, at });
  tone(466 * k, d, { type: "sawtooth", g: 0.045, at });
  tone(185 * k, d, { type: "square", g: 0.025, at });
};
export const engine = (at = 0, d = 1.2) => {
  tone(55, d, { to: 120, type: "sawtooth", g: 0.06, at });
  noise(d, { f: 250, f2: 900, g: 0.1, at });
};
export const sfx = {
  tick: () => tone(880, 0.07, { type: "square", g: 0.06 }),
  go: () => {
    horn(0, 0.16);
    horn(0.22, 0.42);
    engine(0.15);
  },
  ok: () => {
    tone(660, 0.09, { g: 0.12 });
    tone(990, 0.12, { at: 0.08, g: 0.12 });
  },
  no: () => tone(150, 0.22, { type: "square", g: 0.08 }),
  reveal: () => {
    [523, 659, 784].forEach((f, i) => pluck(f, i * 0.08, 0.1));
    tone(70, 0.45, { to: 140, type: "sawtooth", g: 0.03, at: 0.1 });
  },
  luna: () => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, { at: i * 0.09, type: "triangle", g: 0.14 }));
    [1568, 2093].forEach((f, i) => tone(f, 0.4, { at: 0.5 + i * 0.1, g: 0.05 }));
  },
  lose: () => {
    noise(1, { type: "highpass", f: 5000, f2: 1200, g: 0.22 });
    tone(220, 0.35, { to: 110, type: "triangle", g: 0.08, at: 0.08 });
  },
  out: () => {
    noise(1, { type: "highpass", f: 5000, f2: 1200, g: 0.22 });
    tone(120, 0.6, { to: 40, type: "square", g: 0.08, at: 0.5 });
    horn(1.05, 0.5, true);
  },
  boom: () => {
    noise(1.5, { type: "highpass", f: 3500, f2: 1800, g: 0.25 });
    for (let i = 0; i < 12; i++)
      noise(0.035, { type: "bandpass", f: 1800 + Math.random() * 2500, g: 0.6, at: Math.random() * 1.2 });
    tone(620, 0.35, { to: 280, type: "triangle", g: 0.11, at: 0.2 });
  },
  pass: () => {
    tone(520, 0.08, { to: 780, g: 0.08 });
    tone(780, 0.06, { at: 0.07, g: 0.05 });
  },
  win: () => {
    [
      [392, 0],
      [494, 0.12],
      [587, 0.24],
      [494, 0.36],
      [587, 0.48],
      [784, 0.6],
      [740, 0.84],
      [659, 0.96],
      [587, 1.08],
      [659, 1.2],
      [740, 1.32],
      [784, 1.56],
    ].forEach(([f, t]) => pluck(f, t));
    [392, 494, 587, 784].forEach((f, i) => pluck(f, 1.9 + i * 0.03, 0.09));
    horn(2.4, 0.2);
    horn(2.65, 0.45);
  },
  evt: () => {
    tone(988, 0.5, { g: 0.12 });
    tone(784, 0.8, { g: 0.12, at: 0.32 });
  },
  join: () => {
    tone(784, 0.15, { g: 0.08 });
    tone(1175, 0.22, { g: 0.08, at: 0.1 });
  },
  rx: () => tone(1200 + Math.random() * 400, 0.06, { g: 0.04 }),
};
