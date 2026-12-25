import type { Mapa, Tibicenas } from "../tipos";
import { $ } from "../util";
import { starG } from "../dibujos/paisajes";
import { E } from "../estado";

/* la hora del día avanza con la partida */
export let skyMax = 0;
export let skyRoom = "";
export const TODG: Mapa<[color: string, sitio: number][]> = {
  am: [
    ["#bfe6ff", 0],
    ["#e9f7ff", 0.6],
    ["#fff", 1],
  ],
  pm: [
    ["#8a3f8f", 0],
    ["#ff7a5c", 0.55],
    ["#ffb36b", 1],
  ],
  nt: [
    ["#0e1a52", 0],
    ["#25367c", 0.6],
    ["#2c3f86", 1],
  ],
  al: [
    ["rgba(255,150,120,.1)", 0],
    ["#ff9a6b", 0.62],
    ["#ffd08a", 1],
  ],
};
export const TODA: Mapa<number> = { am: 0.38, pm: 0.7, nt: 0.93, al: 0.75, st: 1, mn: 1 };
/* estrellas de la noche: las fijas en una capa y las que parpadean en otra */
export function starLay() {
  const cs = starG(170, 430, 12).match(/<circle[^>]*>/g) || [],
    v = (a: string[], c: string) =>
      `<svg class="${c}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" fill="#fff">${a.join("")}</svg>`;
  return (
    v(
      cs.filter((_, i) => i % 3 !== 2),
      "",
    ) +
    v(
      cs.filter((_, i) => i % 3 === 2),
      "twk",
    )
  );
}
export function skyTime() {
  const o = $("#tod");
  if (!o._ok) {
    o._ok = 1;
    for (const k in TODG) {
      const c = o.querySelector<HTMLCanvasElement>("." + k),
        x = c.getContext("2d");
      c.width = 1;
      c.height = 128;
      const q = x.createLinearGradient(0, 0, 0, 128);
      TODG[k].forEach(([a, b]) => q.addColorStop(b, a));
      x.fillStyle = q;
      x.fillRect(0, 0, 1, 128);
    }
  }
  let p = 0;
  if (E.view === "room" && E.sala && E.sala.ph !== "lobby" && E.sala.ord.length) {
    if (E.sala.juego === "tibicenas") {
      // aquí la noche va y viene
      skyMax = 0;
      p =
        { noche: 1, amanecer: 0.12, fin: (E.sala.jg as Tibicenas).gana === "pueblo" ? 0.05 : 1 }[
          E.sala.jg?.f
        ] ?? 0.05;
    } else if (E.sala.ph === "over") p = 1;
    else if (E.sala.rm) p = E.sala.rm.f === "fin" ? 1 : Math.min(0.8, E.sala.rm.res.length * 0.18);
    else {
      const n = E.sala.ord.length,
        m = E.sala.mode === "crono" ? 1 : E.sala.set.mot,
        left = E.sala.ord.reduce(
          (a, id) => a + (E.sala.pl[id].out ? 0 : Math.min(m, E.sala.pl[id].m ?? m)),
          0,
        ),
        lost = (n * m - left) / Math.max(1, m * (n - 1));
      p = Math.max(0.92 * Math.min(1, lost), Math.min(0.45, ((E.sala.qn || 1) - 1) * 0.07));
    }
  }
  if (!p) {
    skyMax = 0;
  } else p = skyMax = Math.max(skyMax, p);
  const c = (a: number, b: number) => Math.max(0, Math.min(1, (p - a) / (b - a))),
    N = E.ruta.id === "muchachos",
    inR = E.view === "room" && E.sala && E.sala.ph !== "lobby";
  const v: Mapa<number> = N
    ? { am: 0, pm: 0, nt: 0, st: 0, al: c(0.3, 1) }
    : {
        am: inR ? 1 - c(0, 0.3) : 0,
        pm: c(0.25, 0.55) * (1 - c(0.65, 0.95)),
        nt: c(0.5, 1),
        st: c(0.65, 1),
        al: 0,
      };
  v.mn = v.st;
  for (const k in v) {
    const el = o.querySelector<HTMLElement>("." + k),
      a = (v[k] * TODA[k]).toFixed(3);
    if (el._v === a) continue;
    clearTimeout(el._t);
    el._v = a;
    if (+a) {
      if (k === "st" && !el.firstChild) el.innerHTML = starLay();
      el.style.display = "block";
      void el.offsetWidth;
      el.style.opacity = a;
    } else {
      el.style.opacity = "0";
      el._t = setTimeout(() => {
        el.style.display = "none";
      }, 4200);
    }
  }
  document.documentElement.style.setProperty("--sunk", N ? "0" : c(0.2, 0.75).toFixed(3));
}
