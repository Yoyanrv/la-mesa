import type { Mapa } from "../tipos";
import { E } from "../estado";
import { audioCtx, contextoAudio } from "./audio";
import { pintaVolumen } from "../vistas/volumen";

export let gananciaMusica: GainNode = null;
export let mTimer: string | number | NodeJS.Timeout = null;
export let mNext = 0;
export let mStep = 0;
export let MNB: AudioBuffer = null;
export function musOut(a: AudioContext) {
  if (!gananciaMusica) {
    gananciaMusica = a.createGain();
    gananciaMusica.connect(a.destination);
  }
  gananciaMusica.gain.value = E.muted || !E.musicaActiva ? 0 : E.volumenMusica * E.volumenMusica * 0.7;
  return gananciaMusica;
}
export function mnote(f: number, t: number, d: number, g: number, type: OscillatorType = "triangle") {
  const a = audioCtx;
  if (!a) return;
  const o = a.createOscillator(),
    gn = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.exponentialRampToValueAtTime(g, t + 0.008);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(gn).connect(musOut(a));
  o.start(t);
  o.stop(t + d + 0.05);
}
export const mpl = (f: number, t: number, g: number) => {
  mnote(f, t, 0.6, g);
  mnote(f * 2, t, 0.22, g * 0.35, "sine");
};
export function chac(t: number, g = 0.05) {
  const a = audioCtx;
  if (!MNB) {
    MNB = a.createBuffer(1, (a.sampleRate * 0.05) | 0, a.sampleRate);
    const c = MNB.getChannelData(0);
    for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / c.length, 3);
  }
  const n = a.createBufferSource();
  n.buffer = MNB;
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 3200;
  f.Q.value = 1.2;
  const gn = a.createGain();
  gn.gain.value = g;
  n.connect(f).connect(gn).connect(musOut(a));
  n.start(t);
}
export const MBEAT = 0.4;
export const MCH: Mapa<{ b: number; n: number[] }> = {
  G: { b: 98, n: [196, 247, 294, 392] },
  D: { b: 73.4, n: [147, 185, 220, 294] },
  C: { b: 65.4, n: [131, 165, 196, 262] },
  Em: { b: 82.4, n: [165, 196, 247, 330] },
  Am: { b: 110, n: [220, 262, 330, 440] },
};
export const MPROG = [
  ["G", "G", "D", "D", "C", "G", "D", "G"],
  ["Em", "C", "G", "D", "Em", "C", "D", "G"],
];
export const MMEL = [
  [494, 587, 784],
  [880, 784, 587],
  [740, 880, 1175],
  [1047, 988, 880],
  [784, 659, 1047],
  [988, 587, 784],
  [880, 740, 587],
  [784, 0, 0],
];
export const MMEL2 = [
  [659, 784, 988],
  [1047, 988, 784],
  [784, 988, 1175],
  [1175, 1047, 880],
  [988, 784, 659],
  [784, 659, 523],
  [587, 740, 880],
  [784, 0, 0],
];
export function mSched(st: number, t: number) {
  const bar = Math.floor(st / 6) % 8,
    e = st % 6,
    loop = Math.floor(st / 48),
    sec = Math.floor(loop / 2) % 2,
    ch = MCH[MPROG[sec][bar]];
  if (e === 0) {
    mnote(ch.b, t, 1.1, 0.11, "sine");
    mnote(ch.b * 2, t, 0.5, 0.03, "triangle");
    ch.n.forEach((f: number, i: number) => mpl(f, t + i * 0.016, 0.03));
  } else if (e === 2 || e === 4) {
    ch.n.slice(1).forEach((f: number, i: number) => mpl(f, t + i * 0.012, 0.018));
    chac(t, 0.045);
  } else {
    mpl(ch.n[[0, 3, 0, 2, 0, 1][e]], t, 0.014);
    if (e === 5) chac(t, 0.025);
  }
  if (loop % 2 === 1 && e % 2 === 0) {
    const m = (sec ? MMEL2 : MMEL)[bar][e / 2];
    if (m) mpl(m, t, 0.05);
  }
}
export function musTick() {
  const a = audioCtx;
  if (!a) return;
  if (mNext < a.currentTime) mNext = a.currentTime + 0.05;
  while (mNext < a.currentTime + 0.7) {
    mSched(mStep, mNext);
    mStep++;
    mNext += MBEAT / 2;
  }
}
export const BGM = document.createElement("audio");
BGM.src = "musica.mp3";
BGM.loop = true;
BGM.preload = "none";
BGM.id = "bgm";
document.body.append(BGM);
export let bgmOk: boolean = null;
export const bgmVol = () => {
  BGM.volume = E.muted || !E.musicaActiva ? 0 : Math.min(1, E.volumenMusica * E.volumenMusica);
};
BGM.addEventListener("error", () => {
  bgmOk = false;
  if (typeof pintaVolumen === "function") pintaVolumen();
  if (E.musicaActiva && !E.muted) synthStart();
});
BGM.addEventListener("playing", () => {
  bgmOk = true;
  if (typeof pintaVolumen === "function") pintaVolumen();
});
export function musStart() {
  if (!E.musicaActiva) return;
  if (bgmOk !== false) {
    bgmVol();
    if (BGM.paused)
      BGM.play().catch((e) => {
        if (e && e.name === "NotSupportedError") {
          bgmOk = false;
          synthStart();
        }
      });
    return;
  }
  synthStart();
}
export function synthStart() {
  if (mTimer || !E.musicaActiva) return;
  const a = contextoAudio();
  if (!a) return;
  musOut(a);
  mNext = a.currentTime + 0.1;
  mTimer = setInterval(musTick, 120);
  musTick();
}
export function musStop() {
  try {
    BGM.pause();
  } catch {}
  clearInterval(mTimer);
  mTimer = null;
  if (gananciaMusica) gananciaMusica.gain.value = 0;
}
addEventListener(
  "pointerdown",
  () => {
    if (E.musicaActiva) musStart();
  },
  { once: true },
);
addEventListener(
  "keydown",
  () => {
    if (E.musicaActiva) musStart();
  },
  { once: true },
);
